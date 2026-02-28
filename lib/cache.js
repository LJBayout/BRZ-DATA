/**
 * Optional Redis cache for API responses.
 * If REDIS_URL is not set or Redis is unavailable, get() returns null and set() is a no-op.
 */

let client = null;
let connected = false;

const REDIS_URL = process.env.REDIS_URL;
const DEFAULT_TTL_SEC = 300; // 5 minutes

export async function connect() {
  if (!REDIS_URL || client) return;
  try {
    const { createClient } = await import('redis');
    client = createClient({ url: REDIS_URL });
    client.on('error', (err) => console.warn('[cache] Redis error:', err.message));
    await client.connect();
    connected = true;
    if (process.env.NODE_ENV !== 'production') {
      console.log('[cache] Redis connected');
    }
  } catch (err) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn('[cache] Redis not available:', err.message);
    }
  }
}

export function isAvailable() {
  return connected && client;
}

/**
 * @param {string} key - Cache key
 * @returns {Promise<string|null>} Cached JSON string or null
 */
export async function get(key) {
  if (!isAvailable()) return null;
  try {
    return await client.get(key);
  } catch (_) {
    return null;
  }
}

/**
 * @param {string} key - Cache key
 * @param {string} value - JSON string to store
 * @param {number} [ttlSec] - TTL in seconds (default 300)
 */
export async function set(key, value, ttlSec = DEFAULT_TTL_SEC) {
  if (!isAvailable()) return;
  try {
    await client.setEx(key, ttlSec, value);
  } catch (_) {}
}

/**
 * Get cached JSON or null. Set with optional TTL.
 */
export async function getJson(key) {
  const raw = await get(key);
  if (raw == null) return null;
  try {
    return JSON.parse(raw);
  } catch (_) {
    return null;
  }
}

export async function setJson(key, value, ttlSec = DEFAULT_TTL_SEC) {
  await set(key, JSON.stringify(value), ttlSec);
}
