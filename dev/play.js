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
  await pg.goto('file://' + path.resolve(__dirname, '..', process.env.PAGE || 'index.html'));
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
    at: (tx, ty, dir) => pg.evaluate(([x, y, d]) => { const p = G.game.player; p.x = x * 16 + 8; p.y = y * 16 + 13; if (d) p.dir = d; }, [tx, ty, dir]),
    spot: (name) => pg.evaluate((n) => { const s = G.game.map.spots[n]; if (!s) return null; const p = G.game.player; p.x = s.x * 16 + 8; p.y = s.y * 16 + 13; p.dir = s.dir; return s; }, name),
    dump: () => pg.evaluate(() => { const M = G.game.map, ob = {}; for (const k in M.objs) { const o = M.objs[k]; const key = o.type + (o.kind ? ':' + o.kind : '') + (o.id ? ':' + o.id : ''); (ob[key] = ob[key] || []).push(k); } const o2 = {}; for (const k in ob) o2[k] = ob[k].slice(0, 3).join(' '); return JSON.stringify({ id: M.id, w: M.w, h: M.h, warps: M.warps, spots: M.spots, objs: o2, ents: G.game.ents.filter(e => e.interact || e.npc).map(e => (e.npc || e.label || e.name || '?') + '@' + Math.floor(e.x / 16) + ',' + Math.floor(e.y / 16)) }); }),
    // use object at tile: stand below it facing up (or given offset)
    use: async (tx, ty, from) => { const d = from || 'up'; const off = { up: [0, 1], down: [0, -1], left: [1, 0], right: [-1, 0] }[d]; await H.at(tx + off[0], ty + off[1], d); await pg.waitForTimeout(80); await H.key('z', 60); await pg.waitForTimeout(250); },
    talk: async (name) => { const ok = await pg.evaluate((n) => { const e = G.game.ents.find(e => e.npc === n || e.label === n || e.name === n); if (!e) return false; const p = G.game.player; p.x = e.x; p.y = e.y + 14; p.dir = 'up'; return true; }, name); if (!ok) { console.log('no ent', name); return false; } await pg.waitForTimeout(80); await H.key('z', 60); await pg.waitForTimeout(250); return true; },
    text: () => pg.evaluate(() => { const d = document.getElementById('dialog'), c = document.getElementById('choices'); return (d.classList.contains('hidden') ? '' : d.innerText.replace(/\n/g, ' / ')) + (c.classList.contains('hidden') ? '' : ' || ' + c.innerText.replace(/\n/g, ' | ')); }),
    // advance while logging dialog text
    advLog: async (max, pick) => { for (let i = 0; i < (max || 40); i++) { const st = await pg.evaluate(() => ({ modal: G.UI.modal, busy: G.game.busy, ch: !document.getElementById('choices').classList.contains('hidden') })); if (!st.modal && !st.busy) return; const t = await H.text(); if (t) console.log('  >', t.slice(0, 220)); if (st.ch && pick !== undefined) { const p = typeof pick === 'function' ? pick(i, t) : pick; for (let j = 0; j < p; j++) await H.key('ArrowDown', 30); } await H.key('z', 50); await pg.waitForTimeout(160); } },
    // really walk (key input) to a tile along a BFS path; returns false if stuck
    walkTo: async (tx, ty, opt) => {
      const path = await pg.evaluate(([tx, ty]) => { const M = G.game.map, p = G.game.player, W = M.w, Hh = M.h; const sx = Math.floor(p.x / 16), sy = Math.floor((p.y - 2) / 16); const prev = new Int32Array(W * Hh).fill(-1); const q = [[sx, sy]]; prev[sy * W + sx] = sy * W + sx; while (q.length) { const [x, y] = q.shift(); if (x === tx && y === ty) break; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= Hh || prev[ny * W + nx] >= 0) continue; if (M.isSolid(nx, ny) && !(nx === tx && ny === ty)) continue; prev[ny * W + nx] = y * W + x; q.push([nx, ny]); } } if (prev[ty * W + tx] < 0) return null; const out = []; let c = ty * W + tx; while (c !== sy * W + sx) { out.unshift([c % W, Math.floor(c / W)]); c = prev[c]; } return out; }, [tx, ty]);
      if (!path) { console.log('  walkTo: no path to', tx, ty); return false; }
      const map0 = await pg.evaluate(() => G.game.map.id);
      let held = null; const hold = async (k) => { if (held === k) return; if (held) await pg.keyboard.up(held); held = k; if (k) await pg.keyboard.down(k); };
      for (const [wx, wy] of path) {
        const gx = wx * 16 + 8, gy = wy * 16 + 11; let ok = false;
        for (let i = 0; i < 80; i++) {
          const st = await pg.evaluate(() => ({ x: G.game.player.x, y: G.game.player.y, map: G.game.map.id, busy: G.game.busy, modal: G.UI.modal }));
          if (st.map !== map0 || st.busy || st.modal) { await hold(null); return true; }
          const dx = gx - st.x, dy = gy - st.y;
          if (Math.abs(dx) <= 3 && Math.abs(dy) <= 3) { ok = true; break; }
          await hold(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'ArrowRight' : 'ArrowLeft') : (dy > 0 ? 'ArrowDown' : 'ArrowUp'));
          await pg.waitForTimeout(40);
        }
        if (!ok) { await hold(null); const st = await pg.evaluate(() => ({ x: G.game.player.x, y: G.game.player.y })); console.log('  walkTo STUCK heading to tile', wx, wy, 'at px', Math.round(st.x), Math.round(st.y), 'tile', Math.floor(st.x / 16), Math.floor(st.y / 16)); return false; }
      }
      await hold(null); return true;
    },
    tp: (map, spot) => pg.evaluate(([m, s]) => { G.loadMap(m, s); }, [map, spot]),
  };
  try { await require(path.resolve(scen))(H); } catch (e) { console.log('SCENARIO ERROR', e.message); await H.shot('error'); }
  console.log('errors:', errs.length);
  await b.close();
})();
