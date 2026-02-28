/**
 * LexML Brasil URN resolver: converts a LexML URN to an official URL.
 * @see https://www.lexml.gov.br
 */
const LEXML_URN_BASE = 'https://www.lexml.gov.br/urn';

export function urnToUrl(urn) {
  if (!urn || typeof urn !== 'string') return null;
  const trimmed = urn.trim();
  if (!trimmed) return null;
  return `${LEXML_URN_BASE}?urn=${encodeURIComponent(trimmed)}`;
}
