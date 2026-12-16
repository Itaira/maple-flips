# Redesign brief: Maple Flips dashboard

Phase 1 output of the redesign (2026-11-04). Feeds [research](research/inspiration.md), [compliance](compliance.md), the [directions](directions/) and [architecture](architecture.md).

## The client's words (verbatim)

The client is the owner and main user of Maple Flips.

> "this is for Maple Flips, the docs should say the sites functionality. I want an aesthetic, smartly organised, comfortable to use UX UI."

> "before you change the current site, keep it as old-site as a copy and dont delete it in case i want to revert."

**Feeling words:** *aesthetic*, *smartly organised*, *comfortable to use*.

Every design decision cites these words or the research. Where they leave something open, this brief marks an **assumption**.

## What the site is

A private web dashboard for **MapleStory Classic Free Market flipping**. It ranks items worth buying low and reselling, using the maplestory.market API. Functionality is documented in [dashboard.md](dashboard.md) and [market-scanner.md](market-scanner.md). In short:

| Area | What it does | Data |
|---|---|---|
| Category tabs | Cash, Scrolls, Potions, Projectiles, Materials, Weapons, Armor, Other, All | `categories.<cat>` |
| Market pulse | Busiest hour of the market, total sales vs. the previous period, hourly activity | `totals`, `activity` |
| Top pick | Highest est. profit/day with ≥10% return, no falling/oversupplied signal, price down ≤5% | derived from `flips` |
| Fresh steals | Up to 15 listings from the last 6 h on busy items, furthest under usual price: seller, channel, FM room, flip each/total, buyers/day | `steals` |
| Best flips | Sortable table: icon, buy, list at, profit each, ROI, units/day, est. profit/day, signals, sparkline. Search and "Hide falling" (on by default). Top 25 plus a "show the rest" control | `flips` |
| Rising, by flip chance | Items up ≥10% this week, with flip chance, where to buy (channel+room) and, when backed by several sellers, where to sell. Scanned one item every 15 min while a page is open, remembered in `localStorage` | `rising` + `/api/chance/<id>` |
| Live deals | Listings under usual price with channel, FM room, seller | `deals` |
| Worth watching | Items to keep an eye on | `watch` |
| Item details sheet | Best FM room/channel/hour, hourly sold vs. asking chart (24 h / 7 d), units sold by hour of day (viewer's time), sold-out listings by room and channel, daily charts. Can hit the API limit (429 → explain and retry) | `/api/item/<id>` |
| Login | Password page, served by `middleware.js` | — |

Signals: `underpriced`, `wide spread`, `tight supply`, `oversupplied`, `rising`, `falling`, `low confidence`.

## Users and the job

- **Who:** the owner plus a few friends, all English-speaking MapleStory Classic players. Still private and password-gated.
- **Main conversion (the job):** open the site, **spot a flip worth making, and know exactly where to buy it (channel, FM room, seller) and what to list it at**, in as few seconds and clicks as possible. Secondary: check an item's details before buying.
- **Friends are new to it**, so labels, signals and numbers need short in-context explanations (tooltips or a "how to read this" layer) without slowing down the owner.
- **Assumption:** the site is often used next to the game window (second monitor, half-width window or phone), so it must work well at about 700–1000 px wide and on mobile, not just full desktop.
- **Assumption:** sessions are repeated and long, in a dark room next to a game, so a dark theme stays the default and a light theme is optional.

## Setup choices (Discovery Rounds B and C)

| Question | Answer |
|---|---|
| Motion and design depth | **Expressive**: flowing view transitions, staggered reveals, signature moments. Data and controls are never delayed by animation (motion-and-3d.md rule: content works before any animation finishes). |
| Top-of-page ("hero") layout | **Vary across the 3 variations**; research decides (spotlight left + stats right, centered spotlight, data-first command bar, or others). |
| Market and languages | **Me + a few friends · English.** Private, password-gated. Scope in [compliance.md](compliance.md). |
| Current look | **Open to anything.** The existing near-black and maple-red style, Geist type, dithered pixel glow and pixel glove cursor are one input, not a constraint. |
| Stack | **Vite + TypeScript + GSAP** (Flip, ScrollTrigger, SplitText as needed) + the View Transitions API, plain CSS with design tokens. |

## Hard constraints (from the existing system)

- **Keep `old-site/`** (snapshot of the pre-redesign code, restore steps in `old-site/README.md`). Never modify or delete it.
- **Backend stays as is.** Python function, CDN caching (`s-maxage=10800` on market data), cookie login in `middleware.js`, and the API budget (6 requests/hour). No refresh button and no new API calls. The redesign only replaces `flipbot/static/index.html` (and, optionally, restyles the login page in `middleware.js`).
- **Build output:** the Python server only serves `/` → `flipbot/static/index.html`, `/api/*` and `/icons/<id>.png`. So the Vite build must emit **one self-contained `index.html`** (`vite-plugin-singlefile`), or `web.py` needs a static-assets route. Default: single file, so the backend stays untouched.
- **No external runtime libraries from CDNs.** Bundle GSAP. Self-host fonts in the bundle (also avoids sending users' IPs to Google Fonts; see compliance).
- **Data credit:** keep "Prices from maplestory.market" visible, with links to maplestory.market item pages.
- **maplestory.watch:** its terms ban automated access, so nothing (code, research, screenshots) reads it.
- **Weapons/armor:** prices mix rolls, so mark those results as rough.
- **Node 22.6:** fine for Vite, but too old for Tailwind 4, so use plain CSS.

## Assets

- Item icons: `/icons/<id>.png` (MapleStory pixel art from maplestory.io, cached in `data/icons/`). They're small, low-res pixel sprites, about 32 px, and some are missing (404), so the design needs a graceful fallback.
- Brand: name "Maple Flips", maple leaf logo and favicon (from the current site; may be redrawn). No photography.
- Copy: labels and explanations from the docs; no marketing copy needed.

## Design and test data

- `design/make_fixtures.py` builds `design/fixtures/` from saved API responses (no API requests).
- `python3 design/fixture_server.py 8799` serves them on the real routes (`/api/market`, `/api/item/<id>`, `/api/chance/<id>`, `/icons/<id>.png`). Variants proxy `/api` and `/icons` to it.
- Items without their own fixture get a sample detail marked `"sample": true`.

## Hosting

Vercel, project `maple-flips`, scope `itairas-projects`, https://maple-flips.vercel.app. Deploys are run by the user (`! vercel deploy --prod --scope itairas-projects`). No deadline given.
