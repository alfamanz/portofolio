# Design System

Status: **v1** — owned by @hshin, implemented by @ruche.
Source of truth for tokens, layout, components, copy and motion.
If code and this document disagree, this document wins until it is amended.

---

## 1. Direction

A personal portfolio for Alfa: dark, futuristic, elegant, minimal, quietly
playful. Glass surfaces, strong display typography, generous space, motion that
is deliberate rather than decorative.

- Positioning: **AI Software Developer · Go Developer · Full-Stack Developer**
- Hero line: *Membangun sistem perangkat lunak cerdas: agen AI otonom, backend,
  dan aplikasi web modern.*
- Primary CTA: **Lihat Project**. Secondary CTA: **Hubungi Saya**.
- Flagship: **SalzWrite** gets its own full-width block, not a grid card.

Section order:

1. Hero (name, positioning line, one sentence, two CTAs)
2. SalzWrite flagship
3. Other projects
4. Skills
5. About / Experience / Achievements
6. Contact (form)
7. Footer

No skill progress bars anywhere. Skills are text chips in labelled groups.

---

## 2. Tokens

All names are semantic. Components must never use a raw hex value; they use a
token. The raw values live only in this table and in `tokens.css`.

### 2.1 Color

| Token | Value | Use |
|---|---|---|
| `--color-canvas` | `#080B12` | Page background |
| `--color-surface` | `#0F1520` | Cards, inputs, solid fallback for glass |
| `--color-surface-raised` | `#151D2B` | Hover surface, disabled button |
| `--color-glass` | `rgba(255,255,255,0.04)` | Glass panel fill |
| `--color-glass-strong` | `rgba(255,255,255,0.07)` | Glass on hover |
| `--color-border` | `rgba(255,255,255,0.08)` | Default border |
| `--color-border-strong` | `rgba(255,255,255,0.14)` | Hover / focus border |
| `--color-text` | `#E6EDF5` | Primary text |
| `--color-text-secondary` | `#B4C0CE` | Body copy |
| `--color-text-muted` | `#8B98A9` | Meta, placeholder, caption |
| `--color-accent` | `#5EEAD4` | CTA, links, focus ring, one detail line |
| `--color-accent-strong` | `#2DD4BF` | Accent hover / active |
| `--color-accent-contrast` | `#04211D` | Text on accent |
| `--color-accent-glow` | `rgba(94,234,212,0.35)` | Glow only, never text |
| `--color-accent-alt` | `#A78BFA` | Hero glow only, never text |
| `--color-danger` | `#FF6B6B` | Error text, error border |
| `--color-danger-soft` | `rgba(255,107,107,0.12)` | Error field background |
| `--color-success` | `#4ADE80` | Success state |
| `--color-warning` | `#FBBF24` | Character counter near limit |
| `--color-info` | `#60A5FA` | Informational |

Rules:
- Accent is rare. At most one accent element per viewport region.
- `--color-accent-alt` is a glow, never a text color.
- Every text/background pair must reach **4.5:1**; large display text 3:1.
- `:root` sets `color-scheme` to match the active theme (`dark` or `light`) so
  native controls, scrollbars and form widgets follow it.

#### Light theme

Same semantic names, different values. No component changes.

