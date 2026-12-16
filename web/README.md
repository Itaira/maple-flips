# Maple Flips web frontend (Pixel Atelier, full build)

The source for `flipbot/static/index.html`. Started from variation C (`variants/c/`, kept as the snapshot); direction in `docs/directions/c.md`.

- Dev: `npm run dev` (proxies `/api` and `/icons` to the fixture server on 8799: `python3 design/fixture_server.py 8799`).
- Preview: `npm run build && PORT=4104 npx vite preview --port 4104 --strictPort`.
- Ship to the backend: `npm run build:site` builds one self-contained `dist/index.html` (~292 KB) and copies it over `flipbot/static/index.html` (the pre-redesign page stays in `old-site/`). Deploys are run by the user.

## Routes (hash)
`#/` dashboard · `#/flips` `#/steals` `#/rising` `#/deals` `#/watch` `#/favourites` `#/holds` section pages (`#/holds` = Hold ideas, from `/api/holds`; see docs/hold-alerts.md) (dashboard is detached while one shows; Best flips filters are shared) · `#/item/<id>` workbench modal over the current view (looks the item up in this category, then All, then any category; unknown ids get a "Not in today's market data" state and no API call) · `#/about` sheet · anything else → pixel 404.

## Source layout (`src/`)
- `core/` shared data rules (copy of `design/base/src/core`, unchanged).
- `config.ts` `MM_REF` (empty until the ref code is known) and `mm()`, the one builder for maplestory.market URLs.
- `pixel.ts` dither halo, glove cursor, pixel leaf, "?" tile, stepped 9-slice frames. `motion.ts` GSAP Flip/ScrollTrigger, tilt, squish.
- `state.ts` state + event bus (`market`, `category`, `chances`, `favourites`, `filters`, `retry`).
- `ui/` header, hero (stack, pick, dusk-sky pulse), sections (shelf, steals, rising, deals, watch; each takes `full` for its page), flips, detail (workbench + plate morph), charts, about (sheet, footer, glove pref), views (404).

## States
Skeleton plates while `/api/market` loads (CLS ≈ 0.01); market error (with "Try again"), API limit (429, no retry button), first run (no data yet), no clear pick; item details loading, 429 and error (both with "Try again").

## Review fixes (Phase 8)
Freshness badge + notice when data is over 4 h old; card names clamp to 2 lines and chips to 1 line (+N); ligatures off (Pixelify's "fl" read as "A"); no placeholder route boxes (hero shows a quiet line, Rising folds unscanned rows into one line); dithered pouch tile for missing icons; one "See all N →" per dashboard section; "Filter this list" for Best flips with the view toggle in the sort row; stack anchored left with dots to switch picks (back plates are inert decoration); icons carry width/height and lazy-load below the fold; tooltip and tilt avoid layout reads on pointermove.

## Decisions
- Pixelify Sans only for headings, item names and the hero's big price (its 5 and 8 read as S at small sizes).
- `?slowmo` slows GSAP 5× (preview captures only).
- Login page lives in `/middleware.js` (inline CSS, 1.2 KB Pixelify subset for the title, "Keep me signed in for 30 days" → Max-Age, else session cookie).
