import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createApp } from '../src/app.js';
import { memoryStore } from '../src/lib/store.js';
import { reset as resetRateLimit } from '../src/lib/rateLimit.js';

let ipCounter = 0;
function nextIp() {
  ipCounter += 1;
  return `10.0.0.${ipCounter}`;
}

async function withServer(fn) {
  resetRateLimit();
  const store = memoryStore();
  const srv = createServer(createApp({ store }));
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  try {
    await fn({ base, store });
  } finally {
    await new Promise((r) => srv.close(r));
  }
}

function post(base, body, ip = nextIp()) {
  return fetch(`${base}/api/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ip },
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

test('unknown route is 404', async () => {
  await withServer(async ({ base }) => {
    const res = await fetch(`${base}/nope`);
    assert.equal(res.status, 404);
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

test('malformed JSON is 400', async () => {
  await withServer(async ({ base }) => {
    const res = await post(base, '{"name": ');
    assert.equal(res.status, 400);
    assert.deepEqual(await res.json(), { ok: false, error: 'malformed_body' });
  });
});

test('array body is 400', async () => {
  await withServer(async ({ base }) => {
    const res = await post(base, [1, 2, 3]);
    assert.equal(res.status, 400);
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

test('short message is 422', async () => {
  await withServer(async ({ base }) => {
    const res = await post(base, { ...valid, message: 'hi' });
    assert.equal(res.status, 422);
    assert.equal((await res.json()).fields.message, 'too_short');
  });
});

test('same email and message twice is 409', async () => {
  await withServer(async ({ base }) => {
    const ip = nextIp();
    assert.equal((await post(base, valid, ip)).status, 201);
    const res = await post(base, valid, ip);
    assert.equal(res.status, 409);
    assert.deepEqual(await res.json(), { ok: false, error: 'duplicate_message' });
  });
});

test('sixth request in the window is 429 with retry_after', async () => {
  await withServer(async ({ base }) => {
    const ip = nextIp();
    for (let i = 0; i < 5; i += 1) {
      const res = await post(base, { ...valid, message: `Pesan nomor ${i} yang cukup panjang.` }, ip);
      assert.equal(res.status, 201);
    }
    const res = await post(base, { ...valid, message: 'Pesan keenam yang cukup panjang.' }, ip);
    assert.equal(res.status, 429);
    const body = await res.json();
    assert.equal(body.error, 'rate_limited');
    assert.ok(body.retry_after >= 1 && body.retry_after <= 60);
  });
});

test('honeypot looks like success and stores nothing', async () => {
  await withServer(async ({ base, store }) => {
    const real = await post(base, valid);
    const realBody = await real.text();

    const trap = await post(base, { ...valid, email: 'other@example.com', hp: 'http://spam' });
    const trapBody = await trap.text();

    assert.equal(trap.status, real.status);
    assert.equal(trap.headers.get('content-type'), real.headers.get('content-type'));
    assert.equal(trap.headers.get('content-length'), String(Buffer.byteLength(trapBody)));

    const shape = (s) => Object.keys(JSON.parse(s)).sort().join(',');
    assert.equal(shape(trapBody), shape(realBody));
    assert.match(JSON.parse(trapBody).id, /^c_[0-9a-f]{24}$/);

    const stored = await store.findRecent(
      (await import('../src/lib/hash.js')).emailKey('other@example.com'),
      'x',
    );
    assert.equal(stored, undefined);
  });
});

test('email is normalized before storage', async () => {
  await withServer(async ({ base, store }) => {
    await post(base, valid);
    const { emailKey } = await import('../src/lib/hash.js');
    const row = await store.findRecent(emailKey('alfa@example.com'), (await import('../src/lib/hash.js')).messageHash(valid.message));
    assert.ok(row, 'row stored under lowercased trimmed email');
  });
});