| Token | Dark | Light |
|---|---|---|
| `--color-canvas` | `#080B12` | `#F6F8FB` |
| `--color-surface` | `#0F1520` | `#FFFFFF` |
| `--color-surface-raised` | `#151D2B` | `#EDF1F7` |
| `--color-glass` | `rgba(255,255,255,0.04)` | `rgba(15,21,32,0.04)` |
| `--color-glass-strong` | `rgba(255,255,255,0.07)` | `rgba(15,21,32,0.07)` |
| `--color-border` | `rgba(255,255,255,0.08)` | `rgba(8,11,18,0.16)` |
| `--color-border-strong` | `rgba(255,255,255,0.14)` | `rgba(8,11,18,0.24)` |
| `--color-text` | `#E6EDF5` | `#0B1220` |
| `--color-text-secondary` | `#B4C0CE` | `#33415C` |
| `--color-text-muted` | `#8B98A9` | `#5A6B85` |
| `--color-accent` | `#5EEAD4` | `#0F766E` |
| `--color-accent-strong` | `#2DD4BF` | `#115E59` |
| `--color-accent-contrast` | `#04211D` | `#FFFFFF` |
| `--color-accent-glow` | `rgba(94,234,212,0.35)` | `rgba(15,118,110,0.25)` |
| `--color-accent-alt` | `#A78BFA` | `#7C3AED` |
| `--color-danger` | `#FF6B6B` | `#B91C1C` |
| `--color-danger-soft` | `rgba(255,107,107,0.12)` | `rgba(185,28,28,0.08)` |
| `--color-success` | `#4ADE80` | `#15803D` |
| `--color-warning` | `#FBBF24` | `#B45309` |
| `--color-info` | `#60A5FA` | `#1D4ED8` |

Light-theme rules: the accent is darker because `#5EEAD4` on white fails
contrast; glow values drop in opacity because glow reads as dirt on a light
background. Shadows in light theme use
`0 12px 24px -16px rgba(8,11,18,0.18)` instead of the dark shadow.

### 2.2 Typography

| Token | Value |
|---|---|
| `--font-display` | `'Space Grotesk', 'Sora', system-ui, sans-serif` |
| `--font-body` | `'Inter', system-ui, -apple-system, sans-serif` |
| `--font-mono` | `'JetBrains Mono', ui-monospace, monospace` |
| `--text-xs` | `0.75rem` (12) |
| `--text-sm` | `0.875rem` (14) |
| `--text-base` | `1rem` (16) |
| `--text-lg` | `1.25rem` (20) |
| `--text-xl` | `1.5625rem` (25) |
| `--text-2xl` | `1.9375rem` (31) |
| `--text-3xl` | `2.4375rem` (39) |
| `--text-4xl` | `3.0625rem` (49) |
| `--text-5xl` | `3.8125rem` (61) |
| `--leading-tight` | `1.05` |
| `--leading-heading` | `1.2` |
| `--leading-body` | `1.6` |
| `--tracking-display` | `-0.02em` |
| `--weight-regular` | `400` |
| `--weight-medium` | `500` |
| `--weight-semibold` | `600` |
| `--weight-bold` | `700` |

Usage: hero name `--text-5xl` (mobile `--text-4xl`), section title `--text-3xl`,
card title `--text-xl`, body `--text-base`, meta `--text-sm`, eyebrow label
`--text-xs` uppercase with `letter-spacing: 0.12em`.

### 2.3 Spacing

4px scale: `--space-1 4`, `--space-2 8`, `--space-3 12`, `--space-4 16`,
`--space-5 20`, `--space-6 24`, `--space-8 32`, `--space-10 40`,
`--space-12 48`, `--space-16 64`, `--space-20 80`, `--space-24 96`,
`--space-32 128`.

No arbitrary spacing values. If a gap is not on the scale, it is wrong.

### 2.4 Radius, border, shadow

| Token | Value |
|---|---|
| `--radius-sm` | `8px` |
| `--radius-md` | `12px` |
| `--radius-lg` | `20px` |
| `--radius-full` | `999px` |
| `--border-width` | `1px` |
| `--shadow-card` | `0 20px 40px -20px rgba(0,0,0,0.6)` |
| `--shadow-glass` | `inset 0 1px 0 rgba(255,255,255,0.04), 0 20px 40px -20px rgba(0,0,0,0.6)` |
| `--shadow-glow` | `0 0 60px -12px rgba(94,234,212,0.35)` |
| `--blur-glass` | `12px` |

### 2.5 Layout

