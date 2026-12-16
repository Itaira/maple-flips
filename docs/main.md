# Maple

Tools for MapleStory Classic trading.

## Current state

- [Market scanner](market-scanner.md): ranks items worth flipping using the maplestory.market API. Running against the live API since 2026-10-30. Its scoring thresholds are not yet tested against real flips.
- [Promo video](promo-video.md): 64 s 1080p60 showcase of the dashboard in `promo/` (2026-11-04), recorded from fixtures with no API requests.
- [Buy-and-hold research](investing-research.md): what drove prices from Oct 30 to Dec 7 (NX goods up, farmed goods down), the Dec 9 patch and Dec 16 crate rotation, and ranked hold ideas (2026-12-07), plus post-patch candidates (2026-12-11). Raw full-market responses are archived in `data/history/`.
- [Hold alerts](hold-alerts.md): a Vercel schedule every 6 hours saves a full-market snapshot to Blob and sends Telegram buy ideas (dips, thin-stock risers, NX-vs-mesos moves, patch and crate-rotation reminders) in NX goods and scrolls. Live and sending to Telegram (@MapleFlipsbot) since 2026-12-07. The same data drives the dashboard's **Hold ideas** page (`#/holds`): ranked ideas with the reasoning behind each expected rise and live item numbers.
- [Dashboard](dashboard.md): web app for those results, live and password-protected at https://maple-flips.vercel.app, with item icons, hourly prices, best places to sell and [fresh steals](market-scanner.md#fresh-steals) (added 2026-11-02).

## Redesign (live since 2026-11-04)

A new UI for the dashboard, built with the building-client-websites process. The pre-redesign code is kept in `old-site/` (see its README to restore).

| Phase | Output | State |
|---|---|---|
| 1 Discovery | [brief.md](brief.md) | done |
| 2 Market research | [research/inspiration.md](research/inspiration.md) | done |
| 3 Compliance | [compliance.md](compliance.md) | done |
| 4 Directions | [directions/](directions/) (a, b, c) | done |
| 5 Architecture | [architecture.md](architecture.md) | done |
| 6 Variations | `variants/{a,b,c}/` from [variant-brief.md](variant-brief.md) | done: C · Pixel Atelier chosen |
| 7 Full build | `web/` → `flipbot/static/index.html` ([web/README.md](../web/README.md)) | done |
| 8 Review | [review.md](review.md) | done, incl. production checks |
| 9 Handoff | this section | done |

**Open items:** the maplestory.market `?ref=` code (`MM_REF` in `web/src/config.ts` and `middleware.js`), and asking their admin before inviting friends ([compliance](compliance.md#risks)). To revert: `vercel rollback`, or restore `old-site/` (see its README).

Design data: `design/fixtures/` (from saved responses, no API requests), served by `python3 design/fixture_server.py`.

## Architecture

Python 3 standard library only, in `flipbot/`:

- `api.py`: keyed client with a persistent hourly budget
- `store.py`: SQLite request log, response cache and price snapshots
- `analyze.py`: joins API data, scores items and assigns signals
- `market.py`: fetches data and builds the dashboard's view of it
- `web.py`, `static/index.html`: the dashboard. The page is built from `web/` (Vite + TypeScript + GSAP), see [dashboard](dashboard.md#design)
- `cloud.py`, `api/index.py`, `middleware.js`: the hosted version on Vercel
- `report.py`, `catalog.py`, `cli.py`: text reports, item names and icons, and commands

Node, for the scheduled [hold alerts](hold-alerts.md): `api/hold-alerts.mjs` (job), `alerts/` (signals and dated events), history in the private Blob store `maple-flips-history`. Test with `node --test tests/hold-alerts.test.mjs`.

Run tests with `python3 -m unittest`.

## Key decisions

- Use maplestory.market's API with a key. maplestory.watch's terms ban automated access, so nothing here reads it.
- Rank by estimated profit per day rather than margin.
- Host privately for now: the API key was requested for a personal, unpublished tool.
- Let the CDN schedule updates, so visits can't spend API requests and no database or cron job is needed.
- Hold alerts use 2 requests every 6 hours and keep their own history in Blob, because the API keeps only 35 days per item (2026-12-07).
- Stay at the key's 6 requests per hour: market updates every 3 hours, fresh steals every hour (2 requests), and an open page scans one rising item every 30 minutes for [flip chance](market-scanner.md#flip-chance).

## GitHub (2026-12-17)

Put under git and uploaded as `Itaira/maple-flips`. `.gitignore` keeps out `data/`, `reports/`, `design/fixtures/` (API data must not be republished, see [compliance](compliance.md)), `variants/` and the promo MP4s. `README.md` is the portfolio page, with screenshots from `web/preview/` in `.github/readme/`.
