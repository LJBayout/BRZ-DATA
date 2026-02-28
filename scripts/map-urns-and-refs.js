/**
 * Mapeia URNs (urnKind, urnDocType) e extrai referências da ementa.
 * Opcionalmente resolve referências e popula a collection Trace.
 *
 * Uso: node scripts/map-urns-and-refs.js [--refs] [--trace]
 *   --refs   extrai e grava referencias em cada documento
 *   --trace  tenta resolver refs e insere Trace (sourceId -> targetId)
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import Regulation from '../models/Regulation.js';
import Trace from '../models/Trace.js';
import { parseUrn } from '../lib/urnParser.js';
import { extractRefs } from '../lib/refsFromEmenta.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/braz';
const doRefs = process.argv.includes('--refs');
const doTrace = process.argv.includes('--trace');
const BATCH = 2000;
const MAX_RETRIES = 3;

/** Só processa documentos que ainda não têm urnKind (retomar de onde parou). */
const notYetMapped = { $or: [{ urnKind: { $exists: false } }, { urnKind: null }, { urnKind: '' }] };

async function bulkWriteWithRetry(batch) {
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      await Regulation.bulkWrite(batch);
      return;
    } catch (err) {
      const isNetwork = err.name === 'MongoNetworkError' || err.message?.includes('ECONNRESET') || err.message?.includes('closed');
      if (isNetwork && attempt < MAX_RETRIES) {
        console.warn('Connection issue, reconnecting in 5s (attempt ' + attempt + '/' + MAX_RETRIES + ')...');
        await mongoose.disconnect();
        await new Promise((r) => setTimeout(r, 5000));
        await mongoose.connect(MONGODB_URI);
        continue;
      }
      throw err;
    }
  }
}

async function main() {
  await mongoose.connect(MONGODB_URI);
  console.log('MongoDB connected');

  const pending = await Regulation.countDocuments(notYetMapped);
  const total = await Regulation.countDocuments({});
  console.log('Documents pending URN map:', pending, 'of', total, '(resume mode)');

  let updated = 0;
  let refsAdded = 0;
  let traceAdded = 0;

  const cursor = Regulation.find(notYetMapped).select('id urn ementa referencias').lean().cursor();
  let batch = [];

  for await (const doc of cursor) {
    const update = {};
    const parsed = parseUrn(doc.urn);
    update.urnKind = parsed.kind;
    update.urnDocType = parsed.docType || '';

    if (doRefs && doc.ementa) {
      const refs = extractRefs(doc.ementa);
      if (refs.length) {
        update.referencias = refs;
        refsAdded += refs.length;
      }
    }

    batch.push({
      updateOne: {
        filter: { id: doc.id },
        update: { $set: update },
      },
    });

    if (batch.length >= BATCH) {
      await bulkWriteWithRetry(batch);
      updated += batch.length;
      console.log('Updated', updated);
      batch = [];
    }
  }

  if (batch.length) {
    await bulkWriteWithRetry(batch);
    updated += batch.length;
  }

  console.log('URN map done. Updated', updated, 'documents. Refs extracted:', refsAdded);

  if (doTrace) {
    console.log('Building Trace from referencias (matching by title)...');
    const leiNumRe = /Lei\s+(?:n[º°.]?\s*)?(\d+(?:\/\d{2,4})?)/i;
    const docsWithRefs = await Regulation.find({
      referencias: { $exists: true, $ne: [] },
    })
      .select('id referencias title')
      .lean();
    const allLeis = await Regulation.find({ urnKind: 'legislacao', title: { $regex: /Lei\s+(?:n[º°.]?\s*)?\d+/i } })
      .select('id title')
      .lean();
    const byLeiNum = new Map();
    for (const r of allLeis) {
      const m = r.title.match(leiNumRe);
      if (m) byLeiNum.set(m[1], r.id);
    }
    const traces = [];
    for (const doc of docsWithRefs) {
      for (const ref of doc.referencias || []) {
        if (ref.type !== 'lei' || !ref.ref) continue;
        const m = ref.ref.match(leiNumRe);
        if (!m) continue;
        const targetId = byLeiNum.get(m[1]);
        if (!targetId || targetId === doc.id) continue;
        traces.push({
          sourceId: doc.id,
          targetId,
          relation: ref.relation || 'cita',
          refText: ref.ref.slice(0, 200),
        });
      }
    }
    if (traces.length) {
      await Trace.deleteMany({});
      await Trace.insertMany(traces);
      traceAdded = traces.length;
      console.log('Trace inserted:', traceAdded);
    }
  }

  await mongoose.disconnect();
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
