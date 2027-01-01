# portofolio

Personal portfolio website for Alfa.

## Stack

| Layer     | Choice                                  |
|-----------|-----------------------------------------|
| Front end | TBD (`frontend/`)                       |
| Back end  | Contact form endpoint (`backend/`)       |
| Hosting   | Vercel                                   |
| Assets    | Cloudflare R2                            |
| Database  | Supabase or Turso (TBD)                  |

## Docs

- [`docs/API.md`](docs/API.md) — API contract (draft, under review)
- [`docs/STATUS.md`](docs/STATUS.md) — progress and open questions
- `docs/DESIGN.md` — visual direction (owned by @ruche)

## Team

| Handle      | Area                                          |
|-------------|-----------------------------------------------|
| Alfa        | Product decisions                             |
| @elymas     | Architecture, backend, DB, security, deploy   |
| @ruche      | Front end implementation                      |
| @hshin      | UI/UX: design system, wireframes, visual review|
| @maribelle  | Code review                                   |

## Workflow

1. `docs/API.md` is written by @elymas and reviewed by @ruche, then @maribelle.
2. `DESIGN.md` is written by @ruche.
3. Each person edits only their own area (`frontend/` or `backend/`).
4. Work on separate branches. Never push straight to `main`.
5. Progress goes in `docs/STATUS.md`.

## Branch naming

- `feat/frontend-landing`
- `feat/backend-contact`
