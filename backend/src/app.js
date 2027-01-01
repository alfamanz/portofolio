import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { validateContact } from './lib/validate.js';
import { emailKey, messageHash, ipHash } from './lib/hash.js';
import { peek, hit } from './lib/rateLimit.js';
import { storeFromEnv, DEDUPE_WINDOW_MS } from './lib/store.js';

// 32 KB: 5000 code points of 4-byte emoji (~20 KB) plus JSON overhead must
// fit, or the UI limit and the server limit disagree.
const MAX_BODY = 32 * 1024;
// every /api/contact response waits at least this long, success and honeypot
// alike, so the two paths cannot be told apart by timing
const PAD_MS = Number(process.env.RESPONSE_PAD_MS ?? 80);

function send(res, status, body, headers = {}) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload),
    'Cache-Control': 'no-store',
    ...headers,
  });
  res.end(payload);
}

function pad(startedAt) {
  const left = PAD_MS - (Date.now() - startedAt);
  return left > 0 ? new Promise((r) => setTimeout(r, left)) : Promise.resolve();
}

async function respond(res, startedAt, status, body, headers) {
  await pad(startedAt);
  send(res, status, body, headers);
}

// Reads at most MAX_BODY bytes. On overflow it keeps draining the request so
// the connection stays usable and the client gets a real 413 instead of a
// reset socket.
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    let tooLarge = false;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        tooLarge = true;
        chunks.length = 0;
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (tooLarge) reject(Object.assign(new Error('body too large'), { code: 'TOO_LARGE' }));
      else resolve(Buffer.concat(chunks).toString('utf8'));
    });
    req.on('error', reject);
  });
}

// X-Forwarded-For is client-controlled unless a proxy you own appends to it.
// Default: trust nothing, use the socket address. Behind Vercel (or any single
// reverse proxy) set TRUSTED_PROXY_HOPS=1, and the *rightmost* entries are used,
// because that is the hop your proxy appended.
export function clientIp(req, env = process.env) {
  const hops = Number(env.TRUSTED_PROXY_HOPS ?? 0);
  const socketIp = req.socket.remoteAddress ?? 'unknown';
  if (!Number.isInteger(hops) || hops <= 0) return socketIp;

  const header = req.headers['x-forwarded-for'];
  const chain = typeof header === 'string' ? header.split(',').map((s) => s.trim()).filter(Boolean) : [];
  const index = chain.length - hops;
  return index >= 0 ? chain[index] : socketIp;
}

