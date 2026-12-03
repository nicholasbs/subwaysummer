// usage: node dev/shot.js <url-path> <out.png> [w] [h] [waitMs]
const { chromium } = require('playwright');
(async () => {
  const [,, path, out, w, h, wait] = process.argv;
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: +(w||1440), height: +(h||1260) } });
  pg.on('console', m => { if (m.type() === 'error') console.log('[console]', m.text()); });
  pg.on('pageerror', e => console.log('[pageerror]', e.message));
  await pg.goto('file://' + require('path').resolve(__dirname, '..') + '/' + path);
  await pg.waitForTimeout(+(wait||500));
  await pg.screenshot({ path: out });
  await b.close();
})();
