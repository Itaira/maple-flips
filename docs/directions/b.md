# Direction B · Trading Floor Editorial

**Target feeling:** confident, legible, inviting.

**Why:** the client asked for *"aesthetic"* and *"smartly organised"*. Friends are new to the tool, so it should read like a well-edited market page: the day's best idea first, then short ranked previews you can expand. This draws on Robinhood (an editorial serif plus one electric accent), TradingView (6-row preview modules with "See all"), and Polymarket (cards as decisions, chance gauges). Psychology: *satisficing* (one clear lead story), *chunking* (modules of 5), *anchoring* (buy price before list price).

**Concept line:** the morning edition of the Free Market, one headline flip and the rest of the paper ranked below it.

## Hero layout: centered spotlight
```
┌ Maple Flips · NX  Scrolls  Use  Ammo  Etc  Weapons  Equips  Other  All     🔍 ┐
│                         [ sprite on gold disc ]                              │
│                  Founder's Mystery Fashion Crate                             │
│                    31,818  →  40,000                    (serif, huge)        │
│        +6,982 each after the fee · 640 sell a day · 2.9 days of stock        │
│              [ See where to buy ]     Live listings ↗ (text link)            │
├─ ticker: fresh steals ── Orange Hooded Shirt −33% · Ch 39 FM 8 ── … ──────────┤
│ Fresh steals (5)     See all ›  │  Rising, by flip chance (5)  See all ›     │
│ Best flips (6)                               See all 168 ›                    │
│ Live deals (5)  │  Worth watching (5)                                         │
└──────────────────────────────────────────────────────────────────────────────┘
```
- **Overview → section pages.** The front page shows previews; "See all" opens a full page per section (hash routes `#/flips`, `#/steals`…). **Inner page for the variation: `#/flips`**, the full sortable Best flips table with search and Hide falling. Item details open as a wide right-side "article" sheet (`#/item/<id>`).

## Motion: level 3 (Expressive), editorial tempo · GSAP (SplitText, ScrollTrigger, Flip)
1. **Headline set** (Robinhood). On load and on category change, the pick name rises line by line (SplitText lines, 600 ms `power3.out`, 60 ms stagger), and the prices roll like a departure board, digit by digit (700 ms).
2. **Spotlight condenses on scroll** (Mercury's scroll-linked scaling). As you scroll past the hero, it scrubs into a slim sticky "Lead: Founder's Crate 31,818 → 40,000" bar (ScrollTrigger scrub, transform only).
3. **Module reveal** (Linear and Robinhood). Preview modules fade and rise 16 px once as they enter (450 ms, stagger 80 ms), on first visit only.
4. **Steals ticker** (TradingView). A slow marquee (40 px/s) of fresh steals under the hero, which pauses on hover or focus and has a pause button. Each item is a link.
5. **Flip-chance gauges** (Polymarket). Half-circle gauges sweep to their value once scanned (800 ms `power2.out`).
6. **Overview → section continuity.** The module title morphs into the section page title (View Transitions), 350 ms.

**Reduced motion:** no SplitText or digit roll (final text shown), no scrub (a static sticky bar appears after the hero), no ticker (a static list of 5 steals), gauges drawn at their final value, crossfades only.

## Levers
- **Motion:** 450–800 ms, `power3.out`, deliberate, never bouncy.
- **Density:** low at the top, medium below; previews cap at 5–6 rows.
- **Shape:** square corners with 2 px radius, ruled lines like a newspaper, thick top rules (3 px) on modules.
- **Color:** light "newsprint" by default and an ink-dark mode; meso gold is the single accent.
- **Type:** big serif display (72–120 px for the pick prices), crisp sans for data, mono numerals in tables.
- **Rhythm:** an editorial 12-column grid where modules span 7/5 and 5/7 alternately, so no two neighbouring rows share a layout.
- **Imagery:** the top pick sprite at 4× pixelated on a gold disc; small sprites in rows.
- **Voice:** a friendly explainer ("640 sell a day, and there's about 2.9 days of stock left").

## Type
- **Newsreader** (display, optical size, with an italic for "→ list at") + **IBM Plex Sans** (UI) + **IBM Plex Mono** (tables), all from Fontsource and bundled.

## Palette
| Token | Light | Dark | Use | Contrast (computed, WCAG 2) (light / dark) |
|---|---|---|---|---|
| `--paper` | #f5f6f4 | #0e1013 | page | — |
| `--sheet` | #ffffff | #16191d | modules | — |
| `--ink` | #101318 | #eef0ee | text | 17.2:1 / 16.6:1 |
| `--ink-2` | #4c535d | #a4abb3 | secondary | 7.2:1 / 8.2:1 |
| `--rule` | #d9dcd8 | #2a2e34 | rules | — |
| `--gold` | #8a5f00 (text) / #ffc531 (fills) | #ffc531 | meso accent: lead price arrow, gauges, active tab underline | 5.2:1 text / 12.1:1 dark (light-mode fills only) |
| `--up` | #0f7a4e | #4fdc9f | rising | 4.9:1 / 11.0:1 |
| `--down` | #b3261e | #ff8a80 | falling (always with ▼ or −) | 6.0:1 / 8.3:1 |
Avoid cream and terracotta: the paper is a cool off-white, and gold, not rust, is the accent.

## Signature moment
**The headline set.** The day's best flip sets itself like a front page, with the buy → list prices rolling into place on a departure board.

## Borrowed from research
Robinhood (serif statement and one accent), TradingView (preview modules, ticker), Polymarket (gauges, cards as decisions), OSRS wiki (an honest "data from…, updated…" line).

## Deliberately avoiding
A cream + serif + terracotta "tasteful AI" palette, a gradient blob hero, uppercase eyebrows, a uniform card grid, and invented copy like "Unlock profits".

## Anti-generic audit (brief stage)
- **Kept tell: a centered headline with a subhead and actions.** Justification: the client chose "vary across the 3 variations", and the research assigns centered spotlight to this style (Robinhood, TradingView). It differs from the template because it's an item sprite on a meso-gold disc, not a gradient blob; the "headline" is real data (the day's pick and its prices); and there's one button plus a text link, not two equal buttons.
