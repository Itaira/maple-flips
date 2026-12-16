// Shared recorder: headless Chrome at 1440x810 @2x, everything slowed SLOW× (GSAP via ?slowmo, CSS via CDP),
// frames captured with the CDP screencast and stamped, so assemble.py can speed them back up to smooth 60 fps.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const EXE = process.env.HOME + '/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing';
const SLOW = 5;
const W = 1440, H = 810, DSF = 2;
const OUT = path.join(__dirname, 'frames');

const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

async function setup({ market = true } = {}) {
  const browser = await chromium.launch({ executablePath: EXE, args: ['--force-color-profile=srgb', '--hide-scrollbars'] });
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: DSF, colorScheme: 'dark' });
  if (market) {
    // Fixtures are days old; make them look 12 minutes fresh for the video (no real API requests are made).
    await page.route('**/api/market', async r => {
      const res = await r.fetch(); const j = await res.json();
      j.fetched_at = Date.now() / 1000 - 720;
      r.fulfill({ json: j });
    });
  }
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Animation.enable');
  const R = {
    browser, page, cdp, mouse: { x: W + 40, y: H * 0.8 },
    async slowAnimations() { await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 / SLOW }); },
    async hold(ms) { await page.waitForTimeout(ms * SLOW); },
    async cursor() {
      // Headless captures don't include the OS cursor, so draw the site's own pixel glove as an overlay.
      await page.evaluate(({ x, y }) => {
        if (document.getElementById('__cur')) return;
        const v = getComputedStyle(document.documentElement).getPropertyValue('--glove') || '';
        const vp = getComputedStyle(document.documentElement).getPropertyValue('--glove-press') || '';
        const pick = s => { const m = [...s.matchAll(/url\("([^"]+)"\)/g)]; return m.length ? m[m.length - 1][1] : ''; };
        const c = document.createElement('div');
        c.id = '__cur';
        c.dataset.up = pick(v); c.dataset.down = pick(vp);
        Object.assign(c.style, {
          position: 'fixed', left: '0', top: '0', width: '36px', height: '39px', zIndex: 2147483647, pointerEvents: 'none',
          backgroundImage: `url("${c.dataset.up}")`, backgroundSize: '100% 100%', imageRendering: 'pixelated',
          transform: `translate(${x - 3}px, ${y - 1.5}px)`, filter: 'drop-shadow(0 2px 3px rgba(0,0,0,.45))',
        });
        document.documentElement.appendChild(c);
        addEventListener('mousemove', e => { c.style.transform = `translate(${e.clientX - 3}px, ${e.clientY - 1.5}px)`; }, true);
        addEventListener('mousedown', () => { c.style.backgroundImage = `url("${c.dataset.down}")`; }, true);
        addEventListener('mouseup', () => { c.style.backgroundImage = `url("${c.dataset.up}")`; }, true);
      }, R.mouse);
    },
    async move(x, y, ms = 700) {
      const { x: x0, y: y0 } = R.mouse;
      const steps = Math.max(2, Math.round(ms / 16));
      // A slight arc reads as a hand, not a robot.
      const bend = Math.min(60, Math.hypot(x - x0, y - y0) * 0.08);
      for (let i = 1; i <= steps; i++) {
        const t = ease(i / steps), arc = Math.sin(Math.PI * t) * bend;
        await page.mouse.move(x0 + (x - x0) * t, y0 + (y - y0) * t - arc);
        await page.waitForTimeout(16 * SLOW);
      }
      R.mouse = { x, y };
    },
    async box(sel) {
      const loc = typeof sel === 'string' ? page.locator(sel).first() : sel;
      const b = await loc.boundingBox({ timeout: 5000 });
      if (!b) throw new Error('no box for ' + sel);
      return b;
    },
    async moveTo(sel, ms = 700, fx = 0.5, fy = 0.5) {
      const b = await R.box(sel);
      await R.move(b.x + b.width * fx, b.y + b.height * fy, ms);
    },
    async click(sel, ms = 700, fx = 0.5, fy = 0.5) {
      if (sel) await R.moveTo(sel, ms, fx, fy);
      await page.mouse.down(); await R.hold(90); await page.mouse.up();
    },
    // Scrolling repaints the whole 2x page, so capture slows down; record it WARP× slower still and
    // mark the span so clips.py compresses it back (keeps scrolls at 60+ fps).
    warps: [],
    async scroll(y, ms = 1400, warp = 3) {
      const y0 = await page.evaluate(() => scrollY);
      const steps = Math.max(2, Math.round(ms / 16));
      const t0 = Date.now() / 1000;
      for (let i = 1; i <= steps; i++) {
        await page.evaluate(v => scrollTo(0, v), y0 + (y - y0) * ease(i / steps));
        await page.waitForTimeout(16 * SLOW * warp);
      }
      R.warps.push([t0, Date.now() / 1000, warp]);
    },
    async scrollEl(sel, dy, ms = 1200) {
      const y0 = await page.evaluate(s => document.querySelector(s).scrollTop, sel);
      const steps = Math.max(2, Math.round(ms / 16));
      for (let i = 1; i <= steps; i++) {
        await page.evaluate(([s, v]) => { document.querySelector(s).scrollTop = v; }, [sel, y0 + dy * ease(i / steps)]);
        await page.waitForTimeout(16 * SLOW);
      }
    },
    async type(text, perChar = 110) {
      for (const ch of text) { await page.keyboard.type(ch); await R.hold(perChar); }
    },
    // Screencast one scene into frames/<name>/ with a timestamp index.
    async record(name, fn) {
      const dir = path.join(OUT, name);
      fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
      const index = []; let n = 0; const writes = []; R.warps = [];
      const onFrame = async f => {
        const file = String(n++).padStart(6, '0') + '.jpg';
        index.push([file, f.metadata.timestamp]);
        writes.push(fs.promises.writeFile(path.join(dir, file), Buffer.from(f.data, 'base64')));
        cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
      };
      cdp.on('Page.screencastFrame', onFrame);
      await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 94, maxWidth: W * DSF, maxHeight: H * DSF, everyNthFrame: 1 });
      const t0 = Date.now() / 1000;
      await fn();
      const t1 = Date.now() / 1000;
      await cdp.send('Page.stopScreencast');
      cdp.off('Page.screencastFrame', onFrame);
      await Promise.all(writes);
      fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify({ slow: SLOW, start: t0, end: t1, frames: index, warps: R.warps }));
      const real = t1 - t0;
      const wreal = R.warps.reduce((a, [s, e, k]) => a + (e - s) * (1 - 1 / k), 0);
      console.log(`${name}: ${n} frames, ${((real - wreal) / SLOW).toFixed(2)} s of video`);
    },
  };
  return R;
}

module.exports = { setup, SLOW, W, H };
