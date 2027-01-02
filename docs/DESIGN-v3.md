# Design v3

Status: **proposal** — direction and structure. Owned by @hshin, implemented by
@ruche. This file supersedes `DESIGN.md` only where it says so; tokens not
mentioned here stay as they are.

Why: v2 is correct but reads like a document. Uniform section rhythm, a
text-only hero, no project imagery, and one flat card shape. v3 changes
composition, not the underlying system.

## 1. Direction

**Direction A, dark cinematic, is chosen.** It keeps the identity already in
production (dark canvas, mint accent) and pushes it: deeper canvas, stronger
glow, larger type, real motion. The light theme stays as it is in
`DESIGN.md`, so the site keeps both.

Direction B (light editorial) is out of scope for this release. If it is ever
pursued, it only swaps the §2 token block, and its token values must be
written and reviewed first.

Everything below is written for A.

## 2. Tokens (direction A)

Additive, on top of `DESIGN.md` §2:

| Token | Value | Use |
|---|---|---|
| `--color-canvas-deep` | `#05070C` | Hero and flagship background |
| `--color-ink` | `#F2F6FB` | Display headings (brighter than body text) |
| `--color-accent-soft` | `rgba(94,234,212,0.12)` | Chip fill, hover wash |
| `--color-line` | `rgba(255,255,255,0.06)` | Hairline rules between sections |
| `--text-display` | `clamp(3rem, 9vw, 6rem)` | Hero name only |
| `--text-hero` | `clamp(1.5rem, 3.2vw, 2.25rem)` | Hero lead |
| `--tracking-display` | `-0.035em` | Display headings |
| `--radius-xl` | `28px` | Flagship and bento tiles |
| `--shadow-float` | `0 40px 80px -40px rgba(0,0,0,0.8)` | Hovered tiles |
| `--duration-reveal` | `600ms` | Section reveal (was 320ms) |
| `--ease-reveal` | `cubic-bezier(.16,1,.3,1)` | Section reveal |

Type scale for v3 display use, ratio 1.333 above `--text-lg`:
`--text-3xl` becomes 2.5rem (40), `--text-4xl` 3.25rem (52), `--text-5xl`
4.25rem (68), plus `--text-6xl` 5.5rem (88) and `--text-display` above.

## 3. Layout

### 3.1 Hero

- `lg` and up: two columns, `7fr / 5fr`, gap 48. Left: eyebrow, name, lead,
  CTAs. Right: one glass artifact panel, sticky within the hero.
- Artifact: no fake screenshot and no invented CLI. It is a stack card with
  three rows, each a real capability from Alfa's own description plus a
  one-line responsibility: `provider abstraction`, `MCP integration`,
  `sandboxed file operations`. Rows reveal once with an 80ms stagger.
  `prefers-reduced-motion`: all rows visible immediately.
- Below `lg`: single column, artifact hidden (not shrunk).
- Hero background: one radial glow at 10% plus a 64px grid at 3%, and a
  hairline at the bottom.
- Vertical rhythm via wrappers and `gap` (12 / 24 / 40), never margin.

### 3.2 Flagship

- Full-bleed within the container, `--radius-xl`, two columns `3fr / 2fr`.
- Right column: a generated cover, not an image file: project name in display
  type rotated 90°, stack labels, and one accent rule. Pure CSS/SVG.
- Four architecture highlights become a 2×2 grid of small labelled cells,
  not a bullet list.
- One primary link (`Repo GitHub`) and one secondary (`Baca detail`).
- On `md` and below: stacked, cover first at 16:9.

### 3.3 Projects

- Bento grid at `lg`: `grid-template-columns: repeat(2, 1fr)`. The first
  project card spans both columns, the other two take one each, so no cell is
  left empty and no filler CTA is needed.
- Every card has a generated cover band at the top (height 120px): the project
  initials at `--text-4xl`, a stack label, and one accent detail.
- Card content: title, one sentence, 3 chips max, link row.
- Hover: `translateY(-2px)`, border to `--color-border-strong`, shadow
  `--shadow-float`, 200ms. No tilt, no cursor-follow.

### 3.4 Skills

- Not cards. A single bordered table-like block: three rows, each `label` on
  the left (160px) and chips flowing on the right.
- Hairline `--color-line` between rows.

### 3.5 Section headers

- Eyebrow stays, but the title is `--text-3xl` with `--tracking-display`, and a
  hairline runs from the title to the right edge.
- Sections alternate background: canvas, canvas-deep, canvas. That replaces
  the uniform rhythm.

## 4. Components

- **Chip**: 28px height, radius full, `--color-accent-soft` fill,
  `--color-accent` text, 12px.
- **Cover**: generated block, `aria-hidden`, always accompanied by the real
  title as text. Never the only carrier of a name.
- **Stack artifact**: `aria-hidden` decorative, no readable content that is
  not also in the page text. It never shows a command, output, or metric that
  Alfa did not confirm.
- **Card link**: whole card clickable only when it has exactly one link;
  otherwise the link row stays explicit. Focus ring on the link, not the card.
- **Marquee** (optional): one row of stack names, 60s linear loop, paused on
  hover and on focus, hidden entirely under `prefers-reduced-motion`.

## 5. Motion

| Element | Motion |
|---|---|
| Section reveal | opacity 0→1, translateY 24→0, 600ms, `--ease-reveal`, once |
| Stagger | 80ms per child, max 4 |
| Card hover | transform, border, shadow, 200ms |
| Artifact rows | 80ms stagger, once |
| Marquee | 60s linear, infinite |