| Token | Value |
|---|---|
| `--container` | `1200px` |
| `--container-narrow` | `720px` |
| `--container-form` | `560px` |
| `--gutter` | `24px` (mobile) / `32px` (md) / `48px` (lg) |
| `--section-y` | `64px` (mobile) / `96px` (md) / `128px` (lg) |

Breakpoints: `sm 640`, `md 768`, `lg 1024`, `xl 1280`, `2xl 1536`.
Mobile-first: styles are written for the smallest screen and added upward.

Anchor targets (`#project`, `#keahlian`, `#tentang`, `#kontak`) set
`scroll-margin-top: 88px` (72px sticky nav plus 16px of breathing room).

### 2.6 Z-index

`--z-base 0`, `--z-sticky 100`, `--z-dropdown 200`, `--z-overlay 300`,
`--z-modal 400`, `--z-toast 500`.

### 2.7 Motion

| Token | Value |
|---|---|
| `--duration-fast` | `120ms` |
| `--duration-base` | `200ms` |
| `--duration-slow` | `320ms` |
| `--ease-out` | `cubic-bezier(.2,.7,.3,1)` |
| `--ease-in-out` | `cubic-bezier(.65,0,.35,1)` |

See section 7 for what each duration is used for.

---

## 3. Page layout

### Hero
- Full viewport height minus the nav height on mobile, min 640px on desktop.
- Left aligned on desktop (max 720px), centered on mobile.
- Rhythm is grouped and expressed with `gap`, never `margin`, inside the
  centered flex column: three wrappers (eyebrow + name, lead, actions) with
  12px, 24px and 32px gaps between them. A margin inside a centered flex
  column shifts the ink without shifting the box, so the hero reads
  bottom-heavy even when the box is centered.
- On short desktop viewports (`min-width: 768px` and `max-height: 760px`) the
  hero drops its `min-height` and keeps 64px vertical padding, so the first
  screen is not a half-empty column.
- Eyebrow: `AI SOFTWARE DEVELOPER · GO · FULL-STACK`.
- Name at display size, then one sentence, then the two CTAs in a row
  (stacked full-width on mobile).
- Background: one soft radial glow using `--color-accent-alt` at 8% opacity,
  plus a faint grid or noise texture at 3% opacity. Nothing animated by default.

### SalzWrite flagship
- Full-width glass panel, not a card in a grid.
- Desktop: text column 60%, visual column 40%. Mobile: stacked, visual below.
- Content: eyebrow `FLAGSHIP`, title, one-line role, stack chips
  (Go, MCP, multi-agent, plugin, sandbox), four architecture highlights, and a
  GitHub link.
- GitHub link: `https://github.com/alfamanz/salz-agent`,
  `target="_blank" rel="noopener noreferrer"` with an accessible label that says
  it opens a new tab.

### Projects
- Cards: title, one sentence, tech chips, GitHub link when a repo exists.
- No repo link is rendered when there is none. No dead `#` links.

### Project detail pages

One static page per project: `/project/<slug>.html` (for example
`/project/salzwrite.html`). No JS router, so the back button, deep links and
SEO work for free. Vercel `cleanUrls` can drop the `.html` later without
changing the files.

Layout, top to bottom:

1. **Top bar** (sticky, same height as the landing nav): back link
   `← Semua project` to `/#project`, then the project name.
2. **Breadcrumb** above the title: `Project / SalzWrite`,
   `aria-label="Breadcrumb"`, last item `aria-current="page"` and not a link.
3. **Header**: title (`h1`), the exact one-sentence summary used on the card,
   stack chips, and a GitHub button when a repo exists.
4. **Meta row**: role, year, status. Only fields Alfa actually provides.
5. **Body sections**, each an `h2`, capped at `--container-narrow` (720px):
   *Overview*, *Architecture*, *Technical highlights*, *Challenges and
   decisions*, *What I would do next*.
6. **Footer CTA**: `Ada pertanyaan tentang project ini?` plus a link to
   `/#kontak`.

Content rules:

- The card summary and the detail subtitle are the same string, never two
  variants.
