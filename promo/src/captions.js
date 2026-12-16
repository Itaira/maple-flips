// Renders lower-third captions as transparent 1920x1080 PNGs in captions/<scene>.png.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const EXE = process.env.HOME + '/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing';
const NMD = '/Users/itai/claude-projects/maple/web/node_modules/@fontsource-variable';
const font = f => 'data:font/woff2;base64,' + fs.readFileSync(NMD + f).toString('base64');
const PIX = font('/pixelify-sans/files/pixelify-sans-latin-wght-normal.woff2'), FIG = font('/figtree/files/figtree-latin-wght-normal.woff2');

const CAPS = {
  hero: ['Top pick', 'The best flip right now, at a glance', 'Buy price, sell price and profit, with runners-up on the stack.'],
  tabs: ['Every category', 'NX, scrolls, use, equips and more', 'One tap and the whole board re-ranks.'],
  steals: ['Fresh steals', 'Listed in the last hour, far under value', 'With the channel, room and seller to find them.'],
  flips: ['Best flips', 'Ranked by profit per day, not just margin', 'Star the ones you like to keep them handy.'],
  workbench: ['Item workbench', 'Where and when to sell', 'Best room, channel and hour, plus hourly price charts.'],
  more: ['Rising & live deals', 'Catch items on the way up', 'And listings going for less than usual.'],
  search: ['Find anything', 'Search the whole market', 'Jump straight to any item.'],
};

const html = ([eyebrow, title, sub], n) => `<!doctype html><html><head><style>
@font-face { font-family: P; font-weight: 400 700; src: url("${PIX}"); }
@font-face { font-family: F; font-weight: 300 900; src: url("${FIG}"); }
html, body { margin: 0; width: 1920px; height: 1080px; background: transparent; }
.cap { position: absolute; left: 64px; bottom: 64px; padding: 24px 32px 26px 30px; background: rgb(21 16 29 / .93);
  border: 3px solid #5a4670; box-shadow: 0 10px 0 rgb(8 5 12 / .55), 0 20px 50px rgb(0 0 0 / .45); color: #f6efe6;
  clip-path: polygon(6px 0, calc(100% - 6px) 0, calc(100% - 6px) 3px, calc(100% - 3px) 3px, calc(100% - 3px) 6px, 100% 6px, 100% calc(100% - 6px), calc(100% - 3px) calc(100% - 6px), calc(100% - 3px) calc(100% - 3px), calc(100% - 6px) calc(100% - 3px), calc(100% - 6px) 100%, 6px 100%, 6px calc(100% - 3px), 3px calc(100% - 3px), 3px calc(100% - 6px), 0 calc(100% - 6px), 0 6px, 3px 6px, 3px 3px, 6px 3px);
  border-left: 8px solid #ff7a45; }
.eb { font: 800 17px/1 F; letter-spacing: .26em; text-transform: uppercase; color: #ff7a45; display: flex; gap: 14px; }
.eb i { font-style: normal; color: #ffc94d; }
.t { font: 700 44px/1.1 P; margin-top: 12px; font-variant-ligatures: none; }
.s { font: 500 23px/1.35 F; color: #b3a6bd; margin-top: 8px; }
</style></head><body><div class="cap"><div class="eb"><i>${String(n).padStart(2, '0')}</i>${eyebrow}</div><div class="t">${title}</div><div class="s">${sub}</div></div></body></html>`;

(async () => {
  const b = await chromium.launch({ executablePath: EXE });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  const dir = path.join(__dirname, 'captions'); fs.mkdirSync(dir, { recursive: true });
  let n = 1;
  for (const [k, c] of Object.entries(CAPS)) {
    await p.setContent(html(c, n++));
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(dir, k + '.png'), omitBackground: true });
  }
  await b.close();
  console.log('captions done');
})();