`prefers-reduced-motion`: no transforms, no marquee, no typing; all content
visible immediately. Only color transitions of 120ms remain.

## 6. Responsive

- `base`: one column, hero name `--text-4xl`, artifact hidden, covers 96px,
  chips wrap, skills block stacked (label above chips).
- `sm`: CTAs in a row, cover 120px.
- `md`: hero left aligned, flagship 3fr/2fr begins, bento becomes 2 columns.
- `lg`: artifact shown, bento 3 columns with the 2-col first tile, nav inline,
  skills rows become label + chips.
- `xl`: container 1200, hero columns 7fr/5fr.

## 7. What does not change

- All of `DESIGN.md` §4.1–4.8 (form, monogram, toggle), §5 copy, §8 glass
  fallback, §9 accessibility, and the API-driven states.
- The 404 / api-base rules.
- No new dependency is implied by this document. It is achievable in the
  current static stack; a framework migration is a separate decision.

## 8. Interaction inventory

Every effect Alfa asked for, with a decision. "Yes" means it is in v3, "Later"
means it needs content or a second page first, "No" means it would make a
portfolio feel like a dashboard. Nothing here adds a dependency.

### 8.1 Effects

| Effect | Decision | Where and how |
|---|---|---|
| Bento grid | Yes | Projects, §3.3 |
| Immersive layout | Yes | Full-bleed flagship plus alternating section backgrounds |
| Glassmorphism | Yes | Cards, nav, artifact. Max two layers, solid fallback |
| Micro-interactions | Yes | Buttons and inputs only, 120ms |
| Hover effects | Yes | Cards, links, chips. Color and 2px lift, no tilt on every card |
| Magnetic buttons | Yes, restrained | Primary CTAs only, max 6px displacement, off on touch and reduced motion |
| Parallax scrolling | Yes, minimal | Hero glow only, ratio 0.2 |
| Scroll reveal | Yes | Sections, 600ms, once |
| Smooth scrolling | Yes | `scroll-behavior: smooth`, off under reduced motion |
| Page transitions | Yes | Cross-document View Transitions, 250ms fade. No animation where unsupported |
| Cursor following | Limited | No custom cursor. One accent glow trails the pointer in the hero only, 200ms lag, hidden on touch and reduced motion |
| Staggered animation | Yes | Lists and bento tiles, 80ms, max 4 |
| Skeleton loading | No | There is no data to load. The only pending state is the submit button |
| Morphing animation | Yes, small | Theme toggle icon and expandable card open/close |
| 3D tilt | Yes, one place | Flagship card only, max 4deg, off on touch and reduced motion |
| Monospace typography | Yes | Meta labels, chips, numbers, artifact. Display stays grotesk, body stays sans |

### 8.2 Components

| Component | Decision | Where and how |
|---|---|---|
| Floating navbar | Yes | Becomes a floating blurred pill after 80px of scroll |
| Command palette | Yes | `Ctrl/Cmd + K`, navigates sections and projects, focus trap, closes on Esc |
| Glass cards | Yes | Project and skills surfaces |
| Dock navigation | No | Redundant with the navbar and the palette, and it eats mobile thumb space |
| Mega menu | No | Four links do not need a panel |
| Floating action button | No | Nothing global to act on |
| Expandable cards | Yes | Project cards expand to show stack and links, `aria-expanded`, state kept in the URL hash |
| Interactive tabs | Yes, detail pages only | Architecture / Challenges / Decisions. Never on the landing page, where it would hide content |
| Infinite marquee | Yes | One row of stack names, paused on hover and focus, hidden under reduced motion |
| Data visualization | No | One small chart is not worth a network dependency in the build. Revisit only if the site ever shows real, changing data |
| Modal dialog | Yes | Used by the command palette and image zoom, `<dialog>` with focus return |
| Toast notifications | Yes, sparingly | Only for "email disalin" and theme change. Form results stay inline |
| Timeline UI | Yes | About section, chronological |
| Activity feed | No | A portfolio is not an app. GitHub activity would need a live fetch and adds nothing that the timeline does not |

### 8.3 Performance and accessibility budget

- At most one `requestAnimationFrame` loop on the page, and it stops when the
  page is hidden.
- Every effect observes visibility and pauses off-screen.
- No effect touches form controls or their focus.
- All of §8.1 degrades to a static, fully readable page with JavaScript off,
  reduced motion on, or touch input.

## 9. Progressive enhancement and phased release

Two phases, each deployable and revertible on its own: **phase 1** is the
visual structure (§2–3, PR 1–4), **phase 2** is the interaction layer (§5,
§8, PR 5–7). The rule that follows from that:

- Phase 1 must be a finished design without any motion. Composition, type and
  spacing carry it; animation is garnish, never the thing that makes a layout
  legible.
- No layout may depend on an animation having run. If a section only looks
  right after a reveal, the reveal is hiding a layout bug.

### 9.1 Detail page tabs

Tabs exist only to shorten a long page, and they are an upgrade, never a
requirement:

- Without JavaScript, the page is a normal stack of `h2` sections in order:
  Architecture, Challenges, Decisions.
- With JavaScript, a sticky tab bar appears, using real `role="tablist"`
  semantics, arrow-key navigation, and `aria-controls`. The sections become
  panels, and the selected tab is stored in the URL hash so a link opens the
  right one.
- If the hash points at a panel, that panel is open on load. No hidden content
  is unreachable.

### 9.2 Toast and form status

The contact form keeps its inline `aria-live` region. Toasts are for actions
outside the form only (a copied link, a theme change), so the same event is
never announced twice.