- A section with no honest content is omitted, not filled with placeholders.
- Architecture is text first: components and their responsibilities, with a
  diagram only when Alfa supplies one.
- No invented metrics, users, or outcomes.

### Skills
- Three groups: *Languages*, *AI & Agent Engineering*, *Backend & Infrastructure*.
- Each group is a glass card with a heading and a list of text chips.
- No percentages, no bars, no "proficiency" levels.

### About
- Short paragraph, then facts (location, focus areas, currently building).
- No invented employment, clients, or awards.

### Contact
- Form, max `--container-form`, centered.
- One column, labels above fields, 20px gap between fields.

### Footer
- Name, year, GitHub link.
- `source` values: the hero CTA is an anchor to the form and submits nothing;
  the main contact section sends `contact-form`, the footer form sends
  `footer`, and the bottom CTA sends `cta-bottom`.

---

## 4. Components

### 4.1 Input / Textarea

| Property | Value |
|---|---|
| Height (input) | 48px |
| Padding | `--space-3 --space-4` |
| Min height (textarea) | 140px, `resize: vertical` only |
| Background | `--color-surface` |
| Border | `1px solid var(--color-border)` |
| Radius | `--radius-md` |
| Text | `--text-base`, `--color-text` |
| Placeholder | `--color-text-muted` |
| Transition | `border-color, box-shadow` `--duration-fast` `--ease-out` |

States:
- **hover**: border `--color-border-strong`
- **focus**: border `--color-accent`, ring `0 0 0 2px var(--color-accent)` at
  2px offset (`outline: 2px solid; outline-offset: 2px` is acceptable).
  Inputs and textarea use `:focus` (the typing state always matters);
  buttons, links and other pointer targets use `:focus-visible`, so a mouse
  click does not paint a ring.
- **error**: border `--color-danger`, background `--color-danger-soft`,
  `aria-invalid="true"`, `aria-describedby` pointing to the error id
- **disabled**: background `--color-surface-raised`, text `--color-text-muted`,
  opacity 0.6, `cursor: not-allowed`
- **readonly**: same as default, no border change

Textarea extra: character counter bottom-right, `--text-xs`,
`--color-text-muted`; turns `--color-warning` at 4500 and `--color-danger`
only above 5000 (5000 itself is still valid). Counted in code points (`[...str].length`),
matching the API contract, never `maxlength` alone.

### 4.2 Label and helper

- Label: `--text-sm`, `--weight-medium`, `--color-text`, margin-bottom 6px.
- Helper: `--text-xs`, `--color-text-muted`, margin-top 6px.
- Error: `--text-sm`, `--color-danger`, margin-top 6px, preceded by a 16px icon.
  One error per field, exactly the reason the server returned.

### 4.3 Button

| Variant | Default | Hover | Active | Disabled |
|---|---|---|---|---|
| Primary | bg `--color-accent`, text `--color-accent-contrast` | bg `--color-accent-strong`, `translateY(-1px)` | `translateY(0)` | bg `--color-surface-raised`, text `--color-text-muted` |
| Secondary (glass) | bg `--color-glass`, border `--color-border`, text `--color-text` | border `--color-border-strong`, bg `--color-glass-strong` | scale 0.99 | same as primary |

- Height 48px, padding `0 --space-5`, radius `--radius-md`,
  `--weight-semibold`, `--text-sm`.
- Loading: 16px spinner replaces the leading icon, label becomes
  `Mengirim…`, `aria-busy="true"`, button stays the same width (reserve it).
- Full width on mobile, auto width from `md` up.

### 4.4 Inline error region

```html
<p id="email-error" class="field-error" aria-live="polite">Format email belum benar…</p>
```

- Field-level errors use `aria-live="polite"`, not `role="alert"`: several
  invalid fields at once must not fire several assertive interruptions.
- On submit, focus moves to the first invalid field, so its label and error
  are read together through `aria-describedby`.
