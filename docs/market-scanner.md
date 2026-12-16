# Market scanner

Finds items worth flipping from the official [maplestory.market API](https://maplestory.market/docs/api), one category at a time.

## Setup

1. Log in at https://maplestory.market and open the [Account page](https://maplestory.market/account).
2. Ask for an API key (a suggested request is below). Asking for one accepts the [API terms](https://maplestory.market/docs/api/terms). An admin reviews each request.
3. Copy `.env.example` to `.env` and paste the key into `MM_API_KEY`. If the key's limit is higher than 6, set `MM_RATE_LIMIT` to match.
4. Run `python3 -m flipbot status`.

Suggested request:

> A personal tool that scans the market once an hour and ranks items worth flipping for me. It runs on my own computer and nothing is published. It makes 4 requests per scan, plus a few item lookups. 10 requests per hour would be plenty.

## Use

Double-click `Maple Flips.command`, or run `python3 -m flipbot app`, to open the dashboard at http://127.0.0.1:8765. See [dashboard](dashboard.md).

For a text report instead:

```
python3 -m flipbot scan cash
python3 -m flipbot watch scrolls
```

Categories: `cash` (`nx`), `scrolls`, `use`, `ammo`, `etc`, `weapons`, `equips`, `other`, `all`. Reports are saved in `reports/`.

## How it works

Each scan makes four requests (`/api/items`, `/api/prices`, `/api/market/overview`, `/api/deals`), reuses them for 55 minutes because the site rescans stores about hourly, and stores a snapshot in `data/market.sqlite3`. The client tracks requests across runs, never goes over `MM_RATE_LIMIT`, and obeys `Retry-After` on a 429.

Item names come from maplestory.io's `MCW/1` data, the same version the site uses, cached for a week. Without them, reports show item numbers.

## Scoring

- **List at:** the lowest of the 3-day average sale, 3-day median sale and 24-hour median sale, so a few big sales can't inflate it.
- **Profit each:** list price × 0.97 (3% Free Market fee) − cheapest listing.
- **Est. profit/day:** profit each × units sold per day × 20%, the share one flipper is assumed to win. Falling items count half.
- **Flips must have:** at least 3 units sold per day and an established price from at least 5 real sales.

| Signal | Meaning |
|---|---|
| `underpriced` | Cheapest listing is at 80% or less of the established price |
| `wide spread` | At least 10% return after the fee |
| `tight supply` | Less than 1 day of stock at the current sales rate |
| `oversupplied` | More than 7 days of stock |
| `rising` / `falling` | Price moved at least 10% over the site's window, or over 24 hours in local snapshots |
| `low confidence` | Fewer than 5 samples, or based on asking prices only |

These thresholds are starting assumptions and have not been tested against real outcomes. Tune them in `flipbot/analyze.py`.

## Fresh steals

Recent listings on busy items, furthest below their usual price. Built from `/api/deals` and `/api/prices`. In `scan` reports and the local app they come with each scan at no extra cost. The hosted dashboard gets them from an hourly feed (`/api/steals`, 2 requests an hour; see [dashboard](dashboard.md#hosted-setup)).

- **Recent:** listed in the last 6 hours, measured from when the deals were fetched.
- **Busy:** at least 10 units sold per day across at least 5 sales, and 10 sales behind the average.
- **Usual:** the lowest of the average sale, the median sale and the 25th-percentile asking price. The asking price matters: Lemons on 2026-11-02 had a 1,960 average from a few big sales while dozens of sellers listed them at 150-200, so the average alone called them 92% off.
- **Flip:** usual × 0.97 − the listing's price. One row per item: its cheapest recent listing, with that seller's units at that price. Rows under 1,000 mesos of total flip are left out.
- Sorted by how far the price is under usual. Weapons and armor are left out because their prices mix rolls.
- **No small cap:** up to 100 per category (`STEAL_LIMIT`). It was 15 until 2026-11-04, which hid most of them: on 2026-11-02, 89 listings qualified across All, 38 of them from the last hour.
- **Dashboard vs. See all:** the dashboard shows those listed in the last hour by the clock, and See all shows the full 6 hours.

The column names echo maplestory.watch's "flip" and "vs avg", but nothing here reads that site.

## Flip chance

Finds rising items and scores them, one item at a time because sold prices by channel cost a request per item.

- **Rising:** the later half of the week's daily medians is at least 10% above the earlier half. Needs at least 4 days with 3 or more units sold, and 3 units sold per day. Weapons and armor are left out because their prices mix rolls.
- **Flip chance:** share of visible sales above break-even on the cheapest listing (price × 0.97 > buy) × turnover (units sold per day ÷ (units sold per day + units for sale)). Needs 5 sales and an open listing. Visible sold listings aren't used for turnover because they swing: one item went from 364 to 15 within 2.5 hours, for reasons the API doesn't explain.
- **Buy on:** the channel and room of the cheapest listing.
- **Sell on:** the highest-median channel above the usual price, with at least 3 sales from at least 2 sellers, and no seller above 60% of them. Otherwise none is named.

Why the seller rule: in a test of 5 items on 2026-10-31, the two clearest channel gaps came mostly from one seller. Asking prices weren't used because they include junk like 5,000,005 on a 15-meso item. `/api/listings` covers the market in one request but has no sold prices and is 39 MB.

Visible sales cover only the last few hours, so a named channel may not stay high and can still be chance. The score ranks items and hasn't been checked against real flips.

## Known limits

- **History:** `/api/items/{id}/history` covers at most the last 35 days (hourly buckets, one request per item). Older `since` values get a 400.

- **Response format:** field names were checked against the live API on 2026-10-30. If they change, the report shows a warning and saves no snapshot.
- **NX equips:** the NX marker comes from `/api/market/overview`, not `/api/items`. Coupons, pets and other 5xxxxxx items count as `cash` by item number.
- Sales are inferred by the site from hourly store scans, so they can be late or incomplete. The cheapest listing may be gone.
- Weapons and armor prices span different rolls, so treat those results as rough. They are left out of `all` unless `--include-equips` is passed.

## Data rules

The key stays in `.env`, which is git-ignored. Don't resell the data or republish it in bulk, and if reports are shown to anyone else, keep the credit link and add the key's `?ref=` code.
