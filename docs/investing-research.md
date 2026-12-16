# Buy-and-hold research (2026-12-07)

What moves prices in MapleStory Classic World, and which holds the data supports. Flips (buy and relist within hours) are covered by the [market scanner](market-scanner.md); this page is about holding for days or weeks.

## Sources

- **Our own data:** the full-market snapshot in `data/market.sqlite3` from 2026-10-30 17:05 UTC, compared with `/api/prices` and `/api/market/overview` fetched 2026-12-07 21:07 UTC (archived in `data/history/`). Prices are the API's `reference` price (mostly the average sale) on both dates, so the comparison is like for like, but single items can be skewed by one big sale. Category medians are robust to that.
- **Game and economy research:** a web search on 2026-12-07. Nothing reads maplestory.watch. Main sources: [MeowDB/NiaDB](https://meowdb.com/msclassic/free-market) (player-reported price indexes, Oct 7 = 100), its [roadmap](https://meowdb.com/msclassic/news/classic-world-roadmap-maplestory-fest-2026) and [December preview](https://meowdb.com/msclassic/news/december-update-hearth-and-hollow-preview) pages, and Nexon's [Hearth and Hollow preview](https://www.nexon.com/maplestory/news/update/49181/hearth-and-hollow-update-preview). Market commentary from u4n.com and iggm.com is used only where marked, because those sites sell mesos.

## The game

Nexon's MapleStory Classic World: Founders Access opened 2026-10-06, the free launch was 2026-10-21. The economy is about 7 weeks old.

- **Cash shop:** mainly the Mystery Fashion Crate (3,500 NX, or 11 for 35,000 NX). It gives one random permanent cosmetic from about 50, which can be traded until equipped. Each crate's contents are sold for about 2 weeks, then rotated out. Past rotations ended on Nov 4, Nov 18 and Dec 2. **The current winter crate runs Dec 2 to Dec 16.**
- **Trading:** 3% store fee. Cash items are reported (by third-party sites, not an official notice) to be trade-locked for 96 hours after an account's first NX purchase.
- **Cadence:** content patches every 2 to 4 weeks on Tuesday or Wednesday maintenance; cash shop changes every 1 to 2 weeks.
- **Next patch, Dec 9 ("Hearth and Hollow"):** guilds (500k mesos to create), a level 41+ party quest that drops scrolls and unique gear, the King Clang field boss, new one-handed blunt weapons (Manhole Cover, Iron Truncheon, Spiked Mace), Christmas and New Year events, Winter Boxes that drop Sky, Aqua and Silver Snowboards, and job balancing (details not published).
- **Later, undated:** Ossyria, 3rd job (test server "early 2027"), the first raid boss.

## What moved, Oct 30 → Dec 7

Median change in reference price, items with at least 3 units sold a day on both dates:

| Category | Items | Median change | Share that rose |
|---|---|---|---|
| Cash / NX | 63 | **+268%** | 100% |
| Scrolls | 94 | **+112%** | 89% |
| Ammo | 8 | +154% | 62% |
| Monster drops | 46 | +5% | 59% |
| Potions and other use items | 23 | 0% | 48% |
| Ores and crafting | 45 | -4% | 49% |
| Armor and accessories | 101 | -13% | 44% |
| Weapons | 31 | -16% | 35% |

NiaDB's indexes tell the same story: cosmetics went from 171.8 (Oct 27) to 591.6 (Dec 6), while weapons, armor, potions and commodities kept falling.

**Market activity is down.** On Oct 30, the site saw 9,135 stores and 73,084 listings in a day. On Dec 7 it saw 4,561 stores and 33,787 listings, but listed value was 7.1 billion mesos against 2.9 billion. The site's overview only has data from Dec 6 17:00 UTC, so it may have had a gap in its scanning; the 24-hour "previous" comparison isn't usable today.

## What drives it

1. **Mesos are losing value against NX.** The Mystery Fashion Crate went from about 28k to 120k mesos (+327%). Its NX price didn't change, so it now takes about 4 times as many mesos to buy the same NX value. Every cash item rides on this.
2. **Rotated cosmetics only kept pace.** Cosmetics from the first crate, which was in the shop on Oct 30, rose a median 268%, a bit less than the crate itself. Holding them was as good as holding crates, and far better than holding mesos. They didn't beat NX.
3. **Things made by playing get cheaper.** Gear, potions and materials keep dropping as more players farm them. Scrolls are the exception because using one destroys it.
4. **Events and patches move specific items** (from u4n.com, a meso seller, around the Nov 18 patch):
   - Scrolls for weapon types the patch made relevant rose 31% to 50%. The rises started before the patch.
   - Inputs for new crafting recipes rose 37% to 48%.
   - Glove Crit scrolls fell 44% once a craftable 100% version appeared.
   - Crates rose about 47% ahead of their Dec 2 removal.

## Hold ideas, ranked by evidence

These are hypotheses with one comparison behind them, not tested strategies. Sizes and exits are up to you.

1. **NX goods as a store of value (strongest).** Every busy cash item rose for 38 days. The busiest ways to hold NX on Dec 7:
   - Mystery Palette Exchange Coupon: 150 a day at about 400k
   - Mystery Fashion Crate: about 96 units a day at 120k
   - Selective 5-slot Coupon: 66 a day at 170k

   This bet fails if mesos stop weakening against NX. Watch the crate's price.
2. **Winter crate cosmetics into the Dec 16 rotation.** Items from the current crate trade at 80k to 100k each, for example:
   - Black Snowboard Overall (16 a day)
   - Big Kimono (15)
   - Ramling Slippers (21, at 130k)
   - Ramling Fur Glove (10)
   - Sky Blue Padded Coat (9)

   Items from older crates (Bunny Earmuffs, Bunny Ears) trade around 200k. Past crates rose into their removal. Supply is highest while the crate is in the shop, so the buying window is now through Dec 16. The risk is that Nexon brings the crate back. The new Winter Box snowboards (Sky, Aqua, Silver) are event drops, so they'll be cheapest while the event runs and are a candidate after it ends.
3. **Scrolls with thin stock.** Several have under a day of stock at today's sales rate:
   - Hat HP Intermediate: 56 a day at 22k, 0.5 days of stock
   - Topwear HP Intermediate: 91 a day at 20k
   - Pet Equip Jump Intermediate: 71 a day at 52k

   The Dec 9 party quest drops scrolls, which could push mid-level scroll prices down. Weigh that before holding through the patch.
4. **Patch-driven scrolls (speculative).** The new one-handed blunt weapons arrive Dec 9. One-Handed Blunt Weapon Attack Intermediate trades about 6 a day at 31k (+105% since Oct 30); the Chaos version about 6 a day at 38k. Both markets are thin, so a few buys move them. They only pay off if the new maces are good.

**Avoid holding:** weapons, armor, potions, ammo and common materials. All of them are falling as the game makes more of them.

## Limits

- Two snapshots 38 days apart. A trend from two points can't tell a steady rise from a spike, and nothing here has been checked against real trades.
- The API keeps only 35 days of hourly history per item (`/api/items/{id}/history?since=` rejects anything older: "since must be unix seconds within the last 35 days"), at one request per item. The key allows 6 requests an hour and the hosted site already uses about 5.3, so a full-market history has to be built going forward from `/api/market/overview` and `/api/prices` (one request each, covering every item).
- Reference prices are averages, so one big sale can make a single item look like a 10x riser (Orange Whitebottom Boots: 3,446 → 645,996). Don't act on one item's change without checking its sale count and median.

## Post-patch update (2026-12-11)

From the 16 Blob snapshots (Dec 7 21:07 to Dec 11 09:27 UTC; sales resumed by Dec 10 21:27, see [hold alerts](hold-alerts.md#known-data-issues)). One day of post-patch sales, thin markets, so treat as early signs. Scripts used: ad hoc, not in the repo.

The v3.0.0 patch ([Nexon notes](https://www.nexon.com/maplestory/news/update/49578/december-update-hearth-and-hollow-patch-notes)) buffed warriors (one-handed sword, axe and blunt), bowmen and magicians, nerfed thieves (star recharge about 2x), and added the Manhole Cover shield (warrior and thief).

New candidates beyond the ranked ideas above:

1. **Warrior weapon-attack scrolls (buff).** Median sold, Dec 9 09:27 → Dec 11 09:27: 1H Axe Int 25k → 50k, 1H Axe Greater 3.5k → 6k, 1H Blunt Int 31k → 50k, 1H Sword Int 58k → 70k, 1H Sword Chaos 30k → 80k (3 a day), 2H Axe Int 220k → 294k, 2H Axe Greater 44k → 56k. Cheapest asks sit above the last sales for the axe scrolls (1H Axe Int p25 80k). Spear, polearm and 2H sword scrolls are flat.
2. **Bowman scrolls (buff).** Crossbow Attack Int 165k → 221k (p25 240k), Bow Attack Int 360k → 395k.
3. **Shield DEF Scroll Int** 190k → 233k, Skull Shield +88%, from the new shield.
4. **Rotated-out cosmetics.** Non-crate cash cosmetics (76 busy ones) rose a median 12% in 4 days while the crate stayed at 118k. Leaders: Beaded Cross Earrings, Fluffy Cat Hood, Blush, My Buddy Rex, Bunny Earmuffs, Tweed Headband.

Falling: Lesser-tier scrolls the new party quest drops (Gloves Attack Lesser 630k → 450k, Gloves Magic Attack Lesser 316k → 189k; Overall Armor Lesser STR/DEX/INT/LUK newly listed at 90k–143k). The NX gauge has been flat this week (crate 118k–120k).
