# Market research: 10 reference sites

Phase 2 of the redesign ([brief](../brief.md)), 2026-11-04. Inspiration, not imitation: no layout, copy, logo or imagery is copied.

**Method:** headless Chrome (Playwright, GPU on) at 1440×900. Homepage frames at scroll 0 / 33 / 66 % plus a 390 px mobile frame for all 10, saved as `img/sheet-<slug>.jpg`. For the 4 most relevant motion sites, an 8-frame scroll strip (`img/strip-<slug>.jpg`). Tech was detected through window globals, script URLs and CSS rules. Bundled libraries (Framer Motion, GSAP inside a Next bundle) hide their globals, so "not detected" doesn't mean "not used".
**Excluded:** maplestory.watch, whose terms ban automated access. maplestory.market (the data provider) wasn't scraped either.

**The field:** live market and price dashboards. 4 global leaders in market data and trading UI, 4 leading game-market tools (the "local" market: players of online games), 2 design-forward product sites with strong motion, and Mercury as the expressive wildcard. Three of the 10 are strong motion references (Linear, Mercury, Raycast).

## The current dashboard (baseline)

`img/strip-current.jpg`. Near-black with maple red, a big light Geist headline for the top pick ("Founder's Mystery Fashion Crate. 31,818 → 40,000"), and a dithered pixel glow behind the icon. Then **one long scroll**: Fresh steals (15 rows), Best flips (25+ rows), Rising, Live deals, Watch.
- **Works:** the top pick reads instantly, numbers are tabular, the pixel glow is a real signature, and the signals are clear.
- **Hurts "smartly organised / comfortable":** everything sits on one 6-screen page, so reaching Rising or Deals means a long scroll. The tables have 9–10 columns, which get cramped at half width next to the game. "Where to buy" (channel · room · seller) is grey small print under the name, not the hero of each row. Signals and terms aren't explained for new friends. Opening an item hides the list.

## Per-site notes

### TradingView: https://www.tradingview.com/markets/
- **Feeling:** authoritative, dense, trustworthy.
- **Type:** custom Euclid Circular / system sans, small 12–13 px data, bold section titles with chevrons ("Indices ›").
- **Color:** white (dark theme optional), green/red only for change, logo-colored symbol dots.
- **Layout:** stacked "ranking" modules (title ›, a 6-row mini-table, "See all ›"). Pill sub-tabs per module (Crypto / Futures / Forex).
- **Hero:** oversized centered title "Markets, everywhere" with a dropdown, then a big area chart.
- **Motion:** level 2. Range pills (1D/1M/…) re-draw the chart, there's a crosshair hover on the chart, and module cards carousel horizontally. View-transition CSS was detected. 63 canvases (charts).
- **Signature:** every module is a 6-row preview with a "See all" link, which skims fast.
- **Steal:** *preview modules*. Show the top 5–6 of each list on one overview, and send "See all" into a full view.
- **Avoid:** the endless page of near-identical modules.

### Robinhood: https://robinhood.com/us/en/
- **Feeling:** confident, editorial, premium.
- **Type:** Martina Plantijn serif display (huge, light) + Capsule Sans / Phonic.
- **Color:** black with acid chartreuse CTA pills.
- **Layout:** full-bleed dark scenes, one statement each.
- **Hero:** centered oversized serif over a dark architectural photo with drifting glowing particles along a line chart.
- **Motion:** level 3. Particle/line animation in the hero, scroll-paced scene changes, a phone mockup rising in.
- **Signature:** serif-on-black with one electric accent.
- **Steal:** *one confident display face plus a single electric accent*, so the "money" moment feels premium.
- **Avoid:** the cookie wall over the hero, and marketing scale where data should be.

