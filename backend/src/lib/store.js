// Storage adapter for contact messages.
// - supabase: PostgREST with the service role key (production)
// - memory:   in-process array (tests, local dev)
// Turso is a documented alternative; see schema.sql and docs/STATUS.md.

export const DEDUPE_WINDOW_MS = 10 * 60 * 1000;

export function memoryStore() {
  const rows = [];
  return {
    async insert(row) {
      const slot = row.dedupe_slot;
      const clash = rows.some(
        (r) => r.email_key === row.email_key && r.msg_hash === row.msg_hash && r.dedupe_slot === slot,
      );
      if (clash) throw Object.assign(new Error('conflict'), { code: 'CONFLICT' });
      rows.push({ ...row });
      return row.id;
    },
    async findRecent(email_key, msg_hash, now = Date.now()) {
      const since = now - DEDUPE_WINDOW_MS;
      return rows.find(
        (r) =>
          r.email_key === email_key &&
          r.msg_hash === msg_hash &&
          Date.parse(r.created_at) >= since,
      );
    },
  };
}

export function supabaseStore({ url, key, table = 'contact_messages', fetchImpl = fetch }) {
  const base = `${url.replace(/\/$/, '')}/rest/v1/${table}`;
  const headers = {
    apikey: key,
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/json',
  };

  return {
    async insert(row) {
      const res = await fetchImpl(base, {
        method: 'POST',
        headers: { ...headers, Prefer: 'return=minimal' },
        body: JSON.stringify(row),
      });
      // 409 comes from the unique index on (email_key, msg_hash, dedupe_slot):
      // it closes the check-then-insert race
      if (res.status === 409) throw Object.assign(new Error('conflict'), { code: 'CONFLICT' });
      if (!res.ok) throw new Error(`supabase insert failed: ${res.status}`);
      return row.id;
    },
    async findRecent(email_key, msg_hash, now = Date.now()) {
      const since = new Date(now - DEDUPE_WINDOW_MS).toISOString();
      const qs = new URLSearchParams({
        email_key: `eq.${email_key}`,
        msg_hash: `eq.${msg_hash}`,
        created_at: `gte.${since}`,
        select: 'id',
        limit: '1',
      });
      const res = await fetchImpl(`${base}?${qs}`, { headers });
      if (!res.ok) throw new Error(`supabase select failed: ${res.status}`);
      const rows = await res.json();
      return rows[0];
    },
  };
}

export function storeFromEnv(env = process.env) {
  if (env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY) {
    return supabaseStore({ url: env.SUPABASE_URL, key: env.SUPABASE_SERVICE_ROLE_KEY });
  }
  // never fall back to memory in production: messages would vanish on restart.
  // VERCEL_ENV is the authoritative signal on Vercel, so a stray
  // ALLOW_MEMORY_STORE can never silence production there.
  const production = env.VERCEL_ENV
    ? env.VERCEL_ENV === 'production'
    : env.NODE_ENV === 'production';
  const memoryOptOut = env.VERCEL_ENV
    ? env.VERCEL_ENV !== 'production'
    : env.ALLOW_MEMORY_STORE === '1';
  if (production && !memoryOptOut) {
    throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required in production');
  }
  return memoryStore();
}
