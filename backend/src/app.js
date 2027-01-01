import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { validateContact } from './lib/validate.js';
import { emailKey, messageHash, ipHash } from './lib/hash.js';
import { rateLimit } from './lib/rateLimit.js';
import { storeFromEnv } from './lib/store.js';

const MAX_BODY = 16 * 1024;
// floor for every response so the honeypot path cannot be told apart by time
const PAD_MS = Number(process.env.RESPONSE_PAD_MS ?? 80);

function send(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload),
    'Cache-Control': 'no-store',
  });
  res.end(payload);
}

function pad(startedAt) {
  const left = PAD_MS - (Date.now() - startedAt);
  return left > 0 ? new Promise((r) => setTimeout(r, left)) : Promise.resolve();
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY) {
        reject(Object.assign(new Error('body too large'), { code: 'TOO_LARGE' }));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function clientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) return fwd.split(',')[0].trim();
  return req.socket.remoteAddress ?? 'unknown';
}

function fakeId() {
  return `c_${randomBytes(12).toString('hex')}`;
}

export function createApp({ store = storeFromEnv(), now = () => Date.now() } = {}) {
  return async function handler(req, res) {
    const startedAt = now();
    const url = new URL(req.url, 'http://localhost');

    if (req.method === 'GET' && url.pathname === '/api/health') {
      return send(res, 200, { ok: true, version: process.env.APP_VERSION ?? '1.0.0' });
    }

    if (req.method !== 'POST' || url.pathname !== '/api/contact') {
      return send(res, 404, { ok: false, error: 'not_found' });
    }

    let body;
    try {
      const raw = await readBody(req);
      body = JSON.parse(raw);
    } catch (err) {
      const status = err.code === 'TOO_LARGE' ? 413 : 400;
      return send(res, status, { ok: false, error: 'malformed_body' });
    }
    if (body === null || typeof body !== 'object' || Array.isArray(body)) {
      return send(res, 400, { ok: false, error: 'malformed_body' });
    }

    const ip = clientIp(req);
    const ipKey = ipHash(ip);
    const emailGuess = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const emailGuessKey = emailGuess ? emailKey(emailGuess) : null;

    for (const key of [ipKey, emailGuessKey]) {
      if (!key) continue;
      const rl = rateLimit(key, now());
      if (!rl.allowed) {
        return send(res, 429, { ok: false, error: 'rate_limited', retry_after: rl.retryAfter });
      }
    }

    const v = validateContact(body);
    if (!v.ok) {
      return send(res, 422, { ok: false, error: 'validation_failed', fields: v.fields });
    }

    const { name, email, message, source } = v.data;
    const key = emailKey(email);
    const msgHash = messageHash(message);
    const honeypot = typeof body.hp === 'string' && body.hp.length > 0;

    // identical query on both paths: the honeypot must not skip work
    const dup = await store.findRecent(key, msgHash, now());
    if (dup) {
      return send(res, 409, { ok: false, error: 'duplicate_message' });
    }

    if (honeypot) {
      await pad(startedAt);
      return send(res, 201, { ok: true, id: fakeId() });
    }

    const id = `c_${randomBytes(12).toString('hex')}`;
    try {
      await store.insert({
        id,
        name,
        email,
        message,
        source,
        email_key: key,
        msg_hash: msgHash,
        ip_hash: ipKey,
        user_agent: String(req.headers['user-agent'] ?? '').slice(0, 255),
        created_at: new Date(now()).toISOString(),
      });
    } catch {
      return send(res, 500, { ok: false, error: 'server_error' });
    }

    return send(res, 201, { ok: true, id });
  };
}

export function start(port = Number(process.env.PORT ?? 3000)) {
  const server = createServer(createApp());
  server.listen(port, () => {
    console.log(`contact api listening on http://localhost:${port}`);
  });
  return server;
}
