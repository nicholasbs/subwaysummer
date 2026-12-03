module.exports = async (H) => {
  const pg = H.pg;
  await H.newGame(); await H.adv(10); await H.wait(300);
  await H.tp('station:herald', 'stairs'); await H.wait(700);
  await H.use(7, 7, 'right'); await H.adv(6); 
  const info = await H.ev(() => { const t = G.Subway.debugTrack('Q', 1); return { bot: t.edge, by: t.y }; });
  for (let i = 0; i < 200; i++) { const r = await H.ev(() => G.Subway.debugTrack('Q', 1)); if (r && r.docked) break; await H.wait(200); }
  await H.at(13, info.bot + 2); await H.wait(150);
  const sc = await H.ev((by) => { const r = G.R.canvas.getBoundingClientRect(); return { x: r.left + (G.game.player.x + 40 - G.R.cam.rx + G.R.W / 2) * G.R.ps, y: r.top + (by + 24 - G.R.cam.ry + G.R.H / 2) * G.R.ps, cam: [G.R.cam.rx, G.R.cam.ry], by }; }, info.by);
  console.log(JSON.stringify(sc), JSON.stringify(await H.ev(() => G.Subway.debug())));
  await pg.touchscreen.tap(sc.x, sc.y);
  for (let i = 0; i < 30; i++) { await H.wait(150); const s = await H.ev(() => ({ auto: G.game.auto && G.game.auto.path.length, x: G.game.player.x, y: G.game.player.y, map: G.game.map.id, toast: document.getElementById('toasts').innerText.slice(-60), d: G.Subway.debugTrack('Q', 1) })); if (i % 3 === 0) console.log(JSON.stringify(s)); if (s.map !== 'station:herald') break; }
};
