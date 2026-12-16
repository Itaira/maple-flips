# Variation build instructions (Phase 6), shared by A, B and C

You build ONE design variation of the Maple Flips dashboard redesign. Three agents build A, B and C in parallel, so stay inside your own folder.

Project root: `/Users/itai/claude-projects/maple/`. All paths below are relative to it.
Scratchpad (tools): `/private/tmp/claude-501/-Users-itai-claude-projects-maple/e86bcef7-b66d-4ffc-bc0f-3ce7f41544ae/scratchpad/research/` (has `playwright-core` and `axe-core` in `node_modules`).

## Read first
1. `docs/brief.md`: the client's words, users, setup choices, **hard constraints**.
2. `docs/research/inspiration.md`: reference sites and the motion inventory (screenshots in `docs/research/img/`, including `strip-current.jpg`, the current site).
3. `docs/compliance.md`: legal features (what's needed now is under "Compliance in variations" below).
4. `docs/architecture.md`: routes, sections, item details blocks, **copy (use it word for word)**, data rules, accessibility baseline.
5. `docs/directions/<x>.md`: YOUR direction. Follow it exactly: layout, type, palette tokens, motion plan, signature moment.
6. `/Users/itai/.claude/skills/building-client-websites/references/motion-and-3d.md`: motion rules (transform and opacity only, reduced motion, performance).
7. `/Users/itai/.claude/skills/building-client-websites/references/anti-generic.md`: avoid the tells.
8. Functional reference: the current page `old-site/flipbot/static/index.html` (read-only; **never modify anything in `old-site/`**).

## Setup
- `cp -cR design/base variants/<x>` (APFS clone). Work only in `variants/<x>/`. Don't edit `design/base`, `flipbot/`, `docs/` (except your own notes inside `variants/<x>/`), or other variants.
- Stack: **Vite 6 + TypeScript (strict) + GSAP 3.15** (all plugins free: Flip, ScrollTrigger, SplitText…), no framework. Plain CSS with custom-property tokens (no Tailwind; Node is 22.6). Vite 7+ needs Node ≥ 22.12, so stay on 6.
- **Shared core `src/core/`** (types, format, logic, api incl. `ChanceScanner`, `favourites`, `prefs`): use it for all data, rules and API calls. Don't re-implement scoring, top pick, the scan budget or formatting. You may *add* helpers in your own files; don't change core behaviour.
- **Data:** a fixture server on port **8799** serves real saved market data on the real routes (no API requests are spent). Check it with `curl -s localhost:8799/api/market | head -c 50`. If it's down, start it with `python3 design/fixture_server.py 8799 &` (don't kill it; the other agents use it). Vite proxies `/api` and `/icons` to it. Item details for most items come back as a shared sample marked `"sample": true`; show a small "sample data" tag when that flag is set.
- **Fonts** are installed in `node_modules/@fontsource*/` (Schibsted Grotesk, Geist Mono, Newsreader, IBM Plex Sans/Mono, Pixelify Sans, Figtree). Bundle only what your direction uses and **only the latin subset**: for variable fonts, write your own `@font-face` pointing at `node_modules/@fontsource-variable/<font>/files/<font>-latin-wght-normal.woff2` (check the exact filename). For static ones, import `@fontsource/<font>/latin-<weight>.css`. No Google Fonts or any CDN at runtime.
- Build output must be **one self-contained `dist/index.html`** (`vite-plugin-singlefile` is configured). Keep it under ~600 KB.

## Scope
Build the **Dashboard (`#/`) plus Item details (`#/item/<id>`)** at full fidelity. Direction B also builds `#/flips`. Add `#/about` as a simple sheet with the About & privacy copy from architecture.md.
- Every Dashboard section from architecture.md, with real data from the fixtures: header (all 9 categories working), notices, top pick, market pulse, Fresh steals, Best flips (sort, search, Hide falling, top 25 + Show all), Rising by flip chance (with the real `ChanceScanner`), Live deals, Worth watching, Favourites, footer.
- Item details: every block in architecture.md, including the hourly chart with a 24h/7d toggle and hover tooltip, units by hour of day, rooms and channels, daily charts, and the loading, limit and error states. Charts are hand-made SVG (no chart library), styled to your direction.
- **The complete motion plan from your direction**, including the signature moment, plus the reduced-motion fallback for each moment.
- Responsive at 390, 800 (half-width next to the game window) and 1440 px. No horizontal page scroll at 390 (tables may scroll inside their own container).
- Item icons: `/icons/<id>.png` at integer scales with `image-rendering: pixelated`. Many 404, so show a designed fallback tile, never a broken image.
- Copy from architecture.md. No invented numbers, testimonials or marketing claims. `MM_REF` stays the placeholder constant `[MM_REF]` in one place (`src/config.ts`), appended as `?ref=` to every maplestory.market link.
- Not in scope: the login page, the backend, deploys.

## Compliance in variations
Required now: footer credit "Prices from maplestory.market" (link with `?ref=`), the Nexon non-affiliation line, the data caveat, an About & privacy sheet (the copy in architecture.md), `<meta name="robots" content="noindex, nofollow">`, bundled fonts only, no analytics or trackers, and **no cookie banner** (not needed: strictly necessary storage only). Mark Weapons and Equips as rough with the notice. Accessibility baseline from architecture.md (landmarks, skip link, real tables with `aria-sort`, `<dialog>` focus handling, keyboard, 24 px targets, color never alone, `aria-live` for scan progress).

## Performance rules
The data is in the DOM as soon as `/api/market` resolves. No animation delays a click or hides content for longer than its own duration. Animate transform and opacity only. Canvas or rAF loops pause offscreen and in hidden tabs. FLIP animation is capped at ~30 elements (the rest snap). No layout shift from notices or the sheet (overlay or reserve space). Lighthouse targets: performance ≥ 90 desktop, CLS < 0.1.

## Ports
- A: `PORT=4101`, B: `PORT=4102`, C: `PORT=4103`. Run with `npm run build && PORT=<port> npx vite preview --port <port> --strictPort` (preview proxies to the fixtures too). Leave it running when you finish.

## Verify before reporting
Write capture scripts in the scratchpad `research/` folder (it has `playwright-core`). Launch with `executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'`, args `['--enable-gpu','--ignore-gpu-blocklist']`.
1. `npm run build` passes (it runs `tsc --noEmit` too) with no errors; then preview on your port.
2. Save screenshots to `variants/<x>/preview/`:
   - the Dashboard at 1440, 800 and 390 (first viewport plus a full page);
   - Item details open at 1440 and 390;
   - B only: `#/flips` at 1440;
   - a **scroll frame strip** of the Dashboard (8–10 frames, ~800 ms apart), combined into one `strip.jpg` (Python PIL is available);
   - **frames of the signature moment in action** (3–5 frames across its duration, combined into one image);
   - one screenshot with reduced motion emulated.
3. The console is clean (no errors) and there's no horizontal scroll at 390. Inject axe-core (`research/node_modules/axe-core/axe.min.js`) on the Dashboard and on Item details and report the violation counts by impact. Fix serious and critical issues.
4. Check that the category switch, sort, search, Hide falling, Show all, opening and closing details (Esc and Back), the 24h/7d toggle and ★ favourites all work (script them).
5. Look at your own screenshots, and fix what looks broken, cramped or generic before reporting.

## Report (under 300 words)
The run command and port; what's built; the signature moment and how it works; the list of preview file paths; the axe result; known gaps; anything you cut from the motion plan and why.
