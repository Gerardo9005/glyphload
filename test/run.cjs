// Prueba en navegador (requiere playwright). Antes: sh site/build.sh
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const page = await b.newPage({ viewport: { width: 1200, height: 900 } });
  const errors = [];
  let fail = 0;
  const check = (name, ok) => { if (!ok) fail++; console.log(ok ? 'ok   ' : 'FALLA', name); };
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('file://' + path.resolve(__dirname, '../site/dist/index.html'));
  await page.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
  const inner = () => page.frameLocator('#frame').locator('body').evaluate((e) => e.innerHTML.replace(/<script[\s\S]*?<\/script>/g, '') +
    getComputedStyle(document.querySelector('#box')).display);
  for (const a of ['typewriter','celebration','pulsing','shower','mysterious','chameleon','protagonist']) {
    for (const mode of ['loop','track']) {
      await page.selectOption('[name=animation]', a);
      await page.selectOption('[name=mode]', mode);
      await page.waitForTimeout(420); const s1 = await inner();
      await page.waitForTimeout(400); const s2 = await inner();
      check(`${a} ${mode}`, s1 !== s2);
    }
  }
  for (const pos of ['center','header','button','popup','toast','screen']) {
    await page.selectOption('[name=position]', pos);
    await page.waitForTimeout(400);
    check('posición ' + pos, await page.frameLocator('#frame').locator('#box .glyphload').count() === 1);
  }
  for (const lang of ['js','ts','react','vue','angular','svelte']) {
    for (const lib of ['css','tailwind','pico','water','simple','sd','openprops','cva','ve','panda']) {
      await page.selectOption('[name=lang]', lang);
      await page.selectOption('[name=lib]', lib);
      const t = await page.locator('#steps').innerText();
      if (!t.includes('Integra el loader') || /undefined|\[object/.test(t)) check(`código ${lang}/${lib}`, false);
    }
  }
  await page.selectOption('[name=only]', 'desktop');
  await page.waitForTimeout(400);
  check('solo escritorio oculto en móvil', (await inner()).endsWith('none'));
  await page.selectOption('[name=only]', '');
  await page.locator('#steps input').first().check();
  check('checklist', await page.locator('#steps li.done').count() === 1);
  await page.click('#all');
  check('ocultar todas', await page.locator('#steps pre:visible').count() === 0);
  await page.click('#all');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#dl')]);
  check('descarga md', dl.suggestedFilename().endsWith('.md'));
  await page.selectOption('[name=position]', 'popup');
  await page.selectOption('[name=animation]', 'celebration');
  await page.selectOption('[name=mode]', 'loop');
  for (const d of ['phone','land','tablet','desk']) { await page.click(`[data-d=${d}]`); await page.waitForTimeout(400); }
  await page.screenshot({ path: '/tmp/desk.png' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.click('[data-d=phone]');
  check('sin scroll horizontal', await page.evaluate(() => document.documentElement.scrollWidth <= 390));
  await page.locator('.view').scrollIntoViewIfNeeded();
  await page.waitForTimeout(900);
  await page.screenshot({ path: '/tmp/phone.png' });
  console.log('errores', errors.slice(0, 5), 'fallos', fail);
  await b.close();
})();
