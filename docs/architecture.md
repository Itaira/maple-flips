# Architecture & content (shared by all variations)

Phase 5 of the redesign. Inputs: [brief](brief.md), [research](research/inspiration.md), [compliance](compliance.md), [directions](directions/). Tokens, components and layout are **per direction**. This file fixes *what* exists and what it says.

## Sitemap (one page, hash routes)

The backend serves a single `index.html`, so "pages" are hash routes inside it. Each route is linkable and Back works.

| Route | View | Notes |
|---|---|---|
| `#/` (default) | **Dashboard**: top pick, market pulse, sections | The category is part of the state (`?c=` is not used, so the CDN cache key stays the same), remembered in `localStorage` |
| `#/flips`, `#/steals`, `#/rising`, `#/deals`, `#/watch` | A section in full | A: a view inside the list pane. B: a section page. C: scrolls to the section, or a full-width grid for flips |
| `#/item/<id>` | **Item details** | A: the detail pane or sheet. B: the article sheet. C: the workbench modal. Esc or Back closes it |
| `#/about` | **About & privacy** | A sheet or modal: how to read the numbers, data credit, cookies and storage, disclaimers |
| login (`middleware.js`) | Password page | Restyled in the full build only, with the credit and the "Keep me signed in" box |
| fallback | Unknown hash → `#/`. The server has no 404 page (all non-API paths return the page or JSON 404) | |

**Variations build:** the Dashboard plus **Item details**. Direction B also builds `#/flips`, its inner page. `#/about` is a stub with the real copy below.

## Journey to the main job

1. Open the site; the last category is restored.
2. **Satisfice:** the top pick shows the buy price → list price, profit each, sales per day and the **route** (where to buy).
3. Either act on it (go to the channel and room in the game) or scan Fresh steals (time-sensitive, listed in the last 6 h) and Best flips.
4. Open an item → check the hourly price, best room, channel and hour → decide.
5. Optional: star it (favourites), or go to maplestory.market's live listings (with the ref code).

Target: the top pick route is readable in **< 3 s** without scrolling at 390 px, 800 px and 1440 px widths. Any item's details are **1 click** (or ⌘K/"/" plus Enter) away.

## Sections (Dashboard)

| # | Section | Purpose | Data | Must show |
|---|---|---|---|---|
| 0 | Header | Orientation and navigation | `fetched_at` | Logo (the site's own pixel maple leaf, not Nexon's), category switcher (9 categories), search (⌘K or "/"), "Updated 2h ago", About link |
| 1 | Notices | Warnings | `warnings`, rough categories | API warnings. For Weapons and Equips: *"Prices here mix copies with different stats, so check each item's stats before buying."* Load errors and limit messages |
| 2 | Top pick | Satisficing: one clear answer | `topPick(flips)` | Name, sprite, buy → list, profit each, sold per day, days of stock, route if scanned (otherwise the cheapest steal or deal for the same item if present), and actions: details plus live listings |
| 3 | Market pulse | Context | `totals`, `activity`, counts | Flips after the fee (count), rising / falling counts, market sales and the change, busiest hour in the viewer's time (with an hourly activity sparkline) |
| 4 | Fresh steals | Time-sensitive bargains | `steals` (≤15) | Item, buy at, usual, vs avg, vs usual, flip each, total flip (× units), sold per day, **seller · channel · FM room**, listed X ago |
| 5 | Best flips | The main ranked list | `flips` | Sortable by buy, list, profit each, return, sold/day, stock, trend, est. profit/day (default). Search, Hide falling (on by default), top 25 plus "Show all N", signal chips with explanations, 7-day sparkline |
| 6 | Rising, by flip chance | Momentum plays | `rising` + scanner | Flip chance %, route (buy at ch/room, sell on ch or "no reliable channel"), profit each, week trend, and scan progress ("4 of 29 scanned, one item every 30 minutes while this page is open") |
| 7 | Live deals | Under-priced listings | `deals` | Item, price × units, usual, place (Ch · FM · seller), listed ago |
| 8 | Worth watching | Watchlist from the scanner | `watch` | Item, trend, sold per day |
| 9 | Favourites | A personal shelf (new) | `localStorage` `favourites` | Starred items with live numbers from the current market data; empty state explains the ★ |
| 10 | Footer | Credit and disclaimers | — | Credit, Nexon line, links to About and privacy |

## Item details

| Block | Data | Copy and notes |
|---|---|---|
| Header | Flip row | Sprite (large, pixelated), name, signal chips, ★, "Check live listings on maplestory.market ↗" (with ref) |
| Route | `chance` (if scanned), deals for the item | "Buy at **31,818** on **Ch 39, FM 7** · Sell on **Ch 12** (5 sales)", or "no reliable channel" / "Waiting to scan" |
| Facts | Flip row | Buy at, List at, Profit each, Return, Sold/day, Stock, For sale, Trend. Plus, if scanned: Flip chance, Above break-even, Turnover, Usual sale |
| Best place and time | `/api/item/<id>` → `summarizeItem` | Best room, Best channel, Best hour |
| Hourly price chart | `hourly` | Sold median (solid) vs asking median (dashed), 24h / 7d toggle (default 7d), hover crosshair and tooltip "Nov 3, 8 PM: sold 74,999, asking 75,277, 21 sold" |
| Units by hour of day | `byHour` | Bars with the best 3 hours highlighted, caption "Units sold by hour of day, your time". Empty: "No sales seen in the last 7 days." |
| Rooms and channels | `rooms`, `channels` | Top 6 each as bars, plus the `PLACES_NOTE` caption |
| Daily charts | `daily` | "Median sale price by day", "Units sold by day" |
| Live deals for the item | `deals` filtered | Place, price × units |
| States | — | Loading: "Loading hourly prices and best places to sell…". Limit (429): the LimitError message. Error: "Couldn't load hourly prices and best places." Sample fixture: small "sample data" tag (dev only) |