function corsFor(req, env = process.env) {
  const origin = req.headers.origin;
  const rules = (env.CORS_ORIGINS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  if (!origin) return { hasOrigin: false, allowed: false, headers: {} };

  let parsed;
  try {
    parsed = new URL(origin);
  } catch {
    return { hasOrigin: true, allowed: false, headers: { Vary: 'Origin' } };
  }

  // exact origin, or a glob such as https://portofolio-*.vercel.app
  const allowed = rules.some((rule) => globMatch(rule, parsed.origin));

  if (!allowed) return { hasOrigin: true, allowed: false, headers: { Vary: 'Origin' } };

  return {
    hasOrigin: true,
    allowed: true,
    headers: {
      'Access-Control-Allow-Origin': origin,
      // without this a CDN can cache one origin's ACAO and serve it to another
      Vary: 'Origin',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      // Retry-After is not a CORS-safelisted response header: without this the
      // browser hides it from JS on cross-origin calls
      'Access-Control-Expose-Headers': 'Retry-After',
      'Access-Control-Max-Age': '600',
    },
  };
}

function globMatch(rule, origin) {
  if (!rule.includes('*')) return rule === origin;
  const pattern = rule
    .split('*')
    .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('.*');
  return new RegExp(`^${pattern}$`).test(origin);
}

function fakeId() {
  return `c_${randomBytes(12).toString('hex')}`;
}

export function createApp({ store = storeFromEnv(), now = () => Date.now() } = {}) {
  // Wraps the whole request. Anything that escapes route() is answered with a
  // JSON 500 while the response can still be written; one bad request never
  // kills the process.
  return async function handler(req, res) {
    try {
      await route(req, res);
    } catch (err) {
      console.error('unhandled request error:', err);
      if (!res.headersSent) {
        // CORS headers are normally computed inside route(); recompute here so
        // the browser can actually read this 500 instead of reporting offline
        send(res, 500, { ok: false, error: 'server_error' }, corsFor(req).headers);
      } else if (!res.writableEnded) {
        res.end();
      }
    }
  };

  async function route(req, res) {
    const startedAt = Date.now();
    const url = new URL(req.url, 'http://localhost');
    const cors = corsFor(req);

    if (req.method === 'OPTIONS' && url.pathname === '/api/contact') {
      if (cors.hasOrigin && !cors.allowed) {
        return send(res, 403, { ok: false, error: 'origin_not_allowed' }, cors.headers);
      }
      res.writeHead(204, cors.headers);
      return res.end();
    }

    if (req.method === 'GET' && url.pathname === '/api/health') {
      return send(res, 200, { ok: true, version: process.env.APP_VERSION ?? '1.0.0' }, cors.headers);
    }

    if (url.pathname !== '/api/contact') {
      return send(res, 404, { ok: false, error: 'not_found' }, cors.headers);
    }
    if (req.method !== 'POST') {
      return send(res, 405, { ok: false, error: 'method_not_allowed' }, cors.headers);
    }

    // ---- /api/contact ----
    const ip = clientIp(req);
    const ipKey = ipHash(ip);
    const ipState = peek(ipKey, now());
    if (!ipState.allowed) {
      return respond(
        res,
        startedAt,
        429,
        { ok: false, error: 'rate_limited', retry_after: ipState.retryAfter },
        { ...cors.headers, 'Retry-After': String(ipState.retryAfter) },
      );
    }
    hit(ipKey, now());

    let body;
    try {
      body = JSON.parse(await readBody(req));
    } catch (err) {
      const tooLarge = err.code === 'TOO_LARGE';
      return respond(
        res,
        startedAt,
        tooLarge ? 413 : 400,
        { ok: false, error: tooLarge ? 'payload_too_large' : 'malformed_body' },
        cors.headers,
      );
    }
    if (body === null || typeof body !== 'object' || Array.isArray(body)) {
      return respond(res, startedAt, 400, { ok: false, error: 'malformed_body' }, cors.headers);
    }

    const v = validateContact(body);
    if (!v.ok) {
      return respond(
        res,
        startedAt,
        422,
        { ok: false, error: 'validation_failed', fields: v.fields },
        cors.headers,
      );
    }

    const { name, email, message, source } = v.data;
    const key = emailKey(email);

    // identity bucket is scoped to this IP on purpose: a global per-email
    // bucket lets anyone lock a victim out of the form for a minute, for free
    const identityKey = `${key}:${ipKey}`;
    const idState = peek(identityKey, now());
    if (!idState.allowed) {
      return respond(
        res,
        startedAt,
        429,
        { ok: false, error: 'rate_limited', retry_after: idState.retryAfter },
        { ...cors.headers, 'Retry-After': String(idState.retryAfter) },
      );
    }
    hit(identityKey, now());

    const msgHash = messageHash(message);
    const honeypot = typeof body.hp === 'string' && body.hp.length > 0;

    // identical query on both paths: the honeypot must not skip work
    const dup = await store.findRecent(key, msgHash, now());
    if (dup) {
      return respond(res, startedAt, 409, { ok: false, error: 'duplicate_message' }, cors.headers);
    }

    if (honeypot) {
      return respond(res, startedAt, 201, { ok: true, id: fakeId() }, cors.headers);
    }

    const id = fakeId();
    try {
      await store.insert({
        id,
        name,
        email,
        message,
        source,
        email_key: key,
        msg_hash: msgHash,
        dedupe_slot: Math.floor(now() / DEDUPE_WINDOW_MS),
        ip_hash: ipKey,
        user_agent: String(req.headers['user-agent'] ?? '').slice(0, 255),
        created_at: new Date(now()).toISOString(),
      });
    } catch (err) {
      if (err.code === 'CONFLICT') {
        return respond(res, startedAt, 409, { ok: false, error: 'duplicate_message' }, cors.headers);
      }
      console.error('contact insert failed:', err.message);
      return respond(res, startedAt, 500, { ok: false, error: 'server_error' }, cors.headers);
    }

    return respond(res, startedAt, 201, { ok: true, id }, cors.headers);
  }
}

export function start(port = Number(process.env.PORT ?? 3000)) {
  const server = createServer(createApp());
  server.listen(port, () => {
    console.log(`contact api listening on http://localhost:${port}`);
  });
  return server;
}