- `source` has no visible input, so its error is rendered in the form-level
  status region with the §5.1 copy, never dropped. A `422` that only contains
  `source` must still produce visible feedback.
- The form-level status region is `aria-live="polite"` as well.
- The form-level region is a single container near the submit button, so
  screen readers announce one message, not five.

### 4.5 Form status

- Success: glass panel, `--color-success` icon, "Pesan terkirim…" and the
  form resets.
- Error: same panel, `--color-danger` icon, message from the copy table, and a
  "Coba lagi" button when the failure is retryable.
- `429`: the retry button shows a live countdown, disabled until it reaches 0.

### 4.6 Honeypot

```html
<input name="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
```

Wrapped in a container that is visually hidden but not `display: none`
(some bots skip hidden fields; some users' password managers fill them).

Because a filled honeypot is answered with a fake success, a false positive
would silently discard a real message. The client defends against it:

- Clear `hp` right before submit when the user actually typed in a visible
  field.
- Add `data-lpignore="true"` and `data-1p-ignore` to the field.
- Keep `autocomplete="off"` and a name that does not look like an email,
  password, or address field.

The server behavior does not change: a filled honeypot is still treated as a
bot. The whole mitigation lives in the client.

### 4.7 Monogram

- Inline SVG, a single `A`, 40px, in the top bar and on detail pages, inside
  a glass circle with a 1px accent border.
- It appears once per viewport. It is not repeated in the hero: the `h1`
  already carries the name, and a second `A` above the eyebrow is noise.
- Drawn as geometry, not live text, so it stays sharp at any DPI and does not
  depend on the display font loading.
- Decorative: `aria-hidden="true"`, no `alt`. The `h1` already says "Alfa".
- Clear space of 8px around it, never overlapping text.
- The favicon is the same `A` on the canvas color.

### 4.8 Theme toggle

- Icon-only button, 44×44 hit area, in the top bar. The icon shows the
  **current** state (sun = light, moon = dark, monitor = system), and the
  `aria-label` states both: `Tema terang. Ganti ke tema gelap.`
  (`Tema gelap. Ikuti tema sistem.`, `Tema sistem. Ganti ke tema terang.`).
  Icon and label never disagree about which state is active.
- Three states, cycling in that order: `system` → `light` → `dark` → `system`.
  Default is `system`.
- The preference is stored in `localStorage` under `portfolio-theme` with
  values `system | light | dark`.
- A small inline script in `<head>`, before first paint, reads the stored
  value and sets `document.documentElement.dataset.theme` (`light` or `dark`,
  resolving `system` through `prefers-color-scheme`) plus the matching
  `color-scheme`. Without it the page flashes the wrong theme.
- `prefers-color-scheme` changes only matter while the state is `system`.
- The icon is not the only signal: the `aria-label` carries the meaning.

---

## 5. Copy

### 5.1 Field-level (one reason per field)

| Field | Reason | Copy |
|---|---|---|
| `name` | `required` | Nama belum diisi. |
| `name` | `invalid_chars` | Nama berisi karakter yang tidak bisa diproses. Hapus atau tulis ulang bagian itu. |
| `name` | `too_long` | Nama terlalu panjang, maksimal 100 karakter. |
| `email` | `required` | Email belum diisi. |
| `email` | `invalid_email` | Format email belum benar. Contoh: nama@domain.com |
| `message` | `required` | Pesan belum diisi. |
| `message` | `invalid_chars` | Pesan berisi karakter yang tidak bisa diproses. Kalau baru paste, bersihkan dulu teksnya lalu coba lagi. |
| `message` | `too_short` | Pesan terlalu pendek, minimal 10 karakter. |
| `message` | `too_long` | Pesan terlalu panjang, maksimal 5000 karakter. |
| `source` | `invalid` | Ada yang tidak beres di halaman ini. Muat ulang lalu coba lagi. |

`source` is not a visible field. Its error is never phrased as user input.

### 5.2 Status-level

| Status | Copy | Notes |
|---|---|---|
| `201` | Pesan terkirim. Terima kasih, aku akan membalas secepatnya. | Same copy for the honeypot path |
| `400` / `404` / `405` | Ada yang tidak beres di halaman ini. Muat ulang dan coba lagi. | Client bug |
| `409` | Pesanmu sudah pernah terkirim. | Neutral, never mentions email |
| `413` | Pesannya terlalu panjang untuk dikirim. Ringkas sedikit, maksimal 5000 karakter. | Server may reject before the UI limit |
| `429` | Terlalu banyak percobaan. Coba lagi dalam {n} detik. | `n` from `Retry-After` header, rounded up, live countdown |
| `500` | Server gagal memproses pesanmu. Coba lagi beberapa saat lagi. | Never `offline` |
| `403` | Permintaan ini ditolak server. Kalau ini halaman preview, pastikan domainnya terdaftar. | Browser shows it as a network error |
| `offline` | Koneksi terputus. Periksa jaringan lalu coba lagi. | Includes parser `clientError` and connection loss |
| `blocked_origin` | Permintaan diblokir karena asal halaman. Ini soal konfigurasi, bukan isianmu. | Debug aid, dev only hint in console |
| `timeout` | Server tidak merespons dalam 15 detik. Coba lagi. | 15s threshold |

### 5.3 UI labels

| Element | Text |
|---|---|
| Submit | `Kirim pesan` |
| Submitting | `Mengirim…` |
| Retry | `Coba lagi` |
| Name label / placeholder | `Nama` / `Nama kamu` |
| Email label / placeholder | `Email` / `nama@domain.com` |
| Message label / placeholder | `Pesan` / `Ceritakan proyek atau hal yang ingin kamu diskusikan…` |
| Nav | `Project`, `Keahlian`, `Tentang`, `Kontak` |
| External link label | `{nama project} di GitHub (membuka tab baru)` |

Tone: first person, calm, no exclamation marks, no blame, no emoji.

### 5.4 Where copy lives

- **Static content stays in the markup.** Section titles, project text, footer.
  It must be readable and indexable without JavaScript.
- **Dynamic copy lives in one table with stable keys** (`contact.js`), because
  the server sends codes, never sentences.
- **A second language, if it ever happens, is a second set of static pages**
  (`/en/...`) with `hreflang`, not a JS render of the same page. The dynamic
  table gets a second column at that point.
- No translation work is done until a language is explicitly chosen. Copy is
  not moved out of markup "just in case".

---

## 6. Responsive behavior

| Breakpoint | What actually changes |
|---|---|
| base (≤639) | Single column everywhere. Hero centered, name `--text-4xl`, CTAs stacked full width. Nav collapses into a menu button that opens a full-screen sheet. SalzWrite stacked, visual below text. Project cards full width. Skills groups stacked. Gutter 24, section 64. Form full width. |
| `sm` 640 | CTAs sit side by side if they fit (auto width). Project meta row becomes horizontal. Gutter 24, section 64. |
| `md` 768 | Hero left aligned, name `--text-5xl`. SalzWrite text column 60/40 begins. Skills groups become 2 columns. Nav sheet becomes a dropdown panel. Gutter 32, section 96. |
| `lg` 1024 | Nav links visible inline, menu button disappears. Secondary projects become a 2-column grid. Skills groups 3 columns. SalzWrite 60/40 with the visual column sticky. Gutter 48, section 128. |
| `xl` 1280 | Container capped at `--container` (1200) and centered. Project grid stays 2 columns; the flagship block gains the full container width. |
| `2xl` 1536 | No structural change. Only the background texture and glow expand to the edges; content stays capped at 1200. |

Rules:
- No horizontal overflow at any width, including 320px.
- Touch targets are at least 44×44px.
- Never hide essential content on mobile; reorder it instead.
- Text does not go below `--text-sm` for body content.
- Project detail pages use the same breakpoints; their body column is capped
  at `--container-narrow` from `md` up, and the breadcrumb collapses to
  `SalzWrite` alone below `sm`.

---

## 7. Motion

| Where | Property | Duration | Easing |
|---|---|---|---|
| Section reveal on scroll | opacity 0→1, translateY 12→0 | 320ms | `--ease-out` |
| Stagger between items | delay | 60ms per item, max 3 | — |
| Card hover | transform, border-color, shadow | 200ms | `--ease-out` |
| Button hover | background, transform | 120ms | `--ease-out` |
| Input focus | border, ring | 120ms | `--ease-out` |
| Status panel appear | opacity, translateY 8→0 | 200ms | `--ease-out` |
| Mobile nav sheet | opacity, translateY | 320ms | `--ease-in-out` |
| Countdown text | no animation, plain text update | — | — |

Rules:
- Reveal happens once per element, never replays on scroll up.
- No parallax, no cursor-following blobs, no auto-playing loops.
- Hover transforms are limited to `translateY(-1px)` and `scale(0.99)`.

`prefers-reduced-motion: reduce`:

- All transitions and animations become `1ms` except opacity, which stays at
  `120ms` so state changes are still perceivable.
- Scroll reveal is disabled entirely: elements start visible, no transform.
- Hover transforms are removed; color changes only.
- No element relies on motion to convey information.

---

## 8. Glass and fallbacks

```css
.glass {
  background: var(--color-glass);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-glass);
}

@supports (backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)) {
  .glass {
    backdrop-filter: blur(var(--blur-glass));
    -webkit-backdrop-filter: blur(var(--blur-glass));
  }
}

@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .glass {
    background: var(--color-surface); /* solid fallback, same border and radius */
  }
}
```

Rules:
- Glass is decoration. Text contrast must pass on the solid fallback too, so
  never rely on the blur to make text readable.
- Never stack more than two glass layers.
- Glass is not used for form inputs; inputs use the solid surface.

---

## 9. Accessibility

- `html lang="id"`.
- Visible focus ring on every interactive element: 2px accent, 2px offset.
  `:focus` for form controls, `:focus-visible` for pointer targets. Never
  `outline: none` without a replacement.
- Every input has a real `<label for>`. Placeholder is never the label.
- Errors: `aria-invalid`, `aria-describedby`, `role="alert"` per field, one
  `aria-live="polite"` region for form-level status.
- Icons that are decorative: `aria-hidden="true"`. Icon-only buttons need
  `aria-label`.
- Skip link to main content, first focusable element.
- Heading order is sequential: one `h1` (the name), `h2` per section.
- Color is never the only signal: error also has an icon and text.
- External links announce that they open a new tab.
- The honeypot is hidden from both sight and assistive tech.

---

## 10. Resolved decisions

| Question | Decision | Reference |
|---|---|---|
| Photo or logo/monogram | Monogram `A`, inline SVG, decorative | §4.7 |
| Single page or per-project pages | Single page plus one static detail page per project | §3, §6 |
| Dark only or light mode too | Both, with a three-state toggle persisted in `localStorage` | §2.1, §4.8 |

All three are now part of the spec; nothing in this document is pending.

---

## 11. Definition of done for the frontend

- Every color, space, radius, and duration comes from a token.
- All form states are implemented: idle, focus, error, disabled, loading,
  success, `429` countdown, `500`, `offline`, `timeout`.
- Copy matches section 5 exactly.
- No horizontal scroll at 320px.
- `prefers-reduced-motion` and the glass fallback verified.
- No console errors in any state.
- All form states verified at 320px width, not only at desktop.
- Both themes verified, and no flash of the wrong theme on first paint.
- Theme preference survives a reload and follows the system when set to
  `system`.
- Detail pages reachable from every project card that has one, and the back
  link returns to `#project`.
- Lighthouse accessibility ≥ 95.
- External links open safely and are labelled.