## Copy (client voice: plain, numeric, friendly; reuse it word for word)

- **Top pick label:** "Top pick" · "Good margin, steady price"
- **Pick sentence:** "Buy at {buy} and list at {list} for {profit} profit each after the fee. {units} sell a day, and there's about {days} days of stock left."
- **No pick:** "No clear pick right now." / "Nothing here has both a good margin and a steady price. The full list is below."
- **No data:** "No market data yet." / "The first update should arrive shortly."
- **Fresh steals sub:** "Listed in the last 6 hours on items selling 10+ a day, furthest under their usual price. They may already be gone."
- **Best flips sub:** "{shown} shown, {hidden} falling hidden, from {scanned} items for sale"
- **Rising sub:** "Up at least 10% this week. {done} of {n} scanned, one item every 30 minutes while this page is open."
- **Live deals sub:** "Listings under their usual price. They may already be gone."
- **Worth watching sub:** "Rising or short on stock, but no profit at today's prices."
- **Empty states:** "No item matches that search." · "Nothing clears the filters in this category right now." · "No recent listing on a busy item is far under its usual price right now." · "No trustworthy deals in this category." · "Nothing stands out." · "Nothing here is rising right now." · Favourites: "Star ★ an item to keep it here. Favourites stay in this browser."
- **Buttons:** "See the numbers" / "See where to buy" (open details), "Check live listings ↗", "Show all {n}", "Hide falling", "Find an item" (search placeholder).
- **Footer and About: how to read it:** "Profit includes the 3% Free Market fee. Estimated profit per day assumes you win 20% of daily sales at today's cheapest price, so use it to compare items, not to predict earnings." · "Flip chance is the share of recent sales above break-even on the cheapest listing, times turnover (units sold per day against units sold plus units for sale). Use it to rank items: it hasn't been checked against real flips."
- **Signals:** use `SIGNAL_HELP` from the core as tooltip text.
- **Data caveat (compliance #6):** "Estimates from market captures. Data can be late, incomplete or wrong."
- **Credit (compliance #1):** "Prices from maplestory.market" → `https://maplestory.market/?ref=[MM_REF]`
- **Nexon line (compliance #7):** "Maple Flips is an unofficial fan tool, not affiliated with or endorsed by Nexon. MapleStory, item names and item art are trademarks and copyright of NEXON. Item icons via maplestory.io."
- **In-game only (compliance #10):** "Maple Flips is about trading for mesos in the game. It doesn't buy, sell or broker items or mesos for real money."
- **Privacy (compliance #13):** "This site uses one cookie, `maple_auth`, only to keep you signed in (HttpOnly; ends when you close the browser unless you chose to stay signed in for 30 days). Your browser also stores cached flip-chance results, the next scan time, your last category and your favourites. These never leave your browser. Vercel, which hosts the site, keeps standard request logs. There are no analytics or trackers."

## Content model

TypeScript types in `design/base/src/core/types.ts` (`Market`, `CategoryData`, `Flip`, `Steal`, `Deal`, `ItemStats`, `Chance`). Rules and helpers in `core/logic.ts` (`topPick`, `busiestHour`, `sortFlips`, `filterFlips`, `flipChance`, `route`, `risingByChance`, `summarizeItem`, `priceDomain`, `CATEGORIES`, `SIGNAL_HELP`). **Variations must use these, not re-implement them**, so behaviour matches the current site.

## Integrations and budget (unchanged backend)

- `GET /api/market` once per load. No polling and no refresh button (the CDN updates every 3 h).
- `GET /api/item/<id>` only when details open (2 API requests on a miss). Never prefetch on hover.
- `GET /api/chance/<id>` only through `ChanceScanner` (≤ 1 uncached per 15 min, shared across tabs).
- `GET /icons/<id>.png`. Some 404, so show a pixel "?" tile fallback, never a broken image.
- `localStorage` keys: `chances`, `scanAfter` (shared with the old page), `category` → `pref:category`, `favourites`, `pref:*`.
- `MM_REF` constant (value `[MM_REF: the key's ref code from maplestory.market's Account page]`) appended as `?ref=` to every maplestory.market link.

## Compliance features in the variations
Footer credit with `MM_REF`, the Nexon line, an About & privacy stub with the copy above, `noindex, nofollow`, bundled fonts (no Google Fonts requests), no analytics, no cookie banner (not needed: strictly necessary storage only, [compliance #11](compliance.md)). The full build adds the login restyle and the "Keep me signed in" box (#12).

## Accessibility baseline (all variations)
Landmarks (`header`, `nav`, `main`, `footer`), a skip link, a real `<table>` with `<th scope>` and `aria-sort` wherever a table is used, keyboard access to everything (tabs as a `tablist` with arrow keys, the sheet or modal as `<dialog>` with a focus trap that returns focus, Esc closes), a visible focus ring, 24×24 px minimum targets, color never alone (▲/▼ and +/− on changes), `prefers-reduced-motion`, `tabular-nums` on every number, and `aria-live="polite"` for scan progress and errors.
