# Maple Flips

A market scanner and alert bot for MapleStory Classic's in-game economy. Every hour it reads the player market, works out which items can be bought below their typical sale price and resold at a profit, and shows the results on a dashboard. A scheduled job watches the whole market for longer-term buy ideas and sends them to Telegram.

It's a data project in a fun setting: noisy prices, thin markets, fees, and a few big sales that can distort everything.

<p align="center">
  <img src=".github/readme/dashboard.jpg" alt="Dashboard: today's top pick with buy and sell prices, market pulse and favourites" width="100%">
</p>

## What it does

- **Best flips.** Every item ranked by estimated profit per day, with the buy price, the list price, units sold per day and days of stock left.
- **Fresh steals.** Listings that went up in the last few hours well under the usual price.
- **Item sheet.** Hourly price history, sales by hour of day, and the best room, channel and time to sell.
- **Rising, watch and favourites lists.**
- **Hold alerts on Telegram.** Four times a day, a Vercel scheduled function snapshots the whole market to Blob storage and compares it with past snapshots. It sends buy ideas for dips, thinly stocked risers and moves between the two in-game currencies, plus reminders before game patches and crate rotations. An idea isn't repeated for 72 hours, and a message goes out only when something new fires.

<p align="center">
  <img src=".github/readme/flips.jpg" alt="Best flips: items ranked by estimated profit per day" width="100%">
</p>

<p align="center">
  <img src=".github/readme/item.jpg" alt="Item sheet: hourly price chart, best place and time to sell" width="100%">
</p>

## The scoring

The interesting part is not trusting the raw numbers:

- **List price** is the lowest of the 3-day average sale, the 3-day median sale and the 24-hour median sale, so a handful of large sales can't inflate it.
- **Profit per item** is the list price minus the 3% market fee, minus the cheapest current listing.
- **Profit per day** is profit per item × units sold per day × 20%. The 20% is the share of sales one flipper can realistically win, and falling items count half.
- **Minimum evidence.** An item needs at least 3 units sold a day and at least 5 real sales behind its price before it can be listed as a flip.

The research behind the hold alerts, including what drove prices over six weeks and how a patch shifted them, is written up in [docs/investing-research.md](docs/investing-research.md).

## How it's built

- **Scanner (Python).** `flipbot` makes four API calls per scan, caches them for 55 minutes (the data source itself refreshes about hourly), stores snapshots in SQLite, and has both a text CLI and a local web server.
- **Hosted version (Vercel).** A Python function serves the dashboard API, and a Node function runs the scheduled alerts. Vercel Blob keeps the market history, and Edge Middleware puts the site behind a password.
- **Dashboard.** Designed to be dense and readable at the same time. Three visual directions were built and compared before one was picked. The chosen direction, "Pixel Atelier", draws on the game's pixel art without copying official assets. The fonts are self-hosted, and there are no trackers.
- **API etiquette.** The scanner stays well inside the API's rate limit, credits the data source on every page, and keeps the API key on the server.

## Tech

Python · SQLite · TypeScript + Vite (single-file build) · GSAP · Vercel (Functions, Schedules, Blob, Edge Middleware) · Node.js · Telegram Bot API · unittest

## Run it

```bash
cp .env.example .env          # add your maplestory.market API key
python3 -m flipbot status
python3 -m flipbot app        # dashboard at http://127.0.0.1:8765
python3 -m flipbot scan cash  # text report for one category
python3 -m unittest discover tests
```

<sub>Prices from [maplestory.market](https://maplestory.market). Maple Flips is an unofficial fan tool, not affiliated with or endorsed by Nexon. MapleStory, item names and item art are trademarks and copyright of NEXON. It's about trading for in-game currency only.</sub>
