# API Contract

Status: **draft** — needs review by @ruche (UI) and @maribelle (technical) before lock.

## Scope

The portfolio is a static landing page. The only server-side surface is the
contact form, plus a health check used by monitoring.

| Method | Path          | Purpose                     |
|--------|---------------|-----------------------------|
| POST   | `/api/contact`| Send a message from the form|
| GET    | `/api/health` | Liveness check for monitors |

All responses are `application/json; charset=utf-8`.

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

| Field     | Type   | Required | Rules                                                        |
|-----------|--------|----------|--------------------------------------------------------------|
| `name`    | string | yes      | 1–100 chars after trim                                        |
| `email`   | string | yes      | trimmed, lowercased, must match a single-address email regex  |
| `message` | string | yes      | 10–5000 chars after trim                                     |
| `source`  | string | no       | enum: `contact-form`, `footer`, `cta-bottom`. Default `contact-form` |
| `hp`      | string | no       | honeypot. Must be empty. Clients send `""` or omit it.        |

Unknown fields are ignored, not rejected.

### Responses

```json
201 { "ok": true, "id": "c_01HXYZ" }
400 { "ok": false, "error": "malformed_body" }
409 { "ok": false, "error": "duplicate_message" }
422 { "ok": false, "error": "validation_failed", "fields": { "email": "invalid_email" } }
429 { "ok": false, "error": "rate_limited", "retry_after": 60 }
500 { "ok": false, "error": "server_error" }
```

| Code | When                                                                 |
|------|----------------------------------------------------------------------|
| 201  | Accepted. **Also returned when `hp` is filled** (honeypot path).     |
| 400  | Body is not valid JSON, or is not an object.                          |
| 409  | Same email + same message hash received within the last 10 minutes.   |
| 422  | One or more fields fail validation. `fields` maps field → reason.     |
| 429  | Rate limit hit. `retry_after` is seconds until the window resets.      |
| 500  | Unexpected server error. Never leaks internals in the body.          |

Validation reasons: `required`, `too_short`, `too_long`, `invalid_email`.

### Honeypot invariants

The honeypot path must be indistinguishable from the success path:

- Same status code, same body shape, same `Content-Length`.
- Same headers (`Content-Type`, no extra ones).
- Response time padded to match the success path; no early return before
  parsing and normalization.
- Nothing is written to the database.

### Rate limiting

- Window: 60 seconds, sliding, tracked per IP and per email.
- Limit: 5 requests per window per key.
- `retry_after` is computed from the oldest timestamp in the window, not a
  constant. Once the window has passed, the next request must succeed.
- Limits are enforced server-side; the client may only display a countdown.

### Idempotency

For now the server dedupes by `(email, sha256(message))` within a 10-minute
window and answers `409`. No client-supplied idempotency key is required.
This changes only if the payload grows fields that matter for dedupe.

## GET /api/health

```json
200 { "ok": true, "version": "1.0.0" }
```

No auth. Must not touch the database.

## Client states (outside the HTTP contract)

These are not server responses but both sides must agree on them:

| State   | Trigger                        | UI message                          |
|---------|--------------------------------|-------------------------------------|
| offline | fetch rejects / no network    | "Koneksi bermasalah, coba lagi."     |
| timeout | no response within 15s        | "Server tidak merespons. Coba lagi." |
| pending | request in flight             | Submit disabled, spinner shown.     |

## Open questions

1. Should `409` return the original `id`? Decision: **no** for now, to avoid
   confirming that a given address exists.
2. Is email notification (Resend) in scope for the first release, or is the
   database write enough? Needs Alfa's call.
3. Storage: Supabase vs Turso for the messages table. Decision deferred until
   the backend PR.
