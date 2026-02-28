import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { fetchTrace, fetchStats, fetchRegulations } from '../api';
import TracePanel from '../components/TracePanel';

export default function Mapa() {
  const navigate = useNavigate();
  const [id, setId] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [examplesLeg, setExamplesLeg] = useState([]);
  const [examplesJur, setExamplesJur] = useState([]);

  useEffect(() => {
    fetchStats().then(setStats).catch(() => {});
    fetchRegulations({ page: 1, limit: 12 }).then((r) => setSuggestions(r.data?.map((d) => d.id) || [])).catch(() => {});
    fetchRegulations({ page: 1, limit: 6, kind: 'legislacao' }).then((r) => setExamplesLeg(r.data || [])).catch(() => {});
    fetchRegulations({ page: 1, limit: 6, kind: 'jurisprudencia' }).then((r) => setExamplesJur(r.data || [])).catch(() => {});
  }, []);

  const load = useCallback(async (idVal, options = {}) => {
    const { refresh = false } = options;
    const numId = String(idVal ?? id).trim();
    if (!numId) {
      setError('Enter an ID.');
      return;
    }
    if (refresh) console.log('[BRAZ] Fetch latest refs/trace for doc id=', numId);
    setError(null);
    setData(null);
    setLoading(true);
    try {
      const t = await fetchTrace(numId, { refresh });
      setData(t);
      setId(numId);
      if (refresh) console.log('[BRAZ] Trace refreshed: refs=', t?.referencias?.length ?? 0, 'cites=', t?.cites?.length ?? 0, 'citedBy=', t?.citedBy?.length ?? 0);
    } catch (e) {
      if (refresh) console.warn('[BRAZ] Trace refresh failed:', e.message);
      setError(e.message || 'Document not found.');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  const openDoc = (docId) => navigate('/doc/' + docId);
  const loadHere = (docId) => load(docId);

  return (
    <div className="mx-auto" style={{ maxWidth: 960 }}>
      <p className="text-secondary small mb-3">
        <i className="bi bi-diagram-3 me-1" />
        <strong>URN Map</strong> — Enter a document ID to see its URN, references in the summary (ementa), and <strong>relationships</strong>: who this document cites and who cites it. Essential for research and teaching. Data from API <code>/regulations/:id/trace</code>.
        {' '}
        <Link to="/conceitos" className="text-lex-cyan">Guide & glossary →</Link>
      </p>

      {/* Info cards */}
      <div className="row g-2 mb-3">
        <div className="col-md-6">
          <div className="detail-panel p-3 h-100">
            <h4 className="small text-lex-cyan mb-2"><i className="bi bi-link-45deg me-1" /> What are relationships?</h4>
            <p className="small text-secondary mb-0">
              <strong>Cites</strong> — documents this one mentions (laws, articles). <strong>Cited by</strong> — documents that reference this one. <strong>References in summary</strong> — excerpts extracted from the text (job <code>map-urns</code>). Citation links come from the <code>traces</code> collection (job <code>map-urns-trace</code>). Use for teaching: trace how case law cites legislation.
            </p>
          </div>
        </div>
        <div className="col-md-6">
          <div className="detail-panel p-3 h-100">
            <h4 className="small text-lex-cyan mb-2"><i className="bi bi-arrow-repeat me-1" /> How to explore</h4>
            <p className="small text-secondary mb-0">
              Enter an ID and click <strong>Load trace</strong>. Use <strong>Load here</strong> on any cited/citing item to load that document’s trace in this tab, or open the full document page. Try the suggested IDs below (from the API).
            </p>
          </div>
        </div>
      </div>

      {/* Examples from API */}
      <div className="mb-3">
        <h4 className="small text-lex-cyan mb-2"><i className="bi bi-collection me-1" /> Examples — click to load trace</h4>
        <div className="row g-2">
          <div className="col-md-6">
            <div className="detail-panel p-2">
              <div className="small text-secondary mb-2"><span className="badge badge-leg me-1">Legislation</span> sample</div>
              {examplesLeg.length === 0 && <p className="small text-secondary mb-0">Loading…</p>}
              {examplesLeg.slice(0, 4).map((d) => (
                <div key={d.id} className="d-flex align-items-center justify-content-between gap-2 py-1 border-bottom border-secondary border-opacity-50">
                  <span className="small text-truncate flex-grow-1" title={d.title}>{(d.title || '—').slice(0, 50)}{(d.title || '').length > 50 ? '…' : ''}</span>
                  <span className="small text-secondary">ID {d.id}</span>
                  <button type="button" className="btn btn-sm btn-outline-secondary py-0 px-2" onClick={() => { setId(String(d.id)); load(d.id); }}>Load</button>
                </div>
              ))}
            </div>
          </div>
          <div className="col-md-6">
            <div className="detail-panel p-2">
              <div className="small text-secondary mb-2"><span className="badge badge-jur me-1">Case law</span> sample</div>
              {examplesJur.length === 0 && <p className="small text-secondary mb-0">Loading…</p>}
              {examplesJur.slice(0, 4).map((d) => (
                <div key={d.id} className="d-flex align-items-center justify-content-between gap-2 py-1 border-bottom border-secondary border-opacity-50">
                  <span className="small text-truncate flex-grow-1" title={d.title}>{(d.title || '—').slice(0, 50)}{(d.title || '').length > 50 ? '…' : ''}</span>
                  <span className="small text-secondary">ID {d.id}</span>
                  <button type="button" className="btn btn-sm btn-outline-secondary py-0 px-2" onClick={() => { setId(String(d.id)); load(d.id); }}>Load</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Search + suggestions */}
      <div className="detail-panel p-3 mb-3">
        <div className="d-flex flex-wrap align-items-end gap-2 mb-2">
          <div>
            <label className="form-label small text-secondary mb-1">Document ID</label>
            <input
              type="number"
              className="form-control form-control-sm form-control-lex"
              placeholder={stats?.total ? `e.g. 1 to ${(stats.total || 0).toLocaleString()}` : 'e.g. 1'}
              min={1}
              value={id}
              onChange={(e) => setId(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && load()}
              style={{ width: 160 }}
            />
          </div>
          <button type="button" className="btn btn-sm text-dark" style={{ background: 'var(--lex-cyan)' }} onClick={() => load()}>
            <i className="bi bi-search me-1" /> Load trace
          </button>
        </div>
        {stats?.total != null && (
          <p className="small text-secondary mb-2 mb-md-0 me-2 d-inline">ID range in corpus: 1 to {(stats.total || 0).toLocaleString()}.</p>
        )}
        {suggestions.length > 0 && (
          <div className="mt-2">
            <span className="small text-secondary me-2">Suggestions (from API, first page):</span>
            {suggestions.slice(0, 10).map((sid) => (
              <button
                key={sid}
                type="button"
                className="btn btn-sm btn-outline-secondary me-1 mb-1"
                onClick={() => { setId(String(sid)); load(sid); }}
              >
                {sid}
              </button>
            ))}
          </div>
        )}
      </div>

      {error && <div className="alert alert-danger py-2">{error}</div>}
      {loading && <p className="text-secondary small">Loading trace…</p>}
      {data && !loading && (
        <>
          <div className="d-flex flex-wrap gap-2 align-items-center mb-2">
            <Link to={'/doc/' + data.document?.id} className="btn btn-sm btn-outline-secondary">
              <i className="bi bi-box-arrow-up-right me-1" /> Open full document (data + JSON)
            </Link>
          </div>
          <TracePanel data={data} onLoadId={openDoc} onLoadIdHere={loadHere} onRefetch={() => load(data?.document?.id || id, { refresh: true })} />
        </>
      )}
    </div>
  );
}
