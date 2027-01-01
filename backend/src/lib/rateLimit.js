// Sliding-window rate limiter, in-memory.
// peek() never mutates, hit() records one request. Callers peek every key
// first and only hit when all of them are allowed, so a rejected request
// does not consume another key's budget.
const WINDOW_MS = 60_000;
const LIMIT = 5;

const buckets = new Map();

function liveHits(key, now) {
  return (buckets.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
}

export function peek(key, now = Date.now()) {
  const hits = liveHits(key, now);
  if (hits.length < LIMIT) return { allowed: true, retryAfter: 0 };
  const retryAfter = Math.max(Math.ceil((WINDOW_MS - (now - hits[0])) / 1000), 1);
  return { allowed: false, retryAfter };
}

export function hit(key, now = Date.now()) {
  const hits = liveHits(key, now);
  hits.push(now);
  buckets.set(key, hits);
}

export function sweep(now = Date.now()) {
  for (const [key, hits] of buckets) {
    if (liveHits(key, now).length === 0) buckets.delete(key);
  }
}

export function reset() {
  buckets.clear();
}

// bounded memory: expired keys are dropped every window
const sweeper = setInterval(() => sweep(), WINDOW_MS);
sweeper.unref?.();
