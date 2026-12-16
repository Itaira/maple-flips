// Records the site scenes. Usage: node site.js [scene ...]   (default: all)
const { setup } = require('./lib');
const URL = 'http://127.0.0.1:8799/?slowmo';
const want = new Set(process.argv.slice(2));
const on = n => !want.size || want.has(n);

(async () => {
  const R = await setup();
  const { page } = R;
  await page.goto(URL);
  await page.waitForSelector('#pick-name');
  await page.waitForTimeout(6000); // let the slowed intro animations settle
  await R.slowAnimations();
  await R.cursor();

  const top = async sel => page.evaluate(s => document.querySelector(s).getBoundingClientRect().top + scrollY, sel);

  if (on('hero')) await R.record('hero', async () => {
    await R.hold(500);
    await R.moveTo('#pick .pick-plate, .stack button, #pick button', 1300, 0.62, 0.55).catch(() => R.move(260, 380, 1300));
    await R.move(200, 330, 700);
    await R.move(300, 420, 700);
    await R.hold(300);
    await R.click('.pick-dot >> nth=1', 800);
    await R.hold(1500);
    await R.click('.pick-dot >> nth=2', 500);
    await R.hold(1500);
    await R.moveTo('text=See where to buy', 900);
    await R.hold(800);
  });

  if (on('tabs')) await R.record('tabs', async () => {
    await R.hold(200);
    await R.click('#tab-scrolls', 900);
    await R.hold(1500);
    await R.click('#tab-armor', 800);
    await R.hold(1500);
    await R.click('#tab-cash', 800);
    await R.hold(1200);
  });

  if (on('steals')) await R.record('steals', async () => {
    await R.move(1000, 600, 400);
    await R.scroll(await top('#steals') - 40, 1600);
    await R.hold(300);
    await R.moveTo('#steals li >> nth=1', 900, 0.5, 0.3);
    await R.move(R.mouse.x + 40, R.mouse.y + 30, 600);
    await R.hold(400);
    await R.moveTo('#steals li >> nth=2', 700, 0.5, 0.3);
    await R.hold(900);
  });

  if (on('flips')) await R.record('flips', async () => {
    await R.scroll(await top('#flips') - 20, 1600);
    await R.hold(200);
    await R.moveTo('#flips .cards > li >> nth=0', 800, 0.5, 0.35);
    await R.move(R.mouse.x + 30, R.mouse.y + 40, 500);
    await R.moveTo('#flips .cards > li >> nth=1', 700, 0.5, 0.35);
    await R.click('#flips .cards > li >> nth=1 >> .card-star', 500).catch(e => console.log('star', e.message));
    await R.hold(600);
    await R.moveTo('#flips .cards > li >> nth=2', 700, 0.5, 0.35);
    await R.hold(700);
  });

  if (on('workbench')) await R.record('workbench', async () => {
    await R.click('#flips .cards > li >> nth=2 >> .card-open', 700);
    await R.hold(2600);
    await R.move(R.mouse.x + 200, R.mouse.y - 60, 600);
    await R.scrollEl('dialog#workbench', 420, 1600).catch(e => console.log('wbscroll', e.message));
    await R.hold(600);
    await R.click('#workbench [data-range="24"]', 800).catch(e => console.log('range', e.message));
    await R.hold(1400);
    await R.click('#workbench [data-range="168"]', 400).catch(() => {});
    await R.hold(1000);
    await page.keyboard.press('Escape');
    await R.hold(1800);
  });

  if (on('more')) await R.record('more', async () => {
    await R.scroll(await top('#rising') - 70, 1900);
    await R.hold(300);
    await R.moveTo('#rising li >> nth=0', 800);
    await R.hold(500);
    await R.moveTo('#deals li >> nth=1', 900);
    await R.moveTo('#deals li >> nth=3', 600);
    await R.hold(900);
  });

  if (on('search')) await R.record('search', async () => {
    await R.scroll(0, 1500);
    await R.click('#find', 900);
    await R.hold(300);
    await R.type('hair', 150);
    await R.hold(1100);
    await R.click('#find-list >> text=Mystery Hair Coupon', 800);
    await R.hold(2800);
  });

  await R.browser.close();
})();
