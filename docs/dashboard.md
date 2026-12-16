# Dashboard

The [market scanner](market-scanner.md) results as a web app. It runs in two places from the same code:

- **Hosted (main):** https://maple-flips.vercel.app, behind a password login.
- **Local:** `python3 -m flipbot app`, or double-click `Maple Flips.command`, at http://127.0.0.1:8765. It shares the API key's hourly limit with the hosted site, so don't leave both in use.

## Hosted setup

- `api/index.py` runs the app as one Python function. `flipbot/cloud.py` keeps no state.
- **Updates:** there is no refresh button or refresh endpoint. Market answers carry `s-maxage=10800`, so the first visit after 3 hours triggers one update (4 API requests) and every other visit is served from the CDN. If nobody visits, nothing updates and nothing is spent.
- **Item stats:** cost 2 API requests per item, cached for an hour. Over the limit, the sheet says so and nothing is cached.
- **Fresh steals feed (since 2026-11-04):** `/api/steals` returns fresh steals and live deals for every category from new `/api/deals` and `/api/prices` responses (2 API requests), CDN-cached for 55 minutes, so they're never more than about an hour old. The page swaps them into the market data; if the feed fails, it keeps the market's own (older) steals and deals.
- **Flip chance scan:** an open page asks for one rising item every 30 minutes (`/api/chance/<id>`, 1 API request; it was 15 before the hourly steals feed). The CDN keeps each answer for 12 hours, or 3 if the item has too few visible sales, and the browser remembers it in `localStorage`. With market updates (about 1.3 an hour) and the steals feed (2 an hour), that's about 5.3 of the key's 6 requests per hour, so opening item details can hit the limit; the scan then waits and tries again. It only runs while a page is open, because Vercel's Hobby plan has no hourly schedule.
- **Login:** `middleware.js` runs before the CDN cache and checks a cookie set by the login form. It must stay a cookie: the CDN won't cache requests that send an `Authorization` header, so HTTP Basic auth would spend API requests on every load. The login page has an unchecked "Keep me signed in for 30 days" box: unchecked sets a session cookie, checked keeps it for 30 days (see [compliance](compliance.md) #12). It also shows the maplestory.market credit and the Nexon non-affiliation line.
- **Environment variables (Vercel, production):** `MM_API_KEY`, `SITE_PASSWORD`. Changes apply on the next deployment, and changing `SITE_PASSWORD` signs everyone out.
- **Entrypoint gotcha:** Vercel skips the function without an error unless `api/index.py` defines `class handler`. An assignment such as `handler = ...` isn't detected.
- Deploy with `vercel deploy --prod --scope itairas-projects` after `npm run build:site` in `web/`. Each deploy starts with an empty CDN cache, so the first visit afterwards spends one market update (4 API requests); avoid several deploys in one hour.

## Before making it public

The API terms review each key against its request. The current key's request described a personal tool that publishes nothing, and a key used far beyond its request can be revoked, so a public site needs a new key whose request describes it. A public site also needs the "Prices from maplestory.market" credit with the key's `?ref=` code on its links, and must not republish the data in bulk.

## Design

"Pixel Atelier" (since 2026-11-04; chosen from three variations, see [direction C](directions/c.md) and the [redesign brief](brief.md)). It's a warm plum night with maple orange, meso gold and sky teal, built around the game's pixel art. Every item sits on a plate with stepped pixel corners and a dithered glow tinted from its own sprite. Pixelify Sans is used for headings, names and the big price only; Figtree for everything else. Both are bundled latin subsets, so no Google Fonts requests are made. The market pulse panel is a dithered dusk sky that warms toward the market's busiest hour. Data keeps its own colors (green up, pink down, always with ▲/▼), so the maple orange never reads as "falling".

**Motion** (GSAP, all off or static under reduced motion):
- the clicked plate flies into the item workbench and back;
- the top pick sits on a fanned card stack;
- cards tilt toward the pointer and buttons squish;
- the dusk sky has a slight parallax;
- the glow breathes, paused offscreen and in hidden tabs.

The cursor is the code-drawn white pixel glove, which can be turned off in About.

The pre-redesign page (x.ai-style, Geist) is kept in `old-site/` with restore steps.

**Pages** are hash routes in the one `index.html`:
- `#/` dashboard;
- `#/flips`, `#/steals`, `#/rising`, `#/deals`, `#/watch`, `#/favourites`;
- `#/item/<id>`;
- `#/about` (how to read the numbers, data credit, privacy);
- a pixel 404 for anything else.

**Favourites** (★) are stored in the browser.

**Header art:** the Kerning City background (Nexon's artwork, from the link the owner gave), cropped to the sky, cranes and rooftops (no street or characters), blurred toward both sides and tinted plum by a script, then saved as `web/src/assets/kerning-header.webp` (32 KB, bundled). CSS scrims keep header text at ≥ 4.5:1 contrast. To redo it, crop the original and rerun the same steps: crop y 0–190, 7 px Gaussian blur ramping in from 44% off-center, color 0.82, brightness 0.92, 16% blend toward #2a1a3d.

## What it shows

- **Hold ideas** (`#/holds`, header button, since 2026-12-07): items to buy and hold for days or weeks, ranked by evidence, each with why it should rise, evidence, risks, catalyst countdown and live numbers. Built every 6 hours by the hold-alerts job; see [hold-alerts.md](hold-alerts.md).

- Category tabs, the market's busiest hour, and a top pick: the highest estimated profit per day with at least a 10% return, no falling or oversupplied signal, and a price down no more than 5%.
- Best flips: sortable table with icons, search and a "Hide falling" switch (on by default). Top 25, with a button for the rest.
- Fresh steals (under the top pick and favourites): every listing from **the last hour** (by the clock) on items selling 10+ a day, furthest under their usual price, with seller, channel, room, flip each and in total, and buyers per day. "See all" (`#/steals`) shows the whole 6-hour list, grouped into "Last hour" and "Earlier, 1 to 6 hours ago". Listings move to Earlier as they age while the page is open. See [scoring](market-scanner.md#fresh-steals).
- Rising, by flip chance: items up at least 10% this week, with where to buy and, when several sellers back it up, where to sell. See [scoring](market-scanner.md#flip-chance).
- Item details: a side sheet with the best FM room, channel and hour, an hourly sold and asking price chart (24h or 7d), units sold by hour of day in the viewer's time, sold-out listings by room and channel, and daily charts. Room and channel counts only cover sold-out listings still visible.
- Live deals, with channel, Free Market room and seller, and a list of items worth watching.

## Files

- `flipbot/web.py`: routes, shared by both hosts
- `flipbot/market.py`: builds the dashboard data and item stats
- `flipbot/cloud.py`, `api/index.py`, `middleware.js`, `vercel.json`: the hosted version
- `flipbot/static/index.html`: the page, **built** from `web/` (Vite + TypeScript + GSAP, one self-contained file). Don't edit it by hand; change `web/src/` and run `npm run build:site` in `web/`. See `web/README.md`.
- `design/fixtures/`, `design/fixture_server.py`: saved market data on the real routes, for working on the page without spending API requests
- `data/icons/`: item PNGs from maplestory.io, saved locally after the first fetch. Some cash weapons only have `iconRaw`.

## Limits

Live deals are not filtered by price trend, but items known to be falling are marked.
