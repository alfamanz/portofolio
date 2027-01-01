# Frontend

Static HTML/CSS/JS. No build step, no dependencies.

## Run locally

```sh
cd frontend
python -m http.server 8765
```

Open `http://127.0.0.1:8765/`.

## API endpoint

The contact form posts to `/api/contact` by default (same origin). When the
backend runs on another origin (for example a separate Vercel project), set the
backend origin in `index.html`:

```html
<meta name="api-base" content="https://your-backend.example.com">
```

Alternatively, add a Vercel rewrite so `/api/*` on the frontend domain proxies
to the backend. One of the two is required in production; without it the form
gets a 404 and shows the generic client-bug message.

## Structure

```
frontend/
  index.html            landing page
  project/*.html        one static detail page per project
  styles/tokens.css     design tokens (dark + light), from docs/DESIGN.md
  styles/main.css       layout and components
  js/main.js            theme cycle, mobile nav, scroll reveal
  js/contact.js         contact form validation and request states
  assets/favicon.svg
```

`docs/UI-STATES.md` tracks which form states are handled.
