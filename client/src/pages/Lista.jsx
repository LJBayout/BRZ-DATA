import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { fetchStats, fetchRegulations } from '../api';
import { urnToUrl } from '../lib/urnUrl';

function kindLabel(kind, docType) {
  if (kind === 'legislacao') return 'Legislation' + (docType ? ' · ' + docType : '');
  if (kind === 'jurisprudencia') return 'Case law' + (docType ? ' · ' + docType : '');
  return '—';
}

function badgeClass(kind) {
  if (kind === 'legislacao') return 'badge badge-leg';
  if (kind === 'jurisprudencia') return 'badge badge-jur';
  return 'badge badge-unk';
}

export default function Lista() {
  const [stats, setStats] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [limit, setLimit] = useState(20);
  const [authority, setAuthority] = useState('');
  const [kind, setKind] = useState('');
  const [q, setQ] = useState('');
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [listLoading, setListLoading] = useState(true);

  const loadStats = useCallback(async () => {
    try {
      const d = await fetchStats();
      setStats(d);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  const loadPage = useCallback(async () => {
    setListLoading(true);
    try {
      const d = await fetchRegulations({
        page,
        limit,
        authority: authority || undefined,
        kind: kind || undefined,
        q: q.trim() || undefined,
      });
      setData(d);
      setPage(d.pagination.page);
      setTotalPages(d.pagination.totalPages);
      setError(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setListLoading(false);
    }
  }, [page, limit, authority, kind, q]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    loadPage();
  }, [loadPage]);

  const rows = data?.data || [];
  const pagination = data?.pagination || {};
  const activeFilters = [q.trim(), authority, kind].filter(Boolean).length;

  return (
    <div className="mx-auto" style={{ maxWidth: 1200 }}>
      <section className="list-hero mb-3">
        <div className="d-flex flex-wrap align-items-start justify-content-between gap-3">
          <div>
            <h1 className="h4 mb-1 d-flex align-items-center gap-2">
              <i className="bi bi-list-ul" aria-hidden />
              Documents List
            </h1>
            <p className="text-secondary small mb-2">
              Browse Brazilian legislation and case law by ID, title, authority and URN type.
              Open any item for full JSON, references and citation trace.
            </p>
            <div className="d-flex flex-wrap gap-2">
              <span className="list-hero-chip"><i className="bi bi-lightning-charge me-1" /> Fast backend query</span>
              <span className="list-hero-chip"><i className="bi bi-funnel me-1" /> {activeFilters} active filter{activeFilters === 1 ? '' : 's'}</span>
              <Link to="/conceitos" className="list-hero-chip list-hero-link">
                <i className="bi bi-book me-1" /> Guide & glossary
              </Link>
            </div>
          </div>
          <div className="small text-secondary">
            <div><strong className="text-lex-cyan">Tip:</strong> press Enter in search to apply faster.</div>
            <div>Use <strong>URN Map</strong> for who-cites-whom navigation.</div>
          </div>
        </div>
      </section>
      <div className="d-flex flex-wrap gap-2 align-items-center mb-3">
        {stats ? (
          <>
            <div className="stat-card px-3 py-2">
              <span className="small text-secondary d-block">Total</span>
              <span className="stat-value">{(stats.total || 0).toLocaleString('en')}</span>
            </div>
            {stats.byAuthority &&
              (() => {
                const order = ['Federal', 'Estadual', 'Municipal', 'Distrital'];
                const authorityLabel = { Distrital: 'Distrital (DF)' };
                const ordered = order.filter((k) => stats.byAuthority[k] != null).map((k) => [k, stats.byAuthority[k]]);
                const rest = Object.entries(stats.byAuthority).filter(([k]) => !order.includes(k));
                return [...ordered, ...rest].map(([k, v]) => (
                  <div key={k} className={'stat-card px-3 py-2 ' + (k === 'Federal' ? 'stat-federal' : '')}>
                    <span className="small text-secondary d-block" title={k === 'Distrital' ? 'Distrito Federal' : undefined}>{authorityLabel[k] || k}</span>
                    <span className="stat-value">{Number(v).toLocaleString('en')}</span>
                  </div>
                ));
              })()}
            {stats.byKind && (() => {
              const kindLabels = { legislacao: 'Legislation', jurisprudencia: 'Case law' };
              const kindClass = { legislacao: 'stat-leg', jurisprudencia: 'stat-jur' };
              const order = ['legislacao', 'jurisprudencia'];
              const entries = Object.entries(stats.byKind);
              const ordered = order.filter((k) => stats.byKind[k] != null).map((k) => [k, stats.byKind[k]]);
              const rest = entries.filter(([k]) => !order.includes(k));
              return [...ordered, ...rest].map(([k, v]) => (
                <div key={k || 'other'} className={'stat-card px-3 py-2 ' + (kindClass[k] || '')}>
                  <span className="small text-secondary d-block">{kindLabels[k] || (k === '(unmapped)' || !k ? 'Other' : k)}</span>
                  <span className="stat-value">{Number(v).toLocaleString('en')}</span>
                </div>
              ));
            })()}
          </>
        ) : (
          <span className="text-secondary">Loading…</span>
        )}
      </div>

      <div className="d-flex flex-wrap gap-2 align-items-end mb-3">
        <div>
          <label className="form-label small text-secondary mb-1">Search</label>
          <input
            type="text"
            className="form-control form-control-sm form-control-lex"
            placeholder="e.g. CLT, art. 7"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && (setPage(1), loadPage())}
            style={{ width: 200 }}
          />
        </div>
        <div>
          <label className="form-label small text-secondary mb-1">Authority</label>
          <select
            className="form-select form-select-sm form-select-lex"
            style={{ width: 'auto' }}
            value={authority}
            onChange={(e) => {
              setAuthority(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All</option>
            <option value="Federal">Federal</option>
            <option value="Estadual">Estadual</option>
            <option value="Municipal">Municipal</option>
            <option value="Distrital">Distrital (DF)</option>
            <option value="State">State</option>
          </select>
        </div>
        <div>
          <label className="form-label small text-secondary mb-1">Type (URN)</label>
          <select
            className="form-select form-select-sm form-select-lex"
            style={{ width: 'auto' }}
            value={kind}
            onChange={(e) => {
              setKind(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All</option>
            <option value="legislacao">Legislation</option>
            <option value="jurisprudencia">Case law</option>
          </select>
        </div>
        <div>
          <label className="form-label small text-secondary mb-1">Per page</label>
          <select
            className="form-select form-select-sm form-select-lex"
            style={{ width: 'auto' }}
            value={limit}
            onChange={(e) => {
              setLimit(Number(e.target.value));
              setPage(1);
            }}
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
          </select>
        </div>
        <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => (setPage(1), loadPage())}>
          <i className="bi bi-search me-1" /> Apply
        </button>
      </div>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      <nav className="d-flex align-items-center gap-2 mb-2">
        <ul className="pagination pagination-sm pagination-lex mb-0">
          <li className={'page-item ' + (page <= 1 ? 'disabled' : '')}>
            <button type="button" className="page-link" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1 || listLoading}>
              Previous
            </button>
          </li>
          <li className={'page-item ' + (page >= totalPages ? 'disabled' : '')}>
            <button type="button" className="page-link" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages || listLoading}>
              Next
            </button>
          </li>
        </ul>
        <span className="text-secondary small">
          Page {page} of {listLoading ? '…' : totalPages} ({listLoading ? '…' : (pagination.total || 0).toLocaleString('en')} total)
        </span>
      </nav>

      <div className="table-responsive">
        <table className="table table-dark table-hover table-striped table-lex">
          <thead>
            <tr>
              <th style={{ width: 60 }}>ID</th>
              <th style={{ width: 120 }}>Type</th>
              <th style={{ width: 100 }}>Authority</th>
              <th>Title</th>
              <th>URN</th>
              <th style={{ width: 100 }}></th>
            </tr>
          </thead>
          <tbody>
            {listLoading ? (
              Array.from({ length: Math.min(limit, 10) }, (_, i) => (
                <tr key={'skeleton-' + i}>
                  <td><span className="skeleton-cell skeleton-short d-inline-block" style={{ width: 36 }} /></td>
                  <td><span className="skeleton-cell skeleton-medium d-inline-block" style={{ width: 100 }} /></td>
                  <td><span className="skeleton-cell skeleton-short d-inline-block" style={{ width: 70 }} /></td>
                  <td><span className="skeleton-cell d-inline-block" style={{ width: '85%', maxWidth: 280 }} /></td>
                  <td><span className="skeleton-cell d-inline-block" style={{ width: '75%', maxWidth: 200 }} /></td>
                  <td><span className="skeleton-cell skeleton-short d-inline-block" style={{ width: 72 }} /></td>
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-secondary">
                  No results.
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const k = row.urnKind || row.urnMap?.kind || '';
                const docType = row.urnDocType || row.urnMap?.docType || '';
                const title = (row.title || '').slice(0, 65);
                const urnSnippet = (row.urn || '').slice(0, 55);
                return (
                  <tr key={row.id}>
                    <td>
                      <Link to={'/doc/' + row.id} className="text-decoration-none fw-bold" style={{ color: 'var(--lex-cyan)' }}>
                        {row.id}
                      </Link>
                    </td>
                    <td><span className={badgeClass(k)}>{kindLabel(k, docType)}</span></td>
                    <td>{row.authority || '—'}</td>
                    <td title={row.title || ''}>{title}{title.length >= 65 ? '…' : ''}</td>
                    <td>
                      <code className="small">{urnSnippet}{urnSnippet.length >= 55 ? '…' : ''}</code>
                      {row.urn && urnToUrl(row.urn) && (
                        <a href={urnToUrl(row.urn)} target="_blank" rel="noopener noreferrer" className="ms-1" title="Open in LexML Brasil" style={{ color: 'var(--lex-cyan)' }}>
                          <i className="bi bi-box-arrow-up-right" />
                        </a>
                      )}
                    </td>
                    <td>
                      <Link to={'/doc/' + row.id} className="btn btn-sm btn-outline-secondary">
                        <i className="bi bi-box-arrow-up-right me-1" /> View full
                      </Link>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

    </div>
  );
}
