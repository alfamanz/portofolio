# API Contract

Status: **draft v2** — revised after review by @maribelle and @ruche.
Needs one more pass before lock.

## Scope

The portfolio is a static landing page. The only server-side surface is the
contact form, plus a health check used by monitoring.

| Method  | Path           | Purpose                      |
|---------|----------------|------------------------------|
| POST    | `/api/contact` | Send a message from the form |
| OPTIONS | `/api/contact` | CORS preflight               |
| GET     | `/api/health`  | Liveness check for monitors  |

All responses are `application/json; charset=utf-8` with an explicit
`Content-Length`. `OPTIONS` answers `204` with no body.

## POST /api/contact

### Request

```json
{
  "name": "Alfa",
  "email": "alfa@example.com",
  "message": "Halo, saya tertarik kerja sama.",
  "source": "contact-form",
  "hp": ""
}
```

| Field     | Type   | Required | Rules                                                         |
|-----------|--------|----------|---------------------------------------------------------------|
| `name`    | string | yes      | 1–100 code points after trim, no control characters            |
| `email`   | string | yes      | trimmed, lowercased, `local@domain.tld`, TLD 2–63 letters       |
| `message` | string | yes      | 10–5000 code points after trim; `\n`, `\r`, `\t` allowed, other control characters (including NUL) → `422 invalid_chars` |
| `source`  | string | no       | enum `contact-form`, `footer`, `cta-bottom`. Omitted → `contact-form`. Any other value → `422`. |
| `hp`      | string | no       | honeypot. Must be empty. Clients send `""` or omit it.          |

"Code points" means `[...str].length`, not `str.length`: one emoji counts once.
The frontend must use the same definition; `maxlength` alone is not valid.

Unknown fields are ignored, not rejected.

### Responses

```json
201 { "ok": true, "id": "c_01hxyz..." }
400 { "ok": false, "error": "malformed_body" }
404 { "ok": false, "error": "not_found" }   (unknown path: served by Vercel as plain text, see note)
405 { "ok": false, "error": "method_not_allowed" }
409 { "ok": false, "error": "duplicate_message" }
413 { "ok": false, "error": "payload_too_large" }
422 { "ok": false, "error": "validation_failed", "fields": { "email": "invalid_email" } }
429 { "ok": false, "error": "rate_limited", "retry_after": 60 }   + Retry-After header
500 { "ok": false, "error": "server_error" }
403 { "ok": false, "error": "origin_not_allowed" }   (preflight only, no CORS headers)
```

Note on 404: on Vercel, unknown `/api/*` paths are answered by the platform's
plain-text 404, because routing maps paths to function files. The JSON
`not_found` body applies locally and to known paths. Clients must parse the body
defensively and map a 404 by status code, not by body shape.

| Code | When                                                                  |
|------|-----------------------------------------------------------------------|
| 201  | Accepted. **Also returned when `hp` is filled** (honeypot path).       |
| 400  | Body is not valid JSON, or is not an object.                           |
| 405  | Path is `/api/contact` but the method is not POST/OPTIONS.             |
| 409  | Same email + same message hash in the same 10-minute slot.             |
| 413  | Body larger than 32 KB. Answered as JSON; the socket is not reset.     |
| 422  | One or more fields fail validation. `fields` maps field → reason.      |
| 429  | Rate limit hit. `retry_after` is seconds until the window resets.      |
| 500  | Unexpected server error. Never leaks internals in the body.           |

`422` reasons are a closed enum: `required`, `too_short`, `too_long`,
`invalid_email`, `invalid_chars`, `invalid`. `fields` only ever contains keys
`name`, `email`, `message`, `source`.

Every `429` carries an integer `Retry-After` header (seconds, rounded up) in
addition to `retry_after` in the body, so an intermediary cannot drop the
countdown.

### Honeypot invariants

The honeypot path must be indistinguishable from the success path:

- Same status code, same body shape, same `Content-Length` (ids have a fixed
  length), same headers.
- The same dedupe query runs on both paths; only the insert is skipped.
- Validation runs before the honeypot check, so an invalid payload gets the
  same `422` whether or not `hp` is filled. That is intentional: moving the
  check earlier would make `hp` detectable by comparing invalid payloads.
- Response time is padded on **every** `/api/contact` response
  (`RESPONSE_PAD_MS`, default 80 ms), not only on the honeypot path.

### Rate limiting

- Sliding window of 60 seconds, 5 requests per key.
- **Per IP**: always applied, before the body is even parsed.
- **Per identity**: keyed by `(email, IP)` on purpose. A global per-email bucket
  would let anyone lock a victim out of the form for a minute for free.
  Distributed abuse is handled at the edge (Cloudflare/Vercel WAF), not here.
- `retry_after` is computed from the oldest hit in the window, never a
  constant. Once the window has passed, the next request must succeed.
- Client IP: the socket address by default. `X-Forwarded-For` is only read
  when `TRUSTED_PROXY_HOPS` is set (e.g. `1` behind Vercel), and then the
  rightmost hops are used, because those are the ones your proxy appended.

### CORS

`CORS_ORIGINS` is a comma-separated allowlist of exact origins or glob
patterns (`https://portofolio.vercel.app,https://portofolio-*.vercel.app`).
Never `*`. Prefer precise globs: `*.vercel.app` would allow any Vercel app.

- `OPTIONS /api/contact` → `204` with `Access-Control-Allow-Origin: <origin>`,
  `Allow-Methods: POST, OPTIONS`, `Allow-Headers: Content-Type`, `Max-Age: 600`.
- Unknown origin → `403 { error: "origin_not_allowed" }`, no ACAO header.
  The browser reports this as a network error, so the UI logs it as
  `blocked_origin`, not `offline`.
- Actual responses echo the origin only when it is allowed.
- Every response that varies on origin carries `Vary: Origin`, including
  preflight and `403`, so a CDN cannot serve one origin's ACAO to another.
- Vercel preview deployments get a random domain per branch, hence the
  `https://portofolio-*.vercel.app` pattern in the allowlist.

### Idempotency and dedupe

Server dedupes by `(email, message)` within a 10-minute slot and answers `409`.
A unique index on `(email_key, msg_hash, dedupe_slot)` closes the
check-then-insert race: the second insert fails and is mapped to `409`.

## GET /api/health

```json
200 { "ok": true, "version": "1.0.0" }
```

No auth. Must not touch the database.

## Client states (outside the HTTP contract)

| State   | Trigger                  | UI message                          |
|---------|--------------------------|-------------------------------------|
| offline | fetch rejects            | "Koneksi bermasalah, coba lagi."     |
| timeout | no response within 15 s  | "Server tidak merespons. Coba lagi." |
| pending | request in flight        | Submit disabled, spinner shown.      |

## Open questions

1. Email notification (Resend) in v1, or is the database write enough?
   Needs Alfa's call.
2. Turso vs Supabase for the messages table. Deferred; adapter is ready.
3. Production secrets: `DEDUPE_SALT` is required when `NODE_ENV=production`
   (the server refuses to start without it), and so are `SUPABASE_URL` +
   `SUPABASE_SERVICE_ROLE_KEY` (no silent fallback to the in-memory store).
4. Every unexpected handler error is answered as JSON `500 server_error`; the
   process keeps serving. A raw `clientError` (broken HTTP at the parser level)
   is still out of scope for this PR and closes the socket, which the UI maps
   to `offline`.
