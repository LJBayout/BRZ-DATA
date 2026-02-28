const API = '';
const ADMIN_STORAGE_KEY = 'braz_admin_session';

// Session-based layers: guest (default) sees everything; admin can refresh/rebuild trace.
// Multiple admin logins supported (client-side check only; use real auth in production).
const ADMIN_LOGINS = [
  ['admin', 'admin'],
  ['editor', 'editor'],
];

export function isAdminSession() {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(ADMIN_STORAGE_KEY) === '1';
  } catch (_) {
    return false;
  }
}

export function setAdminSession(active) {
  if (typeof localStorage === 'undefined') return;
  if (active) localStorage.setItem(ADMIN_STORAGE_KEY, '1');
  else localStorage.removeItem(ADMIN_STORAGE_KEY);
}

export function checkAdminLogin(username, password) {
  const u = (username || '').trim();
  const p = password || '';
  return ADMIN_LOGINS.some(([user, pass]) => user === u && pass === p);
}

function authHeaders() {
  return isAdminSession() ? { 'x-admin-session': '1' } : {};
}

async function parseOrThrow(r, fallbackMsg) {
  const text = await r.text();
  if (r.ok) {
    try {
      return text ? JSON.parse(text) : {};
    } catch (_) {
      throw new Error(fallbackMsg);
    }
  }
  let msg = fallbackMsg;
  try {
    const body = JSON.parse(text);
    if (body && typeof body.error === 'string') msg = body.error;
  } catch (_) {
    if (text) msg = `${fallbackMsg}: ${text.slice(0, 200)}`;
  }
  throw new Error(msg);
}

export async function fetchStats() {
  const r = await fetch(API + '/regulations/stats', { headers: authHeaders() });
  return parseOrThrow(r, 'Stats failed');
}

export async function fetchRegulations(params) {
  const { page = 1, limit = 20, authority, kind, q } = params || {};
  const search = new URLSearchParams({ page, limit });
  if (authority) search.set('authority', authority);
  if (kind) search.set('kind', kind);
  if (q) search.set('q', q);
  const r = await fetch(API + '/regulations?' + search, { headers: authHeaders() });
  return parseOrThrow(r, 'List failed');
}

export async function fetchTrace(id, options = {}) {
  const { refresh = false } = options;
  const url = new URL(API + '/regulations/' + id + '/trace', window.location.origin);
  if (refresh) url.searchParams.set('refresh', '1');
  const r = await fetch(url.pathname + url.search, { headers: authHeaders() });
  return parseOrThrow(r, 'Trace failed');
}

export async function fetchRegulation(id) {
  const r = await fetch(API + '/regulations/' + id, { headers: authHeaders() });
  if (!r.ok) throw new Error('Not found');
  return r.json();
}
