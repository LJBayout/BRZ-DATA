import { useState } from 'react';
import { urnToUrl } from '../lib/urnUrl';

function kindLabel(kind, docType) {
  if (kind === 'legislacao') return 'Legislation' + (docType ? ` · ${docType}` : '');
  if (kind === 'jurisprudencia') return 'Case law' + (docType ? ` · ${docType}` : '');
  return '—';
}

function badgeClass(kind) {
  if (kind === 'legislacao') return 'badge badge-leg';
  if (kind === 'jurisprudencia') return 'badge badge-jur';
  return 'badge badge-unk';
}

export default function TracePanel({ data, onLoadId, onLoadIdHere, onRefetch }) {
  const [copied, setCopied] = useState(false);
  const doc = data?.document || {};
  const urnMap = data?.urnMap || {};
  const referencias = data?.referencias || [];
  const cites = data?.cites || [];
  const citedBy = data?.citedBy || [];
  const urn = doc.urn || '';

  const copyUrn = () => {
    if (urn && navigator.clipboard) {
      navigator.clipboard.writeText(urn).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      });
    }
  };

  const nCites = cites.length;
  const nCitedBy = citedBy.length;
  const nRefs = referencias.length;

  return (
    <div className="detail-panel">
      {/* Resumo de relacionamentos */}
      <div className="d-flex flex-wrap gap-3 align-items-center small mb-3 pb-2 border-bottom border-secondary">
        <span className="text-lex-cyan fw-bold">Summary</span>
        <span><strong>{nCites}</strong> cites</span>
        <span><strong>{nCitedBy}</strong> cited by</span>
        <span><strong>{nRefs}</strong> refs in summary</span>
      </div>
      <h3>Document {doc.id}</h3>
      <div className="d-flex flex-wrap gap-2 align-items-center small text-secondary mb-2">
        <span className={badgeClass(doc.urnKind || urnMap.kind)}>
          {kindLabel(doc.urnKind || urnMap.kind, doc.urnDocType || urnMap.docType)}
        </span>
        <span>Authority: {doc.authority || '—'}</span>
        <span className="d-flex align-items-center gap-1 flex-wrap">
          URN: <code className="small" style={{ wordBreak: 'break-all' }}>{urn.slice(0, 80)}{urn.length > 80 ? '…' : ''}</code>
          <button type="button" className="btn btn-sm btn-outline-secondary py-0" onClick={copyUrn}>
            {copied ? 'Copied!' : 'Copy'}
          </button>
          {urn && urnToUrl(urn) && (
            <a href={urnToUrl(urn)} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-outline-secondary py-0" title="Open in LexML Brasil">
              <i className="bi bi-box-arrow-up-right" /> URL
            </a>
          )}
        </span>
      </div>
      {doc.title && <p className="mb-2"><strong>{doc.title}</strong></p>}
      {(urnMap.kind || urnMap.docType) && (
        <div className="small text-secondary mb-2">
          URN mapped: {urnMap.kind || ''} {urnMap.docType ? ` · ${urnMap.docType}` : ''} {urnMap.jurisdiction ? ` · ${urnMap.jurisdiction}` : ''}
        </div>
      )}
      {doc.ementa && (
        <div className="small text-secondary mb-2" style={{ maxHeight: '8em', overflowY: 'auto' }}>
          {doc.ementa.slice(0, 600)}{doc.ementa.length > 600 ? '…' : ''}
        </div>
      )}

      {referencias.length > 0 && (
        <div className="trace-section mt-3">
          <h4 className="small">References in summary (ementa)</h4>
          <ul className="list-unstyled small">
            {referencias.map((ref, i) => (
              <li key={i} className="py-1 border-bottom border-secondary">
                <span className="ref-tag">{ref.type}</span> {ref.ref} {ref.relation && <em>({ref.relation})</em>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {citedBy.length > 0 && (
        <div className="trace-section mt-3">
          <h4 className="small">Cited / amended by ({citedBy.length})</h4>
          <ul className="list-unstyled small">
            {citedBy.map((item, i) => (
              <li key={i} className="py-1 border-bottom border-secondary d-flex flex-wrap align-items-center gap-1">
                <span className="ref-tag">{item.relation || 'cita'}</span>
                <button type="button" className="btn btn-link link-primary p-0 text-start" onClick={() => onLoadId?.(item.document?.id)}>
                  {(item.document?.title || '').slice(0, 60) || `ID ${item.document?.id ?? ''}`}{((item.document?.title || '').length > 60) ? '…' : ''}
                </button>
                <span className="text-secondary">(ID {item.document?.id ?? ''})</span>
                {onLoadIdHere && item.document?.id != null && (
                  <button type="button" className="btn btn-sm btn-outline-secondary py-0 px-1 ms-1" onClick={() => onLoadIdHere(item.document.id)} title="Load trace here">
                    Load here
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {cites.length > 0 && (
        <div className="trace-section mt-3">
          <h4 className="small">This document cites ({cites.length})</h4>
          <ul className="list-unstyled small">
            {cites.map((item, i) => (
              <li key={i} className="py-1 border-bottom border-secondary d-flex flex-wrap align-items-center gap-1">
                <span className="ref-tag">{item.relation || 'cita'}</span>
                <button type="button" className="btn btn-link link-primary p-0 text-start" onClick={() => onLoadId?.(item.document?.id)}>
                  {(item.document?.title || '').slice(0, 60) || `ID ${item.document?.id ?? ''}`}{((item.document?.title || '').length > 60) ? '…' : ''}
                </button>
                <span className="text-secondary">(ID {item.document?.id ?? ''})</span>
                {onLoadIdHere && item.document?.id != null && (
                  <button type="button" className="btn btn-sm btn-outline-secondary py-0 px-1 ms-1" onClick={() => onLoadIdHere(item.document.id)} title="Load trace here">
                    Load here
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {referencias.length === 0 && citedBy.length === 0 && cites.length === 0 && (
        <div className="small text-secondary mt-2">
          <p className="mb-2">
            No references or trace links found for this document.
          </p>
          <p className="mb-2 opacity-75">
            This comes from the <strong>API + database</strong>: references are stored in the document’s <code>referencias</code> field; citation links in the <code>traces</code> collection. If nothing appears here, the DB has no data for this ID yet (or it hasn’t been extracted). Use the button below to trigger a one-time extract and backfill for this document.
          </p>
          {onRefetch && (
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              onClick={() => {
                console.log('[BRAZ] Fetch latest refs/trace requested for doc id=', doc.id);
                onRefetch();
              }}
            >
              <i className="bi bi-arrow-repeat me-1" /> Fetch latest refs/trace
            </button>
          )}
        </div>
      )}
    </div>
  );
}
