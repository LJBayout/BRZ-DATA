/**
 * Parse LexML Brasil URN to classify and extract structure.
 * - kind: "legislacao" | "jurisprudencia"
 * - docType: "lei" | "decreto" | "acordao" | "decisao" | "portaria" | etc.
 * - jurisdiction hints from path (federal, estado, municipal)
 */
const JURIS_INDICATORS = [
  'acordao',
  'acórdão',
  'decisao',
  'decisão',
  'sentenca',
  'sentença',
  'tribunal',
  'justica',
  'justiça',
  'recurso',
  'embargos',
  'agravo',
  'apelacao',
  'apelação',
];
const LEGIS_INDICATORS = [
  'lei',
  'decreto',
  'portaria',
  'medida.provisoria',
  'medida.provisória',
  'resolucao',
  'resolução',
  'decreto.legislativo',
  'lei.complementar',
  'emenda',
  'constituicao',
  'constituição',
];

function normalize(s) {
  return (s || '').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
}

/**
 * @param {string} urn - e.g. urn:lex:br;justica.trabalho;...:acordao:...
 * @returns {{ kind: 'legislacao'|'jurisprudencia', docType: string, jurisdiction: string, parts: string[] }}
 */
export function parseUrn(urn) {
  if (!urn || typeof urn !== 'string') {
    return { kind: 'desconhecido', docType: '', jurisdiction: '', parts: [] };
  }
  const normalized = normalize(urn);
  const parts = urn.split(/[;:]/).filter(Boolean);

  let kind = 'desconhecido';
  let docType = '';
  const jurisdictionParts = [];

  for (const p of JURIS_INDICATORS) {
    if (normalized.includes(p)) {
      kind = 'jurisprudencia';
      if (p === 'acordao' || p === 'acórdão') docType = 'acordao';
      else if (p === 'decisao' || p === 'decisão') docType = docType || 'decisao';
      else if (p === 'sentenca' || p === 'sentença') docType = docType || 'sentenca';
      else if (p === 'recurso') docType = docType || 'recurso';
      else if (p === 'agravo') docType = docType || 'agravo';
      else if (p === 'embargos') docType = docType || 'embargos';
      break;
    }
  }

  if (kind === 'desconhecido') {
    for (const p of LEGIS_INDICATORS) {
      const q = normalize(p);
      if (normalized.includes(q)) {
        kind = 'legislacao';
        if (p.includes('lei') && !p.includes('complementar')) docType = docType || 'lei';
        else if (p.includes('decreto')) docType = docType || 'decreto';
        else if (p.includes('portaria')) docType = docType || 'portaria';
        else if (p.includes('medida')) docType = docType || 'medida_provisoria';
        else if (p.includes('resolucao') || p.includes('resolução')) docType = docType || 'resolucao';
        else if (p.includes('emenda')) docType = docType || 'emenda';
        else if (p.includes('constituicao') || p.includes('constituição')) docType = docType || 'constituicao';
        else docType = docType || p.replace(/\./g, '_');
        break;
      }
    }
    // fallback: municipal/federal/estado in path often means legislation
    if (kind === 'desconhecido' && (normalized.includes('municipal') || normalized.includes('federal') || normalized.includes('estadual') || normalized.includes('estado'))) {
      if (normalized.includes('municipal:lei') || normalized.includes('municipal;lei')) {
        kind = 'legislacao';
        docType = 'lei';
      } else if (normalized.includes('lei')) {
        kind = 'legislacao';
        docType = docType || 'lei';
      }
    }
  }

  if (normalized.includes('municipal')) jurisdictionParts.push('municipal');
  if (normalized.includes('federal') || normalized.includes('br;')) jurisdictionParts.push('federal');
  if (normalized.includes('estadual') || normalized.includes('estado') || /;[\w.]+;[\w.]+:/.test(urn)) {
    if (!jurisdictionParts.includes('municipal')) jurisdictionParts.push('estadual');
  }
  const jurisdiction = jurisdictionParts[0] || (kind === 'jurisprudencia' ? 'federal' : '');

  return { kind, docType: docType || 'outro', jurisdiction, parts };
}
