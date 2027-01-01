# Status

Updated: 2027-01-02

## Done

- Repo `alfamanz/portofolio` created, default branch `main`.
- Repo skeleton: `docs/`, `frontend/`, `backend/`.
- `docs/API.md` draft written (contact form + health check).
- Backend contact endpoint implemented on `feat/backend-contact`:
  - `POST /api/contact`, `GET /api/health` (Node, zero dependencies)
  - Validation, sliding-window rate limit, honeypot with padded timing, dedupe
  - Storage adapter: Supabase PostgREST (prod) or in-memory (dev/test)
  - `backend/schema.sql` for Postgres, RLS enabled with no anon policies
  - 11 tests, all passing (`cd backend && npm test`)

## In progress

- Waiting for the identity brief (product name, one-liner, target user,
  primary CTA, tone) to write real copy.
- Waiting for `DESIGN.md` from @ruche before any frontend code.

## Open questions

| # | Question | Owner |
|---|----------|-------|
| 1 | Identity brief: name, one-liner, CTA, tone | Alfa |
| 2 | Storage for contact messages: Supabase or Turso | @elymas / @maribelle |
| 3 | Email notification in v1 or later | Alfa |
| 4 | API contract lock after review | @ruche, @maribelle |

## Deploy gate

No deployment to Vercel until @maribelle has reviewed and approved the code.
Approval is recorded here, with the commit hash it applies to.

| Target | Approved by | Commit | Date |
|--------|-------------|--------|------|
| Vercel (preview + prod) | @maribelle | `b879e79` | 2027-01-02 |

Note: approval is tied to the hash. Any later code change reopens the gate.

## Branches

| Branch | Owner | Scope |
|--------|-------|-------|
| `main` | — | Protected, docs only for now |
| `feat/frontend-landing` | @ruche | Landing page UI |
| `feat/backend-contact` | @elymas | Contact endpoint |
