const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.setContent('<div id="r"></div>');
  await p.addScriptTag({ path: path.join(__dirname, 'app.bundle.js') });
  await p.waitForTimeout(1800);
  console.log('react montado:', await p.locator('#r .glyphload').count(), 'completado:', await p.evaluate(() => window.completado || false), errs);
  await b.close();
})();
