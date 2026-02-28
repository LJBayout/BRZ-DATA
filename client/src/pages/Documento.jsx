import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { fetchRegulation, fetchTrace } from '../api';
import TracePanel from '../components/TracePanel';
import { urnToUrl } from '../lib/urnUrl';

export default function Documento() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [doc, setDoc] = useState(null);
  const [trace, setTrace] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showRaw, setShowRaw] = useState(false);

  const refreshTrace = async () => {
    if (!id) return;
    console.log('[BRAZ] Refreshing trace for doc id=', id);
    try {
      setError(null);
      const t = await fetchTrace(id, { refresh: true });
      setTrace(t);
      console.log('[BRAZ] Trace refreshed: refs=', t?.referencias?.length ?? 0, 'cites=', t?.cites?.length ?? 0, 'citedBy=', t?.citedBy?.length ?? 0);
    } catch (e) {
      console.warn('[BRAZ] Trace refresh failed:', e.message);
      setError(e.message);
    }
  };

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    Promise.all([fetchRegulation(id), fetchTrace(id)])
      .then(([d, t]) => {
        setDoc(d);
        setTrace(t);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <p className="text-secondary"><i className="bi bi-hourglass-split me-2" />Loading document…</p>;
  if (error) return <div className="alert alert-danger"><i className="bi bi-exclamation-triangle me-2" />{error} <Link to="/">Back to list</Link></div>;
  if (!doc) return null;

  return (
    <div className="mx-auto" style={{ maxWidth: 1000 }}>
      <div className="d-flex align-items-center gap-2 mb-3 flex-wrap">
        <Link to="/" className="btn btn-sm btn-outline-secondary"><i className="bi bi-arrow-left me-1" /> List</Link>
        <Link to="/mapa" className="btn btn-sm btn-outline-secondary">URN Map</Link>
        <Link to="/conceitos" className="btn btn-sm btn-outline-secondary"><i className="bi bi-book me-1" /> Guide</Link>
        <button type="button" className="btn btn-sm btn-outline-secondary ms-auto" onClick={() => setShowRaw((v) => !v)}>
          {showRaw ? <><i className="bi bi-code-slash me-1" /> Hide JSON</> : <><i className="bi bi-code-slash me-1" /> View full JSON</>}
        </button>
      </div>

      {showRaw ? (
        <div className="detail-panel">
          <h3 className="text-lex-cyan mb-2">Document {doc.id} (raw data)</h3>
          <pre className="small bg-dark text-light p-3 rounded overflow-auto" style={{ maxHeight: '70vh' }}>
            {JSON.stringify(doc, null, 2)}
          </pre>
        </div>
      ) : (
        <>
          <div className="detail-panel mb-3">
            <h3>Documento {doc.id}</h3>
            <p className="mb-1"><strong>Title:</strong> {doc.title || '—'}</p>
            <p className="mb-1 small text-secondary"><strong>Authority:</strong> {doc.authority || '—'} · <strong>Type:</strong> {doc.urnKind || '—'} {doc.urnDocType ? ` · ${doc.urnDocType}` : ''}</p>
            <p className="mb-1 small">
              <strong>URN:</strong>{' '}
              <code className="d-inline-block mt-1" style={{ wordBreak: 'break-all' }}>{doc.urn || '—'}</code>
              {doc.urn && urnToUrl(doc.urn) && (
                <a href={urnToUrl(doc.urn)} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-outline-secondary ms-2 py-0" title="Open in LexML Brasil">
                  <i className="bi bi-box-arrow-up-right" /> URL
                </a>
              )}
            </p>
            {doc.ementa && (
              <div className="mt-2 small text-secondary">
                <strong>Summary (ementa):</strong>
                <div className="mt-1 p-2 bg-dark rounded" style={{ maxHeight: '12rem', overflowY: 'auto' }}>{doc.ementa}</div>
              </div>
            )}
          </div>
          {trace && <TracePanel data={trace} onLoadId={(docId) => navigate('/doc/' + docId)} onRefetch={refreshTrace} />}
        </>
      )}
    </div>
  );
}
