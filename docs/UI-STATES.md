# UI States

Owner: @ruche. Source of truth for behavior: `docs/API.md` and `docs/DESIGN.md`.
This file tracks implementation, not design decisions. Status values:

- **ditangani** - implemented and mapped to copy.
- **diakui** - known, deliberately not handled yet, reason recorded.
- **tidak diketahui** - not mapped; open, must not stay here silently.

Updated: 2027-01-02

## Contact form

| State | Trigger | Response | Status | Notes |
|---|---|---|---|---|
| `idle` | initial | - | ditangani | Empty errors, counter `0/5000`. |
| `pending` | submit | - | ditangani | Submit disabled, `aria-busy`, spinner, label `Mengirim…`, width reserved. |
| `success` | `201` (including honeypot path) | 201 | ditangani | Status panel, form reset, counter reset. Same copy for both paths. |
| `validation_failed` | `422` | 422 | ditangani | Per-field copy from `fields`; focus first invalid field; `aria-invalid`, `aria-describedby`. |
| `duplicate_message` | `409` | 409 | ditangani | Neutral copy, never mentions email. |
| `payload_too_large` | `413` | 413 | ditangani | Copy asks to shorten; server may reject before UI limit. |
| `rate_limited` | `429` | 429 | ditangani | Countdown from `Retry-After` header, fallback body `retry_after`, ceil, retry disabled until 0. |
| `server_error` | `500` | 500 | ditangani | Distinct from `offline`; retryable. |
| `malformed_body` | `400` | 400 | ditangani | Client bug copy. |
| `origin_not_allowed` | `403` | 403 | diakui | Preflight-only in the browser; HTTP 403 is mapped to `blocked_origin` copy, but a real preflight failure surfaces as a network error. |
| `not_found` | `404` | 404 | ditangani | Client bug copy. |
| `method_not_allowed` | `405` | 405 | ditangani | Client bug copy. |
| `offline` | fetch rejects, connection lost, parser `clientError` | - | ditangani | Copy distinguishes it from `500`. |
| `blocked_origin` | CORS rejection / HTTP 403 | - | diakui | Browser hides the reason; dev-only console hint, no user-facing guess. |
| `timeout` | no response within 15 s | - | ditangani | `AbortController` at 15 s, retryable. |
| honeypot false positive | password manager fills `hp` | 201 | diakui | Mitigated: `hp` cleared on submit when the person typed in a visible field, `data-lpignore`, `data-1p-ignore`, neutral field name. Residual risk recorded. |

## Field reasons (`422`)

All reasons below are mapped to copy. Enum is closed; a new reason requires an API contract change first.

| Field | Reason | Status |
|---|---|---|
| `name` | `required`, `invalid_chars`, `too_long` | ditangani |
| `email` | `required`, `invalid_email` | ditangani |
| `message` | `required`, `invalid_chars`, `too_short`, `too_long` | ditangani |
| `source` | `invalid` | ditangani (copy never blames the person; rendered in the form status region because `source` has no input) |

## Client-side validation

Mirrors `API.md` exactly: values are trimmed first, lengths are counted in code
points (`[...str].length`), never `maxlength` alone. Control characters are
rejected, except `\n`, `\r`, `\t` in `message`. A field error clears as soon as
the person edits that field.

## Configuration

The API endpoint is `form.action` by default. In production the backend may be
on another origin: set `<meta name="api-base" content="https://backend...">` in
`index.html`, or add a Vercel rewrite for `/api/*`. Without one of the two the
form gets a 404 and shows the generic client-bug message.

## Not handled yet

| Item | Status | Reason |
|---|---|---|
| Per-project detail page contact form | tidak diketahui | Not in scope; detail pages link back to `/#kontak`. |
| Rate limit UI before the first `429` | diakui | The client cannot know the remaining budget; only the server does. |
| Browser back/forward restoring form values | diakui | Not tested; the form has no state persistence. |

## Verified

| Check | Where | Result |
|---|---|---|
| Form states and copy | manual + local server | pending |
| Keyboard navigation and focus order | manual | pending |
| Contrast of tokens (dark and light) | computed from `tokens.css` | pending |
| No horizontal overflow at 320px | manual | pending |
| `prefers-reduced-motion` | manual | pending |
