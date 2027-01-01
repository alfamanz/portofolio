import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createApp } from '../src/app.js';
import { memoryStore } from '../src/lib/store.js';
import { reset as resetRateLimit } from '../src/lib/rateLimit.js';
import { emailKey, messageHash } from '../src/lib/hash.js';

let ipCounter = 0;
function nextIp() {
  ipCounter += 1;
  return `10.0.${Math.floor(ipCounter / 250)}.${ipCounter % 250}`;
}

async function withServer(fn, env = {}) {
  resetRateLimit();
  const saved = {};
  for (const [k, v] of Object.entries(env)) {
    saved[k] = process.env[k];
    process.env[k] = v;
  }
  const store = memoryStore();
  const srv = createServer(createApp({ store }));
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  try {
    await fn({ base, store });
  } finally {
    await new Promise((r) => srv.close(r));
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
}

function post(base, body, headers = {}) {
  return fetch(`${base}/api/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

const valid = {
  name: 'Alfa',
  email: 'Alfa@Example.com ',
  message: 'Halo, saya tertarik kerja sama.',
};

test('GET /api/health returns ok', async () => {
  await withServer(async ({ base }) => {
    const res = await fetch(`${base}/api/health`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { ok: true, version: '1.0.0' });
  });
});

test('unknown route is 404, wrong method on contact is 405', async () => {
  await withServer(async ({ base }) => {
    assert.equal((await fetch(`${base}/nope`)).status, 404);
    assert.equal((await fetch(`${base}/api/contact`)).status, 405);
  });
});

test('valid contact is 201 with an id', async () => {
  await withServer(async ({ base }) => {
    const res = await post(base, valid);
    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.match(body.id, /^c_[0-9a-f]{24}$/);
  });
});

test('malformed JSON and array bodies are 400', async () => {
  await withServer(async ({ base }) => {
    const bad = await post(base, '{"name": ');
    assert.equal(bad.status, 400);
    assert.deepEqual(await bad.json(), { ok: false, error: 'malformed_body' });

    const arr = await post(base, [1, 2, 3]);
    assert.equal(arr.status, 400);
  });
});

test('invalid email is 422 with field detail', async () => {
  await withServer(async ({ base }) => {
    const res = await post(base, { ...valid, email: 'not-an-email' });
    assert.equal(res.status, 422);
    const body = await res.json();
    assert.equal(body.error, 'validation_failed');
    assert.equal(body.fields.email, 'invalid_email');
  });
});

test('single-character TLD is rejected now', async () => {
  await withServer(async ({ base }) => {
    const res = await post(base, { ...valid, email: 'a@b.c' });
    assert.equal(res.status, 422);
  });
});

test('short message is 422', async () => {
  await withServer(async ({ base }) => {
    const res = await post(base, { ...valid, message: 'hi' });
    assert.equal(res.status, 422);
    assert.equal((await res.json()).fields.message, 'too_short');
  });
});

test('unknown source is 422, not silently rewritten', async () => {
  await withServer(async ({ base }) => {
    const res = await post(base, { ...valid, source: 'sidebar' });
    assert.equal(res.status, 422);
    assert.equal((await res.json()).fields.source, 'invalid');
  });
});

test('name limit counts code points, so 100 emoji pass', async () => {
  await withServer(async ({ base }) => {
    const res = await post(base, { ...valid, name: '🎉'.repeat(100) });
    assert.equal(res.status, 201);
  });
});

test('name with control characters is 422', async () => {
  await withServer(async ({ base }) => {
    const res = await post(base, { ...valid, name: 'Alfa\nBCC: x@y.z' });
    assert.equal(res.status, 422);
    assert.equal((await res.json()).fields.name, 'invalid_chars');
  });
});

test('same email and message twice is 409', async () => {
  await withServer(async ({ base }) => {
    assert.equal((await post(base, valid)).status, 201);
    const res = await post(base, valid);
    assert.equal(res.status, 409);
    assert.deepEqual(await res.json(), { ok: false, error: 'duplicate_message' });
  });
});

test('sixth request in the window is 429 with body and Retry-After header', async () => {
  await withServer(
    async ({ base }) => {
      const origin = { Origin: 'https://portofolio.vercel.app' };
      for (let i = 0; i < 5; i += 1) {
        const res = await post(base, { ...valid, message: `Pesan nomor ${i} yang cukup panjang.` }, origin);
        assert.equal(res.status, 201);
      }
      const res = await post(base, { ...valid, message: 'Pesan keenam yang cukup panjang.' }, origin);
      assert.equal(res.status, 429);
      const body = await res.json();
      assert.equal(body.error, 'rate_limited');
      assert.ok(body.retry_after >= 1 && body.retry_after <= 60);
      assert.equal(res.headers.get('retry-after'), String(body.retry_after));
      assert.match(res.headers.get('access-control-expose-headers') ?? '', /Retry-After/);
    },
    { CORS_ORIGINS: 'https://portofolio.vercel.app' },
  );
});

test('rate limit resets after the window', async () => {
  resetRateLimit();
  const { peek, hit } = await import('../src/lib/rateLimit.js');
  const t0 = 1_000_000;
  for (let i = 0; i < 5; i += 1) hit('k', t0 + i);
  assert.equal(peek('k', t0 + 10).allowed, false);
  assert.equal(peek('k', t0 + 61_000).allowed, true);
});

test('X-Forwarded-For is ignored unless a proxy is trusted', async () => {
  await withServer(async ({ base }) => {
    for (let i = 0; i < 5; i += 1) {
      await post(base, { ...valid, message: `Pesan nomor ${i} yang cukup panjang.` }, {
        'X-Forwarded-For': nextIp(),
      });
    }
    const res = await post(base, { ...valid, message: 'Pesan keenam yang cukup panjang.' }, {
      'X-Forwarded-For': nextIp(),
    });
    assert.equal(res.status, 429, 'rotating XFF must not reset the limit');
  });
});

test('with TRUSTED_PROXY_HOPS the rightmost hop is used', async () => {
  await withServer(
    async ({ base }) => {
      for (let i = 0; i < 6; i += 1) {
        const res = await post(base, { ...valid, message: `Pesan nomor ${i} yang cukup panjang.` }, {
          'X-Forwarded-For': `1.1.1.1, ${nextIp()}`,
        });
        assert.equal(res.status, 201, `request ${i} should be a fresh IP`);
      }
    },
    { TRUSTED_PROXY_HOPS: '1' },
  );
});

test('one sender cannot lock a victim email out from other IPs', async () => {
  await withServer(
    async ({ base }) => {
      for (let i = 0; i < 5; i += 1) {
        await post(base, { ...valid, email: 'victim@example.com', message: `Spam ${i} cukup panjang.` }, {
          'X-Forwarded-For': nextIp(),
        });
      }
      const res = await post(base, { ...valid, email: 'victim@example.com', message: 'Pesan asli dari pemilik.' }, {
        'X-Forwarded-For': nextIp(),
      });
      assert.equal(res.status, 201);
    },
    { TRUSTED_PROXY_HOPS: '1' },
  );
});

test('oversized body is a JSON 413, not a reset socket', async () => {
  await withServer(async ({ base }) => {
    const res = await post(base, { ...valid, message: 'x'.repeat(40 * 1024) });
    assert.equal(res.status, 413);
    assert.deepEqual(await res.json(), { ok: false, error: 'payload_too_large' });
  });
});

test('5000 emoji pass: UI limit and body limit agree', async () => {
  await withServer(async ({ base }) => {
    const res = await post(base, { ...valid, message: '🎉'.repeat(5000) });
    assert.equal(res.status, 201);
  });
});

test('CORS preflight is 204 with an allowlisted origin and Vary', async () => {
  await withServer(
    async ({ base }) => {
      const res = await fetch(`${base}/api/contact`, {
        method: 'OPTIONS',
        headers: { Origin: 'https://portofolio-abc123.vercel.app', 'Access-Control-Request-Method': 'POST' },
      });
      assert.equal(res.status, 204);
      assert.equal(res.headers.get('access-control-allow-origin'), 'https://portofolio-abc123.vercel.app');
      assert.equal(res.headers.get('access-control-allow-methods'), 'POST, OPTIONS');
      assert.match(res.headers.get('vary') ?? '', /Origin/);
    },
    { CORS_ORIGINS: 'https://portofolio.vercel.app,https://portofolio-*.vercel.app' },
  );
});

test('actual POST response echoes origin with Vary', async () => {
  await withServer(
    async ({ base }) => {
      const res = await post(base, valid, { Origin: 'https://portofolio.vercel.app' });
      assert.equal(res.status, 201);
      assert.equal(res.headers.get('access-control-allow-origin'), 'https://portofolio.vercel.app');
      assert.match(res.headers.get('vary') ?? '', /Origin/);
    },
    { CORS_ORIGINS: 'https://portofolio.vercel.app' },
  );
});

test('CORS preflight rejects an unknown origin', async () => {
  await withServer(
    async ({ base }) => {
      const res = await fetch(`${base}/api/contact`, {
        method: 'OPTIONS',
        headers: { Origin: 'https://evil.example', 'Access-Control-Request-Method': 'POST' },
      });
      assert.equal(res.status, 403);
      assert.equal(res.headers.get('access-control-allow-origin'), null);
      assert.match(res.headers.get('vary') ?? '', /Origin/);
    },
    { CORS_ORIGINS: 'https://portofolio.vercel.app' },
  );
});

test('honeypot looks like success: status, headers, body shape and timing', async () => {
  await withServer(async ({ base, store }) => {
    let t = Date.now();
    const real = await post(base, valid);
    const realBody = await real.text();
    const realMs = Date.now() - t;

    t = Date.now();
    const trap = await post(base, { ...valid, email: 'other@example.com', hp: 'http://spam' });
    const trapBody = await trap.text();
    const trapMs = Date.now() - t;

    assert.equal(trap.status, real.status);
    assert.equal(trap.headers.get('content-type'), real.headers.get('content-type'));
    // compare against the success path, not against itself
    assert.equal(real.headers.get('content-length'), String(Buffer.byteLength(realBody)));
    assert.equal(trap.headers.get('content-length'), String(Buffer.byteLength(trapBody)));
    assert.equal(trap.headers.get('content-length'), real.headers.get('content-length'));
    assert.deepEqual(Object.keys(JSON.parse(trapBody)).sort(), Object.keys(JSON.parse(realBody)).sort());
    assert.match(JSON.parse(trapBody).id, /^c_[0-9a-f]{24}$/);

    assert.ok(realMs >= 70 && trapMs >= 70, `both paths padded (real ${realMs}ms, trap ${trapMs}ms)`);
    assert.ok(Math.abs(trapMs - realMs) <= 40, `timing gap too wide (real ${realMs}ms, trap ${trapMs}ms)`);

    // nothing stored for the trap address, using the real hashes this time
    const stored = await store.findRecent(
      emailKey('other@example.com'),
      messageHash(valid.message),
    );
    assert.equal(stored, undefined);
  });
});

test('email is normalized before storage', async () => {
  await withServer(async ({ base, store }) => {
    await post(base, valid);
    const row = await store.findRecent(emailKey('alfa@example.com'), messageHash(valid.message));
    assert.ok(row, 'row stored under lowercased trimmed email');
    assert.equal(row.email, 'alfa@example.com');
  });
});

test('NUL byte in message is 422, not a Postgres error later', async () => {
  await withServer(async ({ base }) => {
    const res = await post(base, { ...valid, message: 'Halo\u0000dunia, pesan ini cukup panjang.' });
    assert.equal(res.status, 422);
    assert.equal((await res.json()).fields.message, 'invalid_chars');
  });
});

test('newlines in message are accepted', async () => {
  await withServer(async ({ base }) => {
    const res = await post(base, { ...valid, message: 'Baris pertama.\nBaris kedua.\n\tIndentasi.' });
    assert.equal(res.status, 201);
  });
});

test('production without Supabase config refuses to start', async () => {
  const { storeFromEnv } = await import('../src/lib/store.js');
  assert.throws(() => storeFromEnv({ NODE_ENV: 'production' }), /SUPABASE_URL/);
  assert.ok(storeFromEnv({ NODE_ENV: 'development' }));
  // explicit opt-out for previews only
  assert.ok(storeFromEnv({ NODE_ENV: 'production', ALLOW_MEMORY_STORE: '1' }));
});

test('VERCEL_ENV=production wins over ALLOW_MEMORY_STORE', async () => {
  const { storeFromEnv } = await import('../src/lib/store.js');
  assert.throws(
    () => storeFromEnv({ VERCEL_ENV: 'production', ALLOW_MEMORY_STORE: '1' }),
    /SUPABASE_URL/,
  );
  // preview may fall back to memory without any extra flag
  assert.ok(storeFromEnv({ VERCEL_ENV: 'preview' }));
});

test('a throwing store gets a JSON 500 and the process keeps serving', async () => {
  resetRateLimit();
  const inner = memoryStore();
  let boom = true;
  const store = {
    insert: (...args) => inner.insert(...args),
    findRecent: async (...args) => {
      if (boom) throw new Error('supabase down');
      return inner.findRecent(...args);
    },
  };
  const srv = createServer(createApp({ store }));
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  const savedOrigins = process.env.CORS_ORIGINS;
  process.env.CORS_ORIGINS = 'https://portofolio.vercel.app';
  try {
    const res = await post(base, valid, { Origin: 'https://portofolio.vercel.app' });
    assert.equal(res.status, 500);
    assert.deepEqual(await res.json(), { ok: false, error: 'server_error' });
    // the browser must be able to read this 500, or the UI shows "offline"
    assert.equal(res.headers.get('access-control-allow-origin'), 'https://portofolio.vercel.app');

    // the process is still alive and the next request is served normally
    boom = false;
    const next = await post(base, { ...valid, email: 'next@example.com' });
    assert.equal(next.status, 201);
  } finally {
    if (savedOrigins === undefined) delete process.env.CORS_ORIGINS;
    else process.env.CORS_ORIGINS = savedOrigins;
    await new Promise((r) => srv.close(r));
  }
});
