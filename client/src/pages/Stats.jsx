import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { fetchStats } from '../api';

const AUTHORITY_ORDER = ['Federal', 'Estadual', 'Municipal', 'Distrital'];
const authorityLabels = { Distrital: 'Distrital (DF)' };
const kindLabels = {
  legislacao: 'Legislation',
  jurisprudencia: 'Case law',
  '(unmapped)': 'Other',
  '(não mapeado)': 'Other',
};
function sortAuthorityEntries(byAuthority) {
  const entries = Object.entries(byAuthority || {});
  const ordered = AUTHORITY_ORDER.filter((k) => byAuthority[k] != null).map((k) => [k, byAuthority[k]]);
  const rest = entries.filter(([k]) => !AUTHORITY_ORDER.includes(k));
  return [...ordered, ...rest];
}
function sortKindEntries(byKind) {
  const order = ['legislacao', 'jurisprudencia'];
  const entries = Object.entries(byKind || {});
  const ordered = order.filter((k) => byKind[k] != null).map((k) => [k, byKind[k]]);
  const rest = entries.filter(([k]) => !order.includes(k));
  return [...ordered, ...rest];
}

export default function Stats() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchStats()
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="alert alert-danger">{error}</div>;
  if (!data) return <p className="text-secondary">Loading…</p>;

  return (
    <div className="mx-auto" style={{ maxWidth: 900 }}>
      <p className="text-secondary small mb-4">
        <i className="bi bi-bar-chart me-1" />
        <strong>Stats</strong> — Overview by <strong>authority</strong> (Federal, State, Municipal) and <strong>type</strong> (legislation vs case law). Live from MongoDB. Use for teaching: show class the corpus size and distribution.
        {' '}
        <Link to="/conceitos" className="text-lex-cyan">Guide & glossary →</Link>
      </p>
      <div className="row g-3">
        <div className="col-6 col-md-4 col-lg-2">
          <div className="stat-card px-3 py-2 h-100">
            <span className="small text-secondary d-block">Total</span>
            <span className="stat-value">{(data.total || 0).toLocaleString('en')}</span>
          </div>
        </div>
        {data.byAuthority && sortAuthorityEntries(data.byAuthority).map(([k, v]) => (
          <div key={k} className="col-6 col-md-4 col-lg-2">
            <div className={`stat-card px-3 py-2 h-100 ${k === 'Federal' ? 'stat-federal' : ''}`} title={k === 'Distrital' ? 'Distrito Federal' : undefined}>
              <span className="small text-secondary d-block">{authorityLabels[k] || k}</span>
              <span className="stat-value">{Number(v).toLocaleString('en')}</span>
            </div>
          </div>
        ))}
        {data.byKind && sortKindEntries(data.byKind).map(([k, v]) => {
          const label = kindLabels[k] || (k === '(unmapped)' || !k ? 'Other' : k);
          const cls = k === 'legislacao' ? ' stat-leg' : k === 'jurisprudencia' ? ' stat-jur' : '';
          return (
            <div key={k || 'other'} className="col-6 col-md-4 col-lg-2">
              <div className={`stat-card px-3 py-2 h-100${cls}`}>
                <span className="small text-secondary d-block">{label}</span>
                <span className="stat-value">{Number(v).toLocaleString('en')}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
