import express from 'express';
import Regulation from '../models/Regulation.js';
import Trace from '../models/Trace.js';
import { parseUrn } from '../lib/urnParser.js';
import { extractRefs } from '../lib/refsFromEmenta.js';
import { getJson, setJson } from '../lib/cache.js';

const router = express.Router();
const CACHE_TTL_LIST_STATS = 300;   // 5 min
const CACHE_TTL_DOC_TRACE = 600;   // 10 min
const CACHE_TTL_STATS_STALE = 86400; // 24h
const MAX_TIME_MS_LIST_COUNT = 30000;
const MAX_TIME_MS_STATS = 60000;

const LEI_NUM_RE = /Lei\s+(?:n[º°.]?\s*)?(\d+(?:\/\d{2,4})?)/i;

function extractLeiNumber(text) {
  if (!text) return null;
  const m = String(text).match(LEI_NUM_RE);
  return m?.[1] || null;
}

function escapeRegExp(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function rebuildRefsAndOutgoingTrace(doc) {
  let referencias = Array.isArray(doc.referencias) ? doc.referencias : [];
  if (referencias.length === 0 && doc.ementa) {
    const extracted = extractRefs(doc.ementa);
    if (extracted.length > 0) {
      referencias = extracted;
      await Regulation.updateOne({ id: doc.id }, { $set: { referencias } });
    }
  }

  const leiRefs = referencias.filter((r) => r?.type === 'lei' && r?.ref);
  const leiNums = [...new Set(leiRefs.map((r) => extractLeiNumber(r.ref)).filter(Boolean))];

  const byLeiNum = new Map();
  if (leiNums.length > 0) {
    const titleRegexList = leiNums.map((n) => ({
      title: { $regex: new RegExp(`\\bLei\\s+(?:n[º°.]?\\s*)?${escapeRegExp(n)}\\b`, 'i') },
    }));
    const lawCandidates = await Regulation.find({
      urnKind: 'legislacao',
      $or: titleRegexList,
    })
      .select('id title')
      .lean();

    for (const law of lawCandidates) {
      const leiNum = extractLeiNumber(law.title);
      if (leiNum && !byLeiNum.has(leiNum)) byLeiNum.set(leiNum, law.id);
    }
  }

  const traceInserts = [];
  const seen = new Set();
  for (const ref of leiRefs) {
    const leiNum = extractLeiNumber(ref.ref);
    const targetId = leiNum ? byLeiNum.get(leiNum) : null;
    if (!targetId || targetId === doc.id) continue;
    const relation = ref.relation || 'cita';
    const key = `${doc.id}:${targetId}:${relation}:${(ref.ref || '').slice(0, 200)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    traceInserts.push({
      sourceId: doc.id,
      targetId,
      relation,
      refText: (ref.ref || '').slice(0, 200),
    });
  }

  await Trace.deleteMany({ sourceId: doc.id });
  if (traceInserts.length > 0) {
    await Trace.insertMany(traceInserts);
  }

  return referencias;
}

/** List projection: only fields needed for list view (keeps payload small and fast) */
const LIST_PROJECTION = 'id urn title authority urnKind urnDocType';

/** GET /regulations - list with pagination, filter by authority, kind, or text search (q). Heavy work on backend. */
router.get('/', async (req, res) => {
  const t0 = performance.now();
  try {
    const { page = 1, limit = 20, authority, kind, q } = req.query;
    const skip = (Math.max(1, parseInt(page, 10)) - 1) * Math.min(100, Math.max(1, parseInt(limit, 10)));
    const perPage = Math.min(100, Math.max(1, parseInt(limit, 10)));

    const cacheKey = `regulations:list:${page}:${perPage}:${authority || ''}:${kind || ''}:${(q || '').trim()}`;
    const cached = await getJson(cacheKey);
    if (cached) {
      res.setHeader('X-Response-Time-Ms', Math.round(performance.now() - t0));
      res.setHeader('X-Cache', 'HIT');
      return res.json(cached);
    }

    const filter = {};
    if (authority && ['Federal', 'State', 'Municipal', 'Estadual', 'Distrital'].includes(authority)) {
      filter.authority = authority;
    }
    if (kind && ['legislacao', 'jurisprudencia'].includes(kind)) {
      filter.urnKind = kind;
    }
    if (q && q.trim()) {
      const term = q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { title: { $regex: term, $options: 'i' } },
        { ementa: { $regex: term, $options: 'i' } },
      ];
    }

    const findQuery = Regulation.find(filter)
      .select(LIST_PROJECTION)
      .sort({ id: 1 })
      .skip(skip)
      .limit(perPage)
      .lean();

    const [items, total] = await Promise.all([
      findQuery,
      Regulation.countDocuments(filter).maxTimeMS(MAX_TIME_MS_LIST_COUNT),
    ]);

    const tQuery = performance.now() - t0;

    let list = items;
    if (list.length > 0 && list.some((item) => !item.urnKind && item.urn)) {
      list = list.map((item) => {
        if (!item.urnKind && item.urn) {
          const urnMap = parseUrn(item.urn);
          return { ...item, urnKind: urnMap.kind, urnDocType: urnMap.docType, urnMap };
        }
        return item;
      });
    }

    const tTotal = performance.now() - t0;
    res.setHeader('X-Response-Time-Ms', Math.round(tTotal));
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[perf] GET /regulations page=${page} limit=${perPage} total=${total} queryMs=${Math.round(tQuery)} totalMs=${Math.round(tTotal)}`);
    }

    const payload = {
      data: list,
      pagination: {
        page: Math.floor(skip / perPage) + 1,
        limit: perPage,
        total,
        totalPages: Math.ceil(total / perPage),
      },
    };
    await setJson(cacheKey, payload, CACHE_TTL_LIST_STATS);
    res.setHeader('X-Cache', 'MISS');
    res.json(payload);
  } catch (err) {
    const tTotal = performance.now() - t0;
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[perf] GET /regulations error after ${Math.round(tTotal)}ms:`, err.message);
    }
    res.status(500).json({ error: err.message });
  }
});

/** GET /regulations/perf - run sample list+stats and return timings (for performance study) */
router.get('/perf', async (req, res) => {
  const t0 = performance.now();
  try {
    const listStart = performance.now();
    const [listRes, statsRes] = await Promise.all([
      Regulation.find({}).select(LIST_PROJECTION).sort({ id: 1 }).limit(20).lean(),
      Regulation.countDocuments(),
    ]);
    const listMs = Math.round(performance.now() - listStart);
    const totalMs = Math.round(performance.now() - t0);
    res.json({
      listMs,
      totalMs,
      listCount: listRes.length,
      totalDocs: statsRes,
      note: 'Sample: list 20 docs + count. Use X-Response-Time-Ms on GET /regulations and GET /regulations/stats for real requests.',
    });
  } catch (err) {
    res.status(500).json({ error: err.message, totalMs: Math.round(performance.now() - t0) });
  }
});

/** GET /regulations/stats - counts by authority and by urnKind. Heavy work on backend. */
router.get('/stats', async (req, res) => {
  const t0 = performance.now();
  try {
    const cached = await getJson('regulations:stats');
    if (cached) {
      res.setHeader('X-Response-Time-Ms', Math.round(performance.now() - t0));
      res.setHeader('X-Cache', 'HIT');
      return res.json(cached);
    }
    const [byAuthorityAgg, byKindAgg, total] = await Promise.all([
      Regulation.aggregate([
        { $group: { _id: '$authority', count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]).option({ maxTimeMS: MAX_TIME_MS_STATS, allowDiskUse: true }),
      Regulation.aggregate([
        { $group: { _id: '$urnKind', count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]).option({ maxTimeMS: MAX_TIME_MS_STATS, allowDiskUse: true }),
      Regulation.countDocuments().maxTimeMS(MAX_TIME_MS_LIST_COUNT),
    ]);
    const byAuthority = Object.fromEntries(byAuthorityAgg.map((s) => [s._id || '(empty)', s.count]));
    const byKind = Object.fromEntries(byKindAgg.map((s) => [s._id || '(unmapped)', s.count]));
    const tTotal = performance.now() - t0;
    res.setHeader('X-Response-Time-Ms', Math.round(tTotal));
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[perf] GET /regulations/stats total=${total} ms=${Math.round(tTotal)}`);
    }
    const payload = { total, byAuthority, byKind };
    await setJson('regulations:stats', payload, CACHE_TTL_LIST_STATS);
    await setJson('regulations:stats:stale', payload, CACHE_TTL_STATS_STALE);
    res.setHeader('X-Cache', 'MISS');
    res.json(payload);
  } catch (err) {
    const tTotal = performance.now() - t0;
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[perf] GET /regulations/stats error after ${Math.round(tTotal)}ms:`, err.message);
    }
    const stale = await getJson('regulations:stats:stale');
    if (stale) {
      res.setHeader('X-Cache', 'STALE');
      return res.json(stale);
    }
    res.status(500).json({ error: err.message });
  }
});

/** GET /regulations/:id/trace - documento + mapeamento URN + o que cita / por quem é citado. Anyone can use ?refresh=1 to rebuild refs/trace for this doc. */
router.get('/:id/trace', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const refresh = req.query.refresh === '1';
    if (refresh) console.log('[trace] refresh requested for doc id=', id);
    const cacheKey = `regulations:trace:${id}`;
    if (!refresh) {
      const cached = await getJson(cacheKey);
      if (cached) {
        res.setHeader('X-Cache', 'HIT');
        return res.json(cached);
      }
    }
    const doc = await Regulation.findOne({ id }).lean();
    if (!doc) return res.status(404).json({ error: 'Not found' });

    let referencias = doc.referencias?.length ? doc.referencias : extractRefs(doc.ementa);
    let didAutoRepair = false;
    if (refresh || referencias.length === 0) {
      console.log('[trace] rebuild refs/trace for doc id=', id);
      referencias = await rebuildRefsAndOutgoingTrace(doc);
      didAutoRepair = true;
    }

    const urnInfo = parseUrn(doc.urn);

    let citedBy = await Trace.find({ targetId: id }).lean();
    let cites = await Trace.find({ sourceId: id }).lean();
    if (!refresh && !didAutoRepair && referencias.length === 0 && citedBy.length === 0 && cites.length === 0) {
      console.log('[trace] auto-repair refs/trace for doc id=', id);
      referencias = await rebuildRefsAndOutgoingTrace(doc);
      didAutoRepair = true;
      citedBy = await Trace.find({ targetId: id }).lean();
      cites = await Trace.find({ sourceId: id }).lean();
    }

    const sourceIds = [...new Set(citedBy.map((t) => t.sourceId))];
    const sources = sourceIds.length
      ? await Regulation.find({ id: { $in: sourceIds } }).select('id urn title authority urnKind urnDocType').lean()
      : [];
    const citedByDocs = citedBy.map((t) => {
      const s = sources.find((x) => x.id === t.sourceId);
      return { relation: t.relation, refText: t.refText, document: s || { id: t.sourceId } };
    });

    const targetIds = [...new Set(cites.map((t) => t.targetId))];
    const targets = targetIds.length
      ? await Regulation.find({ id: { $in: targetIds } }).select('id urn title authority urnKind urnDocType').lean()
      : [];
    const citesDocs = cites.map((t) => {
      const s = targets.find((x) => x.id === t.targetId);
      return { relation: t.relation, refText: t.refText, document: s || { id: t.targetId } };
    });

    const payload = {
      document: { ...doc, urnKind: doc.urnKind || urnInfo.kind, urnDocType: doc.urnDocType || urnInfo.docType },
      urnMap: urnInfo,
      referencias,
      cites: citesDocs,
      citedBy: citedByDocs,
    };
    await setJson(cacheKey, payload, CACHE_TTL_DOC_TRACE);
    if (didAutoRepair) res.setHeader('X-Auto-Repair', '1');
    res.setHeader('X-Cache', refresh ? 'BYPASS' : 'MISS');
    if (refresh || didAutoRepair) {
      console.log('[trace] doc id=', id, 'refs=', referencias.length, 'cites=', citesDocs.length, 'citedBy=', citedByDocs.length);
    }
    res.json(payload);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/** GET /regulations/:id - one by numeric id */
router.get('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const cacheKey = `regulations:doc:${id}`;
    const cached = await getJson(cacheKey);
    if (cached) {
      res.setHeader('X-Cache', 'HIT');
      return res.json(cached);
    }
    const doc = await Regulation.findOne({ id }).lean();
    if (!doc) return res.status(404).json({ error: 'Not found' });
    const urnInfo = parseUrn(doc.urn);
    const payload = {
      ...doc,
      urnKind: doc.urnKind ?? urnInfo.kind,
      urnDocType: doc.urnDocType || urnInfo.docType,
      urnMap: urnInfo,
    };
    await setJson(cacheKey, payload, CACHE_TTL_DOC_TRACE);
    res.setHeader('X-Cache', 'MISS');
    res.json(payload);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
