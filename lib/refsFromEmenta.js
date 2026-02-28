/**
 * Extrai referências a normas da ementa (Lei nº X, Decreto Y, art. Z da CLT, etc.)
 * Retorna lista de { type, ref, relation? } para armazenar ou cruzar com URNs.
 */
const PATTERNS = [
  // Lei nº 1234, Lei 1234/56, Lei n. 123
  { type: 'lei', relation: null, regex: /\bLei\s+(?:n[º°.]?|n[º°.]?\s*)?(\d+(?:\/\d{2,4})?)/gi },
  // Decreto nº X, Decreto 1234/56
  { type: 'decreto', relation: null, regex: /\bDecreto\s+(?:n[º°.]?|n[º°.]?\s*)?(\d+(?:\/\d{2,4})?)/gi },
  // art. 879 da CLT, artigo 5º da CRFB, art. 833, IV, do CPC
  { type: 'artigo', relation: 'cita', regex: /\b(?:art\.?|artigo)\s*(\d+[º°.]?(?:\s*[, e]+\s*(?:IV|V?I{0,3}|[IVXLCDM]+))?)\s*(?:da\s+)?(CLT|CPC|CRFB|CF|CR\/88|Código Civil)/gi },
  // Medida Provisória nº X
  { type: 'medida_provisoria', relation: null, regex: /\bMedida\s+Provis[oó]ria\s+(?:n[º°.]?)?(\d+(?:\/\d{2,4})?)/gi },
  // Súmula n. 150, Súmula nº X
  { type: 'sumula', relation: 'cita', regex: /\bS[úu]mula\s+(?:n[º°.]?|n\.?)\s*(\d+)/gi },
  // Altera o artigo X da Lei nº Y / Altera a Lei nº Y
  { type: 'lei', relation: 'altera', regex: /\bAltera\s+(?:o\s+)?(?:artigo\s+)?[\dº.]*\s*(?:da\s+)?(?:Lei\s+(?:n[º°.]?)?(\d+(?:\/\d{2,4})?))/gi },
  // Revoga a Lei nº X
  { type: 'lei', relation: 'revoga', regex: /\bRevoga\s+(?:a\s+)?(?:Lei\s+(?:n[º°.]?)?(\d+(?:\/\d{2,4})?)|(?:Lei\s+)?(?:n[º°.]?)?(\d+))/gi },
];

/**
 * @param {string} ementa
 * @returns {{ type: string, ref: string, relation?: string }[]}
 */
export function extractRefs(ementa) {
  if (!ementa || typeof ementa !== 'string') return [];
  const seen = new Set();
  const out = [];

  for (const { type, relation, regex } of PATTERNS) {
    let m;
    const re = new RegExp(regex.source, regex.flags);
    while ((m = re.exec(ementa)) !== null) {
      const ref = m[0].trim();
      const key = `${type}:${ref}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({
        type,
        ref,
        ...(relation && { relation }),
      });
    }
  }
  return out;
}
