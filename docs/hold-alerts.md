# Hold alerts (Telegram)

Buy ideas for holding (days to weeks), pushed to Telegram. Built 2026-12-07 from the findings in [investing-research.md](investing-research.md). Buy ideas only: it doesn't track what you bought or tell you when to sell (owner's choice, 2026-12-07).

## How it runs

- **Job:** `api/hold-alerts.mjs`, a private Vercel function on the static schedule `hold-alerts` (`vercel.json`), at 03:20, 09:20, 15:20 and 21:20 UTC (up to 15 min of jitter on Hobby). Only Vercel's scheduler can call it. It isn't retried if it fails; the next run is 6 hours later.
- **API cost:** 2 requests a run (`/api/market/overview`, `/api/prices`), 0.33 an hour. With the dashboard's ~5.3 that stays under the key's 6. On a 429 or any fetch error the run is skipped.
- **History:** each run saves a compact snapshot (~47 KB, every priced item: median sold, sales, units/day, listings, p25 ask, cash flag) to the private Blob store `maple-flips-history` as `snapshots/<unix time>.json`. The job reads the last 8 days. This is the long-term price history the API itself doesn't keep (it has 35 days, one request per item). The first snapshot (2026-12-07 21:07 UTC) was seeded from the research fetch.
- **State:** `state/sent.json` (what was sent when, plus the last execution id to skip duplicate deliveries) and `state/names.json` (item names from maplestory.io, refreshed weekly).
- **Hold ideas page:** each run also saves `state/board.json` (`alerts/board.mjs`): the ranked ideas from `alerts/theses.mjs` (reasoning, evidence, risks, catalyst date, horizon) with live numbers for their items (price, cheapest asks, sold/day, days of stock, change since Oct 30 from `alerts/baseline-2026-10-30.json`, change this week, a sparkline of saved snapshots), the top pick from each idea, the NX gauge, the latest dips and risers, and the categories to avoid. `api/holds.mjs` serves it at `/api/holds` (behind the site password, no API requests) to the dashboard's `#/holds` page (`web/src/ui/holds.ts`). Local preview: `node design/make_holds_fixture.mjs`, then the fixture server serves it.
- **Logic:** `alerts/signals.mjs`, pure functions with tests in `tests/hold-alerts.test.mjs` (`node --test tests/hold-alerts.test.mjs`). Dated events: `alerts/events.mjs`.

## Signals

Only NX goods (cash flag, 5xxxxxx items, Mystery Palette Exchange Coupon) and scrolls (204xxxx), the categories that rose from Oct 30 to Dec 7. Every item must have at least 5 sales and 5 units a day.

| Signal | Fires when | Needs history |
|---|---|---|
| 📅 Coming up | A dated event in `alerts/events.mjs` is within its `remindDays`, with current prices of its items | none |
| 💱 NX vs mesos | The Mystery Fashion Crate's median moved 10%+ against its price 5 to 8 days ago. Up: NX holds still rising. Down: they're losing value | 5 days |
| 📉 Dip | Median sold is 20%+ under its usual (median of the medians 1 to 7 days ago, at least 4 snapshots), and the cheapest quarter of asks is 10%+ under usual, so you can actually buy low | ~2 days |
| 📈 Rising | Median sold is 15%+ above its price 2 to 4 days ago, with under 2 days of stock listed | 2.5 days |

The same item and signal isn't sent again for 72 hours (events: once per day left), and each kind is capped at the 8 strongest. A message is only sent when something new fires. Nothing is marked as sent until Telegram accepts it, so nothing is lost while Telegram isn't set up.

All thresholds are starting guesses in `RULES` (`alerts/signals.mjs`). Once a few weeks of snapshots exist, check which signals would have paid off and tune them.

## Setup

1. In Telegram, message **@BotFather**, send `/newbot`, and pick a name. It replies with a token.
2. Open your new bot and send it any message.
3. Open `https://api.telegram.org/bot<token>/getUpdates` and copy `"chat":{"id": ...}`.
4. Add both to Vercel (production) and redeploy:
   ```
   printf '<token>' | vercel env add TELEGRAM_BOT_TOKEN production
   printf '<chat id>' | vercel env add TELEGRAM_CHAT_ID production
   vercel deploy --prod
   ```
5. Test: `vercel schedules invoke hold-alerts`, then `vercel schedules executions list hold-alerts`.

Optional: `MM_REF` (your maplestory.market `?ref=` code) is added to item links when set.

## Known data issues

- **Sales stopped updating after the Dec 9 patch (seen 2026-12-10).** From the 2026-12-09 15:27 UTC snapshot on, `sales` stays the same or falls and `day_units` drops toward 0 (the market's total went from about 500k on Dec 9 to 3k on Dec 10 15:27). Listings and asks still change. It looks like maplestory.market has recorded no new sales since the patch maintenance, and the rolling 24-hour window is emptying. Until sales come back, "median sold" is frozen at its pre-patch value, so the Dip and Rising signals can't fire on real trades, and "days of stock" comes out huge or missing. Check `day_units` in the newest snapshot before trusting a signal.

## Keeping it current

- **Ideas:** edit `alerts/theses.mjs` (text, item ids, order = rank) when a crate rotates, a patch lands, or an idea stops working, then redeploy.
- **Events:** add each announced patch or crate rotation to `alerts/events.mjs` with its date and the items it affects, then redeploy. The current list: Dec 9 patch (one-handed blunt weapon scrolls), Dec 16 winter crate rotation (its busiest cosmetics).
- **Debug:** `vercel schedules executions list hold-alerts --since 7d`, and the function logs (`vercel logs`) print a summary line per run, or the whole message when Telegram isn't set.
