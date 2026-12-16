# Direction A · Quiet Terminal

**Target feeling:** calm, precise, in control.

**Why:** the client asked for *"smartly organised, comfortable to use"*. The research gap is comfort at half-width next to the game. Linear's grey-level hierarchy and master-detail layout, Raycast's command palette and poe.ninja's persistent categories all serve repeated, fast sessions. Psychology: *spatial memory* (nothing moves between categories) and *recognition over recall* (route and signals spelled out).

**Concept line:** a quiet instrument panel where the only light in the room is the next good flip.

## Hero layout: data-first (no hero)
```
┌ ☘ Maple Flips  [NX ▾]  [⌘K  Find an item…]   ● Updated 2h ago ┐
│ Pick ▸ Founder's Crate  31,818 → 40,000  +6,982 ea │ 640/day │ Busiest 8pm │ 168 flips │
├──────────── list (views) ─────────────┬──── detail pane ──────────┤
│ [Best flips][Steals][Rising][Deals][Watch]  │ [icon] Founder's Mystery…   │
│ ▪ Item  buy → list   +profit  /day  ⟋    │ ROUTE  Ch 39 · FM 7 · seller │
│ ▪ Item  …                               │ buy 31,818 → list 40,000     │
│ ▪ Item  …   (j/k to move, Enter)        │ charts · rooms · channels    │
└───────────────────────────────────────┴─────────────────────────────┘
```
- At ≥1100 px the list and a persistent detail pane sit side by side, and the detail shows the top pick until a row is chosen. Below 1100 px the detail becomes a right sheet; below 700 px, a full-height bottom sheet.
- **Views, not one long scroll.** A segmented control switches Best flips / Fresh steals / Rising / Live deals / Watch (keys 1–5). The top pick and market pulse sit in one slim strip under the command bar.

## Motion: level 3 (Expressive), snappy · GSAP (Flip) + View Transitions API
1. **Row → detail continuity** (Linear, Mercury). Selecting a row morphs its icon and name into the detail header (`view-transition-name`), 240 ms `expo.out`.
2. **Animated reorder** (Linear's live list). Sort, filter, Hide falling and category changes FLIP-glide the rows (GSAP Flip, 280 ms, stagger 12 ms, capped at 30 rows; the rest snap).
3. **Number roll** (Polymarket). Pulse-strip values and detail figures tween on change (400 ms), always `tabular-nums`.
4. **Light-source hover** (Raycast). A soft maple-red radial light follows the pointer across the list surface and panel borders, via CSS vars on pointermove, rAF-throttled.
5. **Command palette** (Raycast). ⌘K or "/" opens an item search across all categories. It scales in from 0.98 with a 160 ms fade, results stagger in, and Enter opens the item.
6. **Route line (signature).** When the detail opens, a 1 px maple-light line draws (stroke-dashoffset, 500 ms) through the route chips Ch → FM room → seller → List at.

**Reduced motion:** no morph, reorder or line draw; instant state changes and plain 120 ms opacity fades. The pointer light becomes a static border highlight, and numbers update without tweening.

## Levers
- **Motion:** 160–280 ms, `expo.out`, no bounce.
- **Density:** high but calm. 44 px rows, 13–14 px data, generous gutters, a max of 6 visible columns (the rest move to the detail).
- **Shape:** 6 px radius, hairline 1 px dividers, no card shadows.
- **Color:** near-monochrome graphite; maple red only as light (focus ring, pointer light, selected view, route line).
- **Type:** grotesk at 400/500, tight tracking on large numbers, mono for metadata.
- **Rhythm:** a strict 8 px grid; the split panes are asymmetric (≈ 62 / 38).
- **Imagery:** item sprites at 2× pixelated on a 28 px tile, nothing else.
- **Voice:** terse, numeric ("Buy 31,818 · Ch 39 · FM 7").

## Type
- **Schibsted Grotesk** (UI and display) + **Geist Mono** (numbers and metadata), both from Fontsource and bundled. A display weight at 500 for the pick price, 28–40 px.

## Palette (dark only, with contrast on `--bg`)
| Token | Hex | Use | Contrast (computed, WCAG 2) |
|---|---|---|---|
| `--bg` | #0b0c0e | page | — |
| `--surface` | #121418 | panes | — |
| `--raise` | #191c22 | hover/selected row | — |
| `--line` | #22262e | hairlines | — |
| `--text` | #eceef1 | primary | 16.8:1 |
| `--muted` | #8b929d | secondary | 6.2:1 (5.9:1 on `--surface`) |
| `--faint` | #5d636d | captions (≥14 px only) | 3.2:1 (large or decorative only) |
| `--maple` | #ff5a36 | light / focus / selection | 6.3:1 |
| `--up` | #3fd69a | rising / good signal | 10.5:1 |
| `--down` | #ff7d8c | falling / bad signal (pinker than maple, always with ▼ or − sign) | 8.0:1 |

## Signature moment
The **route line** draws through *Ch 39 → FM 7 → KrAzY → List at 40,000* in the detail pane. It answers the research gap ("what do I do next?") in one gesture.

## Borrowed from research
Linear (grey hierarchy, master-detail, mono captions), Raycast (⌘K, pointer light, keycaps for shortcuts), poe.ninja (persistent categories, sparkline + % in one cell), TradingView (pulse strip of key figures).

## Deliberately avoiding
Glow blobs and glassmorphism, a giant hero headline, uppercase eyebrows above every block, neon green/red tables, Inter as display, carousels.

## Anti-generic audit (brief stage)
- No tells kept. There's no hero headline, eyebrow, glow blob or card grid; the type is Schibsted Grotesk, not Inter.
