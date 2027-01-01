// Sliding-window rate limiter, in-memory. Swap the store for Redis or a
// database table when the backend runs on more than one instance.
const WINDOW_MS = 60_000;
const LIMIT = 5;

const buckets = new Map();

export function rateLimit(key, now = Date.now()) {
  const hits = (buckets.get(key) ?? []).filter((t) => now - t < WINDOW_MS);

  if (hits.length >= LIMIT) {
    const retryAfter = Math.ceil((WINDOW_MS - (now - hits[0])) / 1000);
    buckets.set(key, hits);
    return { allowed: false, retryAfter: Math.max(retryAfter, 1) };
  }

  hits.push(now);
  buckets.set(key, hits);
  return { allowed: true, retryAfter: 0 };
}

// keeps the map from growing forever
export function sweep(now = Date.now()) {
  for (const [key, hits] of buckets) {
    const live = hits.filter((t) => now - t < WINDOW_MS);
    if (live.length === 0) buckets.delete(key);
    else buckets.set(key, live);
  }
}

export function reset() {
  buckets.clear();
}
