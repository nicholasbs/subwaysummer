// usage: node dev/play.js <scenario.js> [w] [h]
const { chromium } = require('playwright');
const path = require('path');
const OUT = process.env.SHOTS || '/tmp/claude-0/-home-user-linkedin-data/f21e8883-ddb4-5643-aee2-86f9f412a7dc/scratchpad/';
(async () => {
  const [,, scen, w, h] = process.argv;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: +(w || 390), height: +(h || 760) }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('console', m => { if (m.type() === 'error') { console.log('[console]', m.text().slice(0, 400)); errs.push(m.text()); } });
  pg.on('pageerror', e => { console.log('[pageerror]', e.message, (e.stack || '').split('\n').slice(1, 4).join(' | ')); errs.push(e.message); });
  await pg.goto('file://' + path.resolve(__dirname, '..', 'index.html'));
  await pg.waitForTimeout(800);
  const H = {
    pg, errs,
    wait: (ms) => pg.waitForTimeout(ms),
    shot: (name) => pg.screenshot({ path: OUT + name + '.png' }),
    ev: (fn, arg) => pg.evaluate(fn, arg),
    key: async (k, ms) => { await pg.keyboard.down(k); await pg.waitForTimeout(ms || 60); await pg.keyboard.up(k); await pg.waitForTimeout(40); },
    // press A until no dialog/choices for a moment
    adv: async (max, pick) => { for (let i = 0; i < (max || 40); i++) { const st = await pg.evaluate(() => ({ modal: G.UI.modal, busy: G.game.busy, dlg: !document.getElementById('dialog').classList.contains('hidden'), ch: !document.getElementById('choices').classList.contains('hidden') })); if (!st.modal && !st.busy) return; if (st.ch && pick !== undefined) { const p = typeof pick === 'function' ? pick(i) : pick; for (let j = 0; j < p; j++) await H.key('ArrowDown', 30); } await H.key('z', 50); await pg.waitForTimeout(140); } },
    state: () => pg.evaluate(() => ({ map: G.game.map && G.game.map.id, x: G.game.player && Math.round(G.game.player.x), y: G.game.player && Math.round(G.game.player.y), t: G.S && Math.round(G.S.t), day: G.S && G.S.day, money: G.S && G.S.money, energy: G.S && Math.round(G.S.energy), quest: G.S && G.S.quest, busy: G.game.busy, modal: G.UI.modal })),
    newGame: async () => {
      await pg.evaluate(() => { try { localStorage.clear(); } catch (e) {} });
      await pg.click('#title-btns .pbtn:last-child'); await pg.waitForTimeout(300);
      await pg.fill('input.name', 'Nick'); await pg.click('#panel-body .pbtn.big'); await pg.waitForTimeout(1500);
    },
    tp: (map, spot) => pg.evaluate(([m, s]) => { G.loadMap(m, s); }, [map, spot]),
  };
  try { await require(path.resolve(scen))(H); } catch (e) { console.log('SCENARIO ERROR', e.message); await H.shot('error'); }
  console.log('errors:', errs.length);
  await b.close();
})();
