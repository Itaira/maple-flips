# Direction C · Pixel Atelier

**Target feeling:** warm, playful, crafted.

**Why:** the client asked for *"aesthetic"* and *"comfortable to use"*. The audience is MapleStory players, and the one asset this field owns is the **game's pixel art**. CSFloat shows item art as the hero of a card, Mercury shows how a brand world can lead into the product, and OSRS wiki's favourites give people a personal shelf. Psychology: *aesthetic-usability* (beautiful feels easier), *recognition over recall* (big recognisable sprites), and *relatedness* (it feels like the game they love).

**Concept line:** a collector's workbench at dusk in Henesys, where every item sits on its own glowing plate with its trade route written beside it.

## Hero layout: spotlight left, stats right
```
┌ ☘ Maple Flips   NX · Scrolls · Use · Ammo · Etc · Weapons · Equips · Other · All  🔍 ★ ┐
│  ┌──────────────┐  TOP PICK                       │ MARKET PULSE (dusk sky)       │
│  │ [sprite 6×]  │  Founder's Mystery Fashion Crate │ busiest ▁▂▅█▆▃  8pm           │
│  │ dither glow  │  31,818 → 40,000   +6,982 each   │ 44,776 sales (+286%)          │
│  │ card stack ⟋ │  Route: Ch 39 · FM 7 · seller    │ 168 flips · 28↑ / 63↓          │
│  └──────────────┘  [Plan this flip]  [Listings ↗]  │ ★ 3 favourites                │
├─ Fresh steals: route cards (horizontal row of 3–4, then "all 15") ────────────────┤
│ Best flips  [cards ▦ | list ☰]   search   Hide falling                            │
└──────────────────────────────────────────────────────────────────────────────────┘
```
- **Card-first with a list toggle.** Best flips defaults to a grid of item cards (sprite plate, buy → list, profit/day, signal chips, ★). The list toggle gives a compact table for power use. The grid is never a carousel (comparison matters).
- **Inner page: item detail** as a centered "workbench" modal (`#/item/<id>`): the big plate, route, charts, rooms and channels, and favourite.
- The **favourites shelf** (★) is a row of plates pinned under the hero, stored locally.

## Motion: level 3 (Expressive), playful · GSAP (Flip, ScrollTrigger) + canvas 2D
1. **Plate morph** (CSFloat, Mercury). A card's sprite plate flies and grows into the detail modal's big plate (GSAP Flip, 420 ms `back.out(1.4)`), and returns on close.
2. **Dither glow** (the current site's pixel glow, rebuilt). An ordered-dither (Bayer) canvas halo tinted from the sprite's own colors breathes slowly behind the top pick and the detail plate (4 s loop, paused offscreen and in background tabs).
3. **Card stack** (CSFloat). The hero pick sits on a fanned stack of the next 2 picks. On hover or scroll they fan out (rotate 4–8°, translate), and clicking one promotes it, with a Flip swap.
4. **Dusk sky** (Mercury's brand world). The market-pulse panel is a pixel horizon whose gradient shifts with the busiest hour (warmer at peak). As you scroll it drifts in parallax (0.2×, ScrollTrigger).
5. **Tilt and squish** (MapleStory feel). Cards tilt up to 6° toward the pointer, and buttons squish on press (scale 0.96 with a spring back), 200–300 ms.
6. **Pixel cursor:** keep the code-drawn white pixel glove that opens while clicking, as an opt-out preference.

**Reduced motion:** no morph, fan or parallax. The halo is drawn once and stays static, and tilt and squish are off; crossfades only. The glove cursor stays, since it's a static cursor.

## Levers
- **Motion:** 200–450 ms, `back.out` and springs for objects, `power2.out` for panels.
- **Density:** medium; cards about 220 px, a 3–4 column grid on desktop, 2 on half-width, 1 on mobile.
- **Shape:** 14 px radius plates with a 2 px pixel-step inner border (a stepped `clip-path` corner) for game-UI tactility.
- **Color:** a warm plum night with maple orange, meso gold and sky teal accents.
- **Type:** a pixel display face for headings, labels and the big price; a friendly humanist sans for everything else.
- **Rhythm:** a broken grid: the hero is asymmetric (plate 5 columns / text 4 / pulse 3), steals are a horizontal row and flips a grid.
- **Imagery:** sprites at integer scales only (2×/4×/6×) with `image-rendering: pixelated`; a dithered pixel horizon in the pulse panel.
- **Voice:** a friendly game guide ("Plan this flip", "Head to Ch 39, FM 7").

## Type
- **Pixelify Sans** (display; headings and prices ≥ 20 px only) + **Figtree** (UI and data with `font-variant-numeric: tabular-nums`), from Fontsource and bundled. Pixel type never goes below 20 px, for legibility.

## Palette (dark, warm)
| Token | Hex | Use | Contrast (computed, WCAG 2) on `--night` |
|---|---|---|---|
| `--night` | #15101d | page | — |
| `--plate` | #201829 | cards | — |
| `--plate-2` | #2b2136 | raised/hover | — |
| `--edge` | #3a2d47 | borders | — |
| `--text` | #f6efe6 | primary | 16.4:1 |
| `--muted` | #b3a6bd | secondary | 8.1:1 (7.4:1 on `--plate`) |
| `--maple` | #ff7a45 | brand, primary button | 7.2:1 (button text `--night` on maple: 7.2:1) |
| `--meso` | #ffc94d | prices, favourites | 12.2:1 |
| `--sky` | #66d4e8 | links, focus ring | 10.8:1 |
| `--up` | #7be3a8 | rising | 11.9:1 |
| `--down` | #ff8fa8 | falling (always with ▼ or −) | 8.7:1 |

## Signature moment
**The living plate.** Every item sits on a dithered glow plate tinted from its own sprite. Opening it, the plate flies up into the workbench with the route written beside it.

## Borrowed from research
CSFloat (art as the card hero, card stack, tinted glow), Mercury (a brand world that leads into the product, parallax), OSRS wiki (favourites), Polymarket (decision cards), and the current Maple Flips (dither glow, glove cursor).

## Deliberately avoiding
Fantasy game screenshots as the background (warframe.market), the official MapleStory logo or UI art (compliance #8), a purple→pink gradient blob, emoji icons, and pixel type for body text or small numbers.

## Anti-generic audit (brief stage)
- No tells kept. The uppercase labels "TOP PICK" and "MARKET PULSE" appear only in the hero, not above every section.
