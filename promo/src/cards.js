// Records the intro and outro title cards (CSS animations slowed by CDP, captured like the site scenes).
const path = require('path');
const { setup } = require('./lib');
(async () => {
  for (const [name, secs] of [['intro', 4.4], ['outro', 5.6]]) {
    const R = await setup({ market: false });
    await R.page.goto('file://' + path.join(__dirname, 'cards.html') + '#' + name);
    await R.page.evaluate(() => document.fonts.ready);
    await R.page.waitForTimeout(300);
    await R.slowAnimations();
    await R.record(name, async () => {
      await R.page.evaluate(() => document.body.classList.remove('paused'));
      await R.hold(secs * 1000);
    });
    await R.browser.close();
  }
})();
