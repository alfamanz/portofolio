# Deploy

Two Vercel projects from one repo, plus GitHub as the source of truth.

| Project | Root directory | What it is |
|---|---|---|
| `portofolio-web` | `frontend` | static landing page + project pages |
| `portofolio-api` | `backend` | `POST /api/contact`, `GET /api/health` via `api/[...path].js` |

## Gate

No deployment until @maribelle approves a specific commit hash. The approval is
recorded in `docs/STATUS.md` and reopens on any code change.

## 1. API project

```sh
cd backend
vercel link            # create/link the project
vercel env add DEDUPE_SALT production
vercel env add SUPABASE_URL production
vercel env add SUPABASE_SERVICE_ROLE_KEY production
vercel env add TRUSTED_PROXY_HOPS production   # value: 1 (Vercel is one proxy hop)
vercel env add CORS_ORIGINS production         # https://<frontend-domain>
vercel deploy --prebuilt=false
```

Notes:

- `api/contact.js` and `api/health.js` are the serverless entries; both reuse
  `createApp()`, so the contract stays identical. `vercel.json` pins the build
  to those files: without it Vercel's zero-config detection picked
  `src/app.js` as the root entrypoint and every request answered
  `FUNCTION_INVOCATION_FAILED`.
- `DEDUPE_SALT` is required on Vercel even in preview, because `NODE_ENV` is
  `production` there.

- `TRUSTED_PROXY_HOPS=1` is required. Without it every request looks like it
  comes from the proxy, so the rate limiter sees one IP.
- The store must be Supabase in production. On Vercel, `VERCEL_ENV` decides:
  preview may fall back to memory, production never does, even with
  `ALLOW_MEMORY_STORE=1` set.
- The rate limiter is in-memory per serverless instance. It is a speed bump, not
  a wall. Real abuse control belongs at the edge (Cloudflare/Vercel WAF).

## 2. Web project

```sh
cd frontend
vercel link
vercel deploy
```

Point the form at the API origin, in `frontend/index.html`:

```html
<meta name="api-base" content="https://<api-project>.vercel.app">
```

Origin only, no path: `endpoint()` appends `/api/contact` itself, so a value
ending in `/api` makes the request go to `/api/api/contact` and the form fails
with a client-bug message that hides the real cause.

Order matters. Doing `api-base` last avoids committing a URL that does not
answer yet:

1. create the Supabase project
2. run `backend/schema.sql` on it (table, unique index, RLS). Without it every
   `POST /api/contact` is a `500`, not a `201`
3. set the API env vars on Vercel
4. deploy the API
5. verify it (see below)
6. commit `api-base`, get that commit reviewed, deploy the web project

The web production origin must be in `CORS_ORIGINS`, otherwise the preflight is
`403` and the browser reports it as a network error.

Alternative: a rewrite in the web project's `vercel.json`:

```json
{ "rewrites": [{ "source": "/api/(.*)", "destination": "https://<api-project>.vercel.app/api/$1" }] }
```

One of the two is required. Without it the form posts to the web origin and
gets a `404`.

Preview deployments get a random origin per branch. If a preview is used to test
the form, add its origin to `CORS_ORIGINS` on the API project (or a glob such as
`https://portofolio-*.vercel.app`), otherwise the preflight answers `403` and the
browser reports a network error.

## 3. Verify

Production is done only when all four hold:

- `GET /api/health` → `200`
- `OPTIONS /api/contact` from the web origin → `204`, `ACAO` = that origin
- a real `POST` submitted from the deployed page in a browser (curl skips CORS)
- one row actually present in `contact_messages` on Supabase, with `ip_hash` a
  64-char hex digest (never a raw IP), and `email_key` / `msg_hash` filled

```sh
curl -i https://<api-project>.vercel.app/api/health
curl -i -X POST https://<api-project>.vercel.app/api/contact \
  -H 'Content-Type: application/json' \
  -d '{"name":"Deploy check","email":"check@example.com","message":"Halo dari deploy check."}'
```

Then submit the real form from the deployed page and confirm the row lands in
Supabase.
