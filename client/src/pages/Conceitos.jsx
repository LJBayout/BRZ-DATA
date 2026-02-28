import { Link } from 'react-router-dom';

export default function Conceitos() {
  return (
    <div className="mx-auto py-2" style={{ maxWidth: 800 }}>
      <h1 className="mb-3" style={{ color: 'var(--lex-cyan)', fontSize: '1.5rem' }}>
        <i className="bi bi-book me-2" /> BRAZ guide — concepts, research & teaching
      </h1>

      {/* Research & teaching */}
      <section className="mb-4">
        <h2 className="h5 mb-2" style={{ color: 'var(--lex-cyan)' }}>Research & teaching</h2>
        <div className="detail-panel p-3 mb-2">
          <p className="small text-secondary mb-2">
            BRAZ holds a large corpus of <strong>Brazilian legislation and case law</strong> identified by LexML URNs. Use it responsibly for teaching and research: trace how courts cite laws, how laws are amended or cited, and explore the structure of the legal corpus.
          </p>
          <ul className="small text-secondary mb-0">
            <li><strong>Teaching</strong> — Show students the difference between legislation (laws, decrees) and case law (court decisions). Use <strong>List</strong> to filter by type and authority; use <strong>URN Map</strong> to follow citation chains (e.g. “this decision cites Art. 7 CLT”). Use <strong>Stats</strong> to illustrate corpus size and distribution.</li>
            <li><strong>Research</strong> — Find documents by keyword (title/summary), then open the document and its trace: who cites it, what it cites. Copy the URN for formal citation; use “View full JSON” to inspect raw data. For authoritative sources, always cross-check with <a href="https://www.lexml.gov.br" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--lex-cyan)' }}>LexML Brasil</a> (lexml.gov.br).</li>
            <li><strong>Data</strong> — Documents come from an import (e.g. <code>lexml_urns.json</code>). Citation links are filled by jobs <code>map-urns</code> and <code>map-urns-trace</code>. Dates and counts reflect the imported dataset; run the jobs after import to get references and traces.</li>
          </ul>
        </div>
      </section>

      {/* Data flow */}
      <section className="mb-4">
        <h2 className="h5 mb-2" style={{ color: 'var(--lex-cyan)' }}>Data flow</h2>
        <div className="detail-panel mb-2 p-3">
          <div className="d-flex flex-wrap align-items-center gap-2 small">
            <span className="badge bg-secondary">lexml_urns.json</span>
            <span className="text-secondary">→</span>
            <span className="text-lex-cyan">Import (mongoimport)</span>
            <span className="text-secondary">→</span>
            <span className="badge bg-dark border border-secondary">MongoDB</span>
            <span className="text-secondary">(regulations + traces)</span>
            <span className="text-secondary">→</span>
            <span className="text-lex-cyan">API Express</span>
            <span className="text-secondary">→</span>
            <span className="badge badge-leg">List</span>
            <span className="badge badge-jur">URN Map</span>
            <span className="badge bg-dark border">Stats</span>
            <span className="badge bg-dark border">Document</span>
          </div>
          <p className="small text-secondary mb-0 mt-2">
            Documents are stored in MongoDB; the API reads from there. <strong>map-urns</strong> fills type (legislation/case law) and references; <strong>map-urns-trace</strong> fills who-cites-whom links.
          </p>
        </div>
      </section>

      {/* What each tab does */}
      <section className="mb-4">
        <h2 className="h5 mb-2" style={{ color: 'var(--lex-cyan)' }}>What each tab does</h2>
        <div className="table-responsive">
          <table className="table table-dark table-lex table-sm">
            <thead>
              <tr>
                <th style={{ width: '22%' }}>Tab</th>
                <th>What you see</th>
                <th>Data (API)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><Link to="/" className="text-lex-cyan"><i className="bi bi-list-ul me-1" /> List</Link></td>
                <td>Paginated document list, filters (authority, type, search), total counts. Click ID or “View full” for details.</td>
                <td><code className="small">/regulations</code>, <code className="small">/regulations/stats</code></td>
              </tr>
              <tr>
                <td><Link to="/mapa" className="text-lex-cyan"><i className="bi bi-diagram-3 me-1" /> URN Map</Link></td>
                <td>Enter an <strong>ID</strong> to see: mapped URN (type, docType), references in summary, “this doc cites” and “cited by”. Best for tracing citations.</td>
                <td><code className="small">/regulations/:id/trace</code></td>
              </tr>
              <tr>
                <td><Link to="/stats" className="text-lex-cyan"><i className="bi bi-bar-chart me-1" /> Stats</Link></td>
                <td>Totals by <strong>authority</strong> (Federal, State, Municipal) and <strong>type</strong> (Legislation vs Case law). Corpus overview.</td>
                <td><code className="small">/regulations/stats</code></td>
              </tr>
              <tr>
                <td><span className="text-secondary">Document</span> <small>(/doc/:id)</small></td>
                <td>Single document: title, URN, summary (ementa), references, trace (cites / cited by), “View full JSON”.</td>
                <td><code className="small">/regulations/:id</code>, <code className="small">/regulations/:id/trace</code></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* URN by parts */}
      <section className="mb-4">
        <h2 className="h5 mb-2" style={{ color: 'var(--lex-cyan)' }}>Example: URN broken down</h2>
        <p className="small text-secondary mb-2">
          A LexML URN is a sequence of segments separated by <code>;</code> and <code>:</code>. The system infers <strong>type</strong> (legislation/case law) and <strong>act type</strong> (law, decree, court decision, etc.).
        </p>
        <div className="detail-panel p-3 mb-2">
          <div className="small mb-2 text-secondary">Federal legislation example:</div>
          <code className="d-block small mb-2" style={{ wordBreak: 'break-all', color: 'var(--lex-cyan)' }}>
            urn:lex:br;federal:lei:2020-03-19;14020
          </code>
          <ul className="small text-secondary mb-0 list-unstyled">
            <li><strong>urn:lex</strong> — LexML scheme</li>
            <li><strong>br</strong> — country (Brazil)</li>
            <li><strong>federal</strong> — authority level</li>
            <li><strong>lei</strong> — act type → <span className="badge badge-leg">Legislation</span></li>
            <li><strong>2020-03-19</strong> — date</li>
            <li><strong>14020</strong> — number/id</li>
          </ul>
        </div>
        <div className="detail-panel p-3">
          <div className="small mb-2 text-secondary">Case law example (labour court, TRT):</div>
          <code className="d-block small mb-2" style={{ wordBreak: 'break-all', color: 'var(--lex-purple)' }}>
            urn:lex:br;justica.trabalho;regiao.3:tribunal.regional.trabalho;turma.5:acordao:2025-03-27;0011023-20.2024.5.03.0057
          </code>
          <ul className="small text-secondary mb-0 list-unstyled">
            <li><strong>justica.trabalho</strong> — labour justice</li>
            <li><strong>regiao.3</strong> — 3rd region</li>
            <li><strong>tribunal.regional.trabalho</strong> — TRT</li>
            <li><strong>acordao</strong> — court decision → <span className="badge badge-jur">Case law</span></li>
            <li>Remaining parts identify chamber, date and case number.</li>
          </ul>
        </div>
      </section>

      {/* Step-by-step + commands */}
      <section className="mb-4">
        <h2 className="h5 mb-2" style={{ color: 'var(--lex-cyan)' }}>Step-by-step: from zero to trace</h2>
        <ol className="small text-secondary mb-2">
          <li className="mb-1"><strong>Start environment</strong> — <code>docker compose up -d</code> (Mongo + API with UI on port 3000).</li>
          <li className="mb-1"><strong>Import documents</strong> — <code>npm run import:sample</code> (50k) or <code>npm run import</code> (full file). Data goes into <code>regulations</code> collection.</li>
          <li className="mb-1"><strong>Map URNs and references</strong> — fills <code>urnKind</code>, <code>urnDocType</code> and <code>referencias</code> in the summary. See commands below.</li>
          <li className="mb-1"><strong>Generate trace (who cites whom)</strong> — fills <code>traces</code> collection. Only then do “cites” and “cited by” appear in the UI.</li>
          <li className="mb-1"><strong>Use the UI</strong> — List to browse, URN Map for one ID, Stats for totals, Document for detail + JSON.</li>
        </ol>
        <div className="detail-panel p-3">
          <h3 className="h6 text-lex-cyan mb-2">Useful commands (with Docker)</h3>
          <p className="small text-secondary mb-2">With containers running (<code>docker compose up -d</code>):</p>
          <pre className="small bg-dark text-light p-3 rounded mb-2 mb-md-0" style={{ overflow: 'auto' }}>
{`# Map URN type + extract references from summary
docker compose exec api npm run map-urns

# Generate citation links (traces)
docker compose exec api npm run map-urns-trace`}
          </pre>
          <p className="small text-secondary mt-2 mb-0">Without Docker (local MongoDB): run <code>npm run map-urns</code> and <code>npm run map-urns-trace</code> in the project directory.</p>
        </div>
      </section>

      {/* Tips */}
      <section className="mb-4">
        <h2 className="h5 mb-2" style={{ color: 'var(--lex-cyan)' }}>Tips</h2>
        <ul className="small text-secondary mb-0">
          <li><strong>Empty list or no type?</strong> Run <code>map-urns</code> to fill <code>urnKind</code> and <code>urnDocType</code>; the API also infers on the fly if the field is empty.</li>
          <li><strong>“Cited by” / “Cites” empty?</strong> Run <code>map-urns-trace</code>. The job resolves references like “Lei nº X” and writes links to <code>traces</code>.</li>
          <li><strong>List search</strong> — parameter <code>q</code> searches title and summary (safe regex). Combine with authority and type filters.</li>
          <li><strong>Full document</strong> — at <code>/doc/:id</code> use “View full JSON” to inspect all document fields.</li>
          <li><strong>Performance</strong> — import and map-urns on large files can take time; use <code>import:sample</code> for quick tests.</li>
        </ul>
      </section>

      {/* Glossary */}
      <section className="mb-4">
        <h2 className="h5 mb-2" style={{ color: 'var(--lex-cyan)' }}>Glossary</h2>
        <dl className="small text-secondary mb-0">
          <dt className="text-lex-cyan mt-2">LexML</dt>
          <dd>Brazilian standard for identifying legal documents. Each document can be referenced by a URN.</dd>
          <dt className="text-lex-cyan mt-2">URN</dt>
          <dd>Unique document identifier (e.g. <code>urn:lex:br;federal:lei:2020-03-19;14020</code>). The system <strong>maps</strong> the URN to type (legislation/case law) and act type (law, decree, court decision, etc.).</dd>
          <dt className="text-lex-cyan mt-2">References in summary</dt>
          <dd>Mentions of other norms in the summary text (e.g. “art. 7º da CLT”). Extracted by job <code>map-urns</code> and stored in <code>referencias</code>.</dd>
          <dt className="text-lex-cyan mt-2">Trace</dt>
          <dd>Links between documents: “this document <strong>cites</strong> these” and “is <strong>cited by</strong> these”. Stored in <code>traces</code> collection (job <code>map-urns-trace</code>).</dd>
          <dt className="text-lex-cyan mt-2">Authority</dt>
          <dd>Level: Federal, State, Municipal (and variants like Distrital).</dd>
          <dt className="text-lex-cyan mt-2">Type (URN)</dt>
          <dd>Document classification: <span className="badge badge-leg">Legislation</span> (laws, decrees) or <span className="badge badge-jur">Case law</span> (court decisions).</dd>
        </dl>
      </section>

      {/* Learn more */}
      <section className="mb-4">
        <h2 className="h5 mb-2" style={{ color: 'var(--lex-cyan)' }}>Learn more</h2>
        <ul className="small text-secondary mb-0">
          <li><strong>LexML Brasil</strong> — <a href="https://www.lexml.gov.br" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--lex-cyan)' }}>lexml.gov.br</a> — official portal of the Legislative and Legal Information Network; search and browse by URN. Use for authoritative sources.</li>
          <li><strong>URN LexML structure</strong> — the <code>urn:lex</code> format follows a hierarchy (country ; jurisdiction ; body ; type ; date ; identifier). BRAZ interprets segments like <code>lei</code>, <code>acordao</code>, <code>decreto</code> to classify.</li>
          <li><strong>This project</strong> — README in the repo root for environment, import and scripts; API at <code>/regulations</code> and <code>/health</code>.</li>
        </ul>
      </section>

      <p className="small text-secondary mt-3">
        <Link to="/" style={{ color: 'var(--lex-cyan)' }}><i className="bi bi-list-ul me-1" /> List</Link>
        {' · '}
        <Link to="/mapa" style={{ color: 'var(--lex-cyan)' }}>URN Map</Link>
        {' · '}
        <Link to="/stats" style={{ color: 'var(--lex-cyan)' }}>Stats</Link>
      </p>
    </div>
  );
}
