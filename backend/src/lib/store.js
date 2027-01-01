// Storage adapter for contact messages.
// - supabase: PostgREST with the service role key (production)
// - memory:   in-process array (tests, local dev)
// Turso is a documented alternative; see schema.sql and docs/STATUS.md.

const DEDUPE_WINDOW_MS = 10 * 60 * 1000;

export function memoryStore() {
  const rows = [];
  return {
    async insert(row) {
      rows.push({ ...row, created_at: Date.now() });
      return row.id;
    },
    async findRecent(email_key, msg_hash, now = Date.now()) {
      return rows.find(
        (r) =>
          r.email_key === email_key &&
          r.msg_hash === msg_hash &&
          now - r.created_at < DEDUPE_WINDOW_MS,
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
  return memoryStore();
}
