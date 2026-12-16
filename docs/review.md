# Review log (Phase 8)

Redesign, 2026-11-04. The chosen direction is [C · Pixel Atelier](directions/c.md). Source is in `web/`, built into `flipbot/static/index.html`.

## Pass 1 (full build)
- `python3 -m unittest`: 67 tests OK.
- Functional checks (Playwright, scripted): every route (`#/`, 6 section pages, item, about, 404), category switch, sort, search, Hide falling, Show all, details open/Esc/Back/deep link, 24h/7d, favourites, and the loading, error, limit, first-run and no-pick states.
- axe: 0 violations on the dashboard, item details, section pages, about, 404 and login.
- Login (`middleware.js`, node harness, 11 checks):
  - wrong password → 401, no cookie;
  - "Keep me signed in" unchecked → session cookie; checked → `Max-Age=2592000`;
  - the cookie is accepted on the next request and a forged one isn't;
  - HttpOnly, Secure and SameSite=Lax are unchanged.
- API budget: one `/api/market` per load, and no item requests until details are opened. The flip-chance scan starts at once and then respects `scanAfter` (no second request on reload).
- Lighthouse (local fixture server, which serves uncompressed): accessibility 100 desktop / 97 mobile, best practices 96. SEO 54 is intended (`noindex`). Performance was 73 desktop / 64 mobile: the LCP is the pick sentence, which waits for the 1.2 MB `/api/market` (uncompressed locally; Vercel gzips it). Re-measure on production.

## Fresh-eyes review → fixes (pass 2)
The reviewer flagged:
- duplicate controls (two "See all"s per section, two search boxes);
- placeholder boxes in prime spots ("Waiting to scan" in the hero);
- a "fl" ligature in Pixelify reading as "A";
- uneven card rows;
- a quiet stale-data badge;
- a cut-off tab row at 390;
- a loud sample tag;
- an overlapping stack hit area;
- unsized icons and no meta description.

All 10 were fixed: an amber stale badge with a notice past 4 h, clamped names and chips, ligatures off, routes or nothing, one control per job, a fanned stack with inert back plates, a fuller favourites shelf, an edge fade on the tab row, a quiet sample tag, sized and lazy icons, and a meta description.

## Pass 2 results
- 67 tests OK; 45 of 45 functional checks; axe 0 violations on 8 views.
- No horizontal scroll at 390; CLS 0.011.
- The console shows only missing-icon 404s (they show a dithered pouch tile).

## Known gaps
- `MM_REF` is empty (in `web/src/config.ts` and `middleware.js`): maplestory.market links carry no `?ref=` yet.
- Lighthouse and the login weren't run against production yet (that comes after the deploy).
- Missing icons still log 404s in the console (the server returns 404 for icons it doesn't have).

## Production (deployed 2026-11-04, `dpl_5P75DXer654mHXqUxozTCm5PYviE`)
- **Login:**
  - no cookie → 401 login page with the credit and the Nexon line;
  - wrong password → 401, no cookie;
  - right password → 303, with a session cookie (unchecked) or `Max-Age=2592000` ("Keep me signed in");
  - HttpOnly, Secure and SameSite=Lax kept, and a forged cookie → 401.
- **Page:** the new page is served (297 KB, `noindex`). There are no page errors and no horizontal scroll at 1440 or 390, and it shows live data ("Updated 1 min ago").
- **API update:** the first `/api/market` after the deploy was a MISS that pulled fresh data (no warnings, every category populated); the next was a HIT (`Age: 4`). Note: **each deploy starts with an empty CDN cache, so the first visit after a deploy spends one market update (4 requests).**
- **Other endpoints:** `/api/chance/<id>` → 200, `/icons/<id>.png` → 200 (cached for a day). `/api/item/<id>` → 429 `limit: true`, `no-store`: the hour's 6 requests were used by the post-deploy market update, the chance check and the item's first request. That's the designed limit path; item details work again once the hour resets. The scanner handled it correctly: a HIT answer moved on to the next item, and its 429 set the 15-minute wait.
- **Lighthouse (production, compressed):**

| | Performance | Accessibility | Best practices | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| Desktop | 99 | 100 | 100 | 66 (intended `noindex`) | 0.8 s | 0.004 | 0 ms |
| Mobile | 91 | 100 | 100 | 66 | 2.8 s | 0 | 100 ms |

## Production, update 2 (2026-11-04, `dpl_9tP1HveumAqKbHs3emWPcwjMYN5A`): hourly steals + Kerning City header
- `/api/market` 200 and `/api/steals` 200 (both MISS after the deploy, then cached). The feed was 0.1 min old with no page errors.
- The live feed has every category, with no 15 cap: All has 58 steals (12 from the last hour), Scrolls 20 (4), Materials 20 (2), Potions 8 (4), Other 6 (2), NX 2 (0); deals have 15 each.
- NX dashboard: "Nothing new in the last hour. 2 from the last 6 hours are in See all →". The `#/steals` page shows them under "Earlier".
- The Kerning City header renders as built (sky, rays and pagoda rooftop, sides blurred, plum scrim).
- The flip-chance scan was blocked during this check, so no extra API requests were spent.