### Polymarket: https://polymarket.com/
- **Feeling:** live, busy, game-like.
- **Type:** Inter throughout, bold small labels.
- **Color:** white, blue brand, green "Yes" / red "No" chips.
- **Layout:** a featured market card (chart plus odds list) with a "Hot topics" rail, then a **card grid**, each card a question with two big action chips. Topic tab rail at the top.
- **Hero:** text-left/visual-right featured card with a chart.
- **Motion:** level 2. Live odds tick, the featured carousel (dots), half-circle gauges ("86% Up"), hover lift on cards.
- **Signature:** each card is a decision with its action buttons right on it.
- **Steal:** *cards as decisions*: every flip card shows the action (Buy at / List at) and a gauge for flip chance.
- **Avoid:** the grid gets noisy; too many equal-weight cards.

### poe.ninja: https://poe.ninja/economy
- **Feeling:** dense, gamer, utilitarian.
- **Type:** system sans.
- **Color:** near-black blue-grey, teal accents, green/red trend.
- **Layout:** **left sidebar of categories with item icons**, a main table (icon, name, value, 7-day sparkline, volume/hour), a filter field and a value-display switch. Mobile uses a "Categories" button.
- **Hero:** none, data first (league picker plus search over a game backdrop).
- **Motion:** level 1.
- **Signature:** the sparkline column plus the category sidebar, so you never get lost.
- **Steal:** *persistent category navigation* (sidebar on wide screens, a compact switcher on narrow ones) and *sparkline + % in one cell*.
- **Avoid:** banner ads, a flat hierarchy, tiny type.

### warframe.market: https://warframe.market/
- **Feeling:** community, transactional.
- **Type:** Lato.
- **Color:** light cards on a dark game backdrop, teal Buy/Sell buttons, pink WTS/WTB badges.
- **Layout:** giant search over game art, then two columns, "Want to sell" and "Want to buy". Each row shows seller, online status and time ago.
- **Hero:** full-bleed game art with a centered search.
- **Motion:** level 1.
- **Signature:** **seller online status plus "2 seconds ago" on every order**, so freshness is the trust signal.
- **Steal:** *freshness and the seller up front*: show "listed 33 min ago" and the seller name as primary info on steals. The fan-site notice in a top bar ("not associated with Digital Extremes") is a compliance pattern.
- **Avoid:** Cloudflare walls on mobile, game-art clutter.

### OSRS Grand Exchange prices (RuneScape Wiki): https://prices.runescape.wiki/osrs/
- **Feeling:** nerdy, honest, old-school.
- **Type:** IBM Plex Sans + PT Serif + JetBrains Mono for numbers.
- **Color:** warm dark brown-grey parchment, gold tab buttons, star favourites.
- **Layout:** stacked tables ("highest daily volume", "most expensive"), with buy price, sell price, **margin**, buy limit and daily volume. Tabs: Items / Alchemy / Favourites.
- **Hero:** none.
- **Motion:** level 1. "Refreshed every 60s" in the footer.
- **Signature:** the margin column plus **Favourites**, a personal watchlist.
- **Steal:** *favourites / watchlist* (pin items, stored locally) and a footer "data from X, refreshed every N" honesty line.
- **Avoid:** dated chrome, no hierarchy between the tables.

### CSFloat: https://csfloat.com/
- **Feeling:** premium, gamer, collectible.
- **Type:** Roboto.
- **Color:** deep navy-black, purple/magenta item glows, blue CTAs, green/red price deltas.
- **Layout:** "Top Deals / Newest / Unique" tabs over a horizontal carousel of **item cards: big item art on a colored glow plate**, price, % vs. reference, a condition bar and an online dot.
- **Hero:** text left with a **stack of layered cards** on the right (depth).
- **Motion:** level 2–3. Card stack depth, carousel slide, hover zoom on item art, and subtle grid lines that move. View-transition CSS was detected.
- **Signature:** the item card as a collectible, with art on a tinted glow.
- **Steal:** *item art as the hero of the card*. Our pixel icons on a glow tinted from their own colors is the same idea, and the current site already has it.
- **Avoid:** carousels for data you want to compare.

