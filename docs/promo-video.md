# Promo video

A 64-second showcase of the dashboard for sending to friends (made 2026-11-04).

- `promo/maple-flips-promo.mp4`: 1920×1080, 60 fps, H.264 + AAC, 39 MB, with music
- `promo/maple-flips-promo-no-music.mp4`: the same video with no audio

## What's in it

1. **Intro card:** a pixel maple leaf builds in, then "Maple Flips" steps up letter by letter over a dithered glow.
2. **Pixelize transition** into the site, then seven captioned scenes:
   - top pick: hovering the plate, switching picks
   - category tabs
   - fresh steals
   - best flips: hovering the cards, starring a favourite
   - item workbench: the plate morphs open on SP Reset Scroll, with the charts and the 24h/7d switch
   - rising and live deals
   - search: "hair" → Mystery Hair Coupon
3. **Outro card:** "Buy low. List smart." with the maplestory.market credit and the Nexon non-affiliation line.

The URL and the password are deliberately left off the video. The compliance open item (asking the maplestory.market admin before inviting friends) still applies; see [compliance](compliance.md#risks).

## How it was made (no API requests)

Everything runs against `design/fixture_server.py`, so no maplestory.market requests are made.

- **Freshness:** the recorder rewrites `/api/market`'s `fetched_at` to 12 minutes ago, so the stale-data notice doesn't show.
- **Workbench items:** the item views use items that have their own fixtures (`5051001`, `5150000`), so no "Sample data" badge shows.

Scripts are in `promo/src/`:

- `lib.js`: headless Chrome at 1440×810 @2x.
  - Everything is slowed 5× (GSAP through the page's `?slowmo`, CSS through CDP `Animation.setPlaybackRate`) and captured with the CDP screencast.
  - Frames are timestamped, so the result plays back at a smooth 60 fps.
  - Scrolls run 3× slower again and are marked as "warp" spans that `clips.py` compresses back.
  - The pixel glove is drawn as an overlay, because the screencast doesn't capture the OS cursor.
- `site.js`: the seven site scenes (`node site.js [scene…]`).
- `cards.html`, `cards.js`: the intro and outro cards.
- `captions.js`: the caption overlays, with fonts embedded as data URLs.
- `clips.py`: turns the frames into constant 60 fps clips.
- `compose.py`: trims each clip, slides in the captions and joins the clips with `xfade` transitions (pixelize, fade, slide up/down). It then mixes in the music, loudness-normalized to about −17 LUFS.
- `music.py`: an original chiptune bed synthesized with numpy (D major, 118 BPM). There's no licensed audio.

To rebuild:

1. Run `npm i playwright@1.56.1` in `promo/src`. It uses the cached Chrome for Testing in `~/Library/Caches/ms-playwright/chromium-1234`.
2. Start `python3 design/fixture_server.py 8799` from the repo root.
3. Run `node site.js && node cards.js && node captions.js && python3 clips.py && python3 compose.py`.

The frames take a few GB in `promo/src/frames/`, and you can delete them afterwards. `promo/` is in `.vercelignore`.