### Linear: https://linear.app/
- **Feeling:** calm, precise, quietly premium.
- **Type:** Inter Variable (tight tracking, medium weights) + Berkeley Mono labels.
- **Color:** #08090a near-black, grey text levels, almost no color. Status colors are tiny dots.
- **Layout:** big left-aligned headline, then a **full product UI screenshot** (sidebar + list + detail pane) as the visual. Sections have small "FIG 0.2" mono captions and wireframe isometric illustrations.
- **Hero:** text left with the product UI below, rising.
- **Motion:** level 3. The product UI **rises and un-tilts on scroll**, text fades in by line, isometric drawings draw in, and the issue list animates live (statuses change). View transitions were detected.
- **Signature:** the restraint. Hierarchy comes from grey levels and spacing, not boxes.
- **Steal:** *a master-detail layout* (list with a detail pane that doesn't hide the list), *grey-level hierarchy*, *mono captions for metadata*.
- **Avoid:** going so grey that green/red data loses punch.

### Mercury: https://mercury.com/
- **Feeling:** serene, cinematic, aspirational.
- **Type:** Arcadia / Arcadia Display, light weight, generous size.
- **Color:** a dusk landscape photo flowing into deep blue-violet UI, with periwinkle CTA pills.
- **Layout:** hero scene, then a **pinned split section**: an accordion list left ("Business banking & more", "Cards", …), and a product panel right that swaps as each item activates.
- **Hero:** centered text over a full-bleed scene.
- **Motion:** level 3. A **continuous scroll-driven zoom** from landscape to desk to laptop screen to the live dashboard UI. Accordion-driven panel crossfades. A cursor that "uses" the UI demo.
- **Signature:** the zoom into the screen, which turns the brand world into the product.
- **Steal:** *scroll-linked continuity*: one object (the top pick) moves from the hero into its place in the list or sheet, and the accordion-plus-panel pairing is a calm way to explain things.
- **Avoid:** making a daily-use tool scroll through a cinematic every visit (do it once, or tie it to real navigation).

### Raycast (wildcard: a tool that feels good): https://www.raycast.com/
- **Feeling:** fast, ergonomic, luminous.
- **Type:** Inter + Geist Mono.
- **Color:** #07080a with a **red diagonal light streak** hero, glassy grey panels and glossy keycap buttons.
- **Layout:** centered statement, then a **macOS-window demo of the command palette** (list left, preview right) with an icon dock below it.
- **Hero:** centered text over an animated abstract light field (WebGL canvas).
- **Motion:** level 3–4. Animated light streaks, the demo window scales in, the dock switches the demo with crossfades, hover glow on keycaps. Canvas detected; view transitions detected.
- **Signature:** **the command palette as the interface**: type to go anywhere.
- **Steal:** *⌘K / "/" search-to-anything* for items and *keyboard comfort* (j/k to move, Enter to open). The red light field is close to our maple red, as a mood rather than a copy.
- **Avoid:** the decorative 3D props.

## Synthesis

### 1. Category conventions (keep)
- Dark theme by default for tools and game markets (7/10).
- Search in the header (9/10).
- Tables or lists with an **item icon + name**, then price, % change in green/red, and a sparkline (poe.ninja, TradingView, OSRS, Polymarket, CSFloat).
- Category tabs or a sidebar (9/10).
- A credit or freshness line ("data from…, refreshed every…").
- Fan sites carry a non-affiliation notice.

### 2. Category clichés (avoid)
- Neon green/red on everything, crypto-exchange glow.
- Banner ads and walls of identical grey tables with no hierarchy.
- Fantasy game art as the hero background.
- Carousels for data that should be compared.
- Cookie walls on a page that only needs a login cookie.

### 3. Gap and opportunity
None of the game-market tools tell you **what to do next**. They show numbers, and you work out the route. Maple Flips can own the **"route card"**: *Buy at Ch 39 · FM 7 from KrAzY → list at 68,000 → +18,341 each*, as the hero of every row and of the top pick. Second gap: **comfort at half-width next to the game window**. Every reference is built for full-screen use. Third gap: fintech-grade polish (Linear, Mercury) has never been applied to a game market tool. The game tools look dated, and the fintech ones aren't for games.

### 4. Motion inventory (ranked by fit with *Expressive* plus "comfortable")

| # | Moment | Seen on | Tech | Fit |
|---|---|---|---|---|
| 1 | **Shared-element continuity:** a row's icon and name morph into the detail pane or sheet, and back | Linear, Mercury (zoom into screen), CSFloat | View Transitions API / GSAP Flip | ★★★ makes "open details" feel spatial, never lost |
| 2 | **Animated reorder:** rows glide to their new place on sort, filter or "Hide falling" | Linear's live list | GSAP Flip | ★★★ shows *what changed* (comfort) |
| 3 | **Number tween + digit roll** on category switch (profit/day, counts) | Polymarket, TradingView | GSAP, `tabular-nums` | ★★★ |
| 4 | **Scroll-collapsing spotlight:** the top pick area condenses into a slim sticky bar as you scroll | Mercury's scroll-linked scaling, Linear's rising UI | ScrollTrigger scrub, or CSS `animation-timeline: scroll()` | ★★ |
| 5 | **Cursor-following glow** on cards and panels, magnetic primary buttons | Raycast, Linear | pointer vars + CSS | ★★ |
| 6 | **Ambient light field:** a slow drifting maple-tinted gradient or dither behind the hero | Raycast streaks, Robinhood particles | canvas 2D or CSS, paused offscreen | ★★ (keep it subtle) |
| 7 | **Staggered reveal** of sections and rows on first load, plus split-text headline | Robinhood, Linear | GSAP SplitText | ★★ (first load only) |
| 8 | **Ticker tape** of fresh steals | TradingView | CSS marquee, pauses on hover/focus | ★ (only if it's readable and pausable) |

Rules from the brief: data is in the DOM immediately, animations never block a click, everything turns off under `prefers-reduced-motion`, and only transform and opacity animate.

### 5. Three style directions → [directions](../directions/)

**A · "Quiet Terminal"** (draws on Linear, Raycast, poe.ninja)
- **Look:** graphite near-black with grey-level hierarchy, maple red used only as a light source, Inter-class grotesk with mono numbers.
- **Layout:** data-first command bar on top (⌘K search, category switcher, market pulse strip), then a **master-detail split**: the list on the left and a persistent detail pane on the right that becomes a sheet when narrow.
- **Motion:** 1, 2, 3, 5, plus the command palette.
- **Hero:** data-first, no hero.

**B · "Trading Floor Editorial"** (draws on Robinhood, Polymarket, TradingView)
- **Look:** confident serif display numbers and headlines with a crisp sans for data, one electric accent, a light "paper" theme option.
- **Layout:** **centered spotlight** of the top pick (the giant route "31,818 → 40,000" set in serif), then an overview of **preview modules** (Steals · Best flips · Rising · Deals, top 5 each with "See all") and decision cards with flip-chance gauges.
- **Motion:** 7, 3, 4, 8.
- **Hero:** centered spotlight.

**C · "Pixel Atelier"** (draws on CSFloat, Mercury, OSRS wiki)
- **Look:** warm and tactile, celebrating MapleStory's pixel art. Items are big crisp `image-rendering: pixelated` sprites on glow plates tinted from their art, a pixel display face for accents with a humanist sans body, and a dusk-gradient world that shifts with the market's busiest hour.
- **Layout:** **spotlight left (top pick card stack) + market pulse right**, then a card-first layout with the route card on every item and a favourites shelf.
- **Motion:** 1, 6, 4, CSFloat-style card stack depth and tilt-on-hover.
- **Hero:** spotlight left, stats right.

### 6. Name check
"Maple Flips" is the real name, not a placeholder. Risk: "Maple" plus game assets can suggest an official Nexon product, so avoid MapleStory logos and add a non-affiliation line (see [compliance](../compliance.md)).
