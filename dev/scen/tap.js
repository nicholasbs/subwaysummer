// touch-only playthrough: taps to walk, use, board, and work a barista shift
module.exports = async (H) => {
  const pg = H.pg;
  const tapTile = async (tx, ty, oy) => { const s = await H.ev(([tx, ty, oy]) => { const r = G.R.canvas.getBoundingClientRect(); return { x: r.left + (tx * 16 + 8 - G.R.cam.rx + G.R.W / 2) * G.R.ps, y: r.top + (ty * 16 + 8 + (oy || 0) - G.R.cam.ry + G.R.H / 2) * G.R.ps }; }, [tx, ty, oy]); await pg.touchscreen.tap(s.x, s.y); };
  const idle = async (ms) => { for (let i = 0; i < (ms || 8000) / 100; i++) { await H.wait(100); const a = await H.ev(() => !!G.game.auto || G.game.busy > 0); if (!a) return; } };
  const where = async (tag) => { const s = await H.state(); console.log(tag, s.map, Math.floor(s.x / 16) + ',' + Math.floor(s.y / 16), 'money', s.money, 'busy', s.busy, 'modal', s.modal); return s; };
  await H.newGame();
  // advance intro by tapping the game view
  for (let i = 0; i < 12; i++) { await pg.touchscreen.tap(190, 300); await H.wait(300); }
  await H.wait(800); await where('after intro (tap-advance):');
  await tapTile(8, 10); await idle(); await H.wait(1200); await where('tap exit door:');
  await H.ev(() => { G.S.sub.rides = 0; });
  await H.tp('station:herald', 'stairs'); await H.wait(700);
  await tapTile(7, 7); await idle(); await H.wait(400);
  for (let i = 0; i < 4; i++) { if (await H.text()) { await pg.touchscreen.tap(190, 300); await H.wait(300); } }
  await where('tap turnstile:');
  // walk along the platform edge with a train docked: must NOT board
  const info = await H.ev(() => { const t = G.Subway.debugTrack('Q', 1); return { bot: t.edge, by: t.y }; });
  for (let i = 0; i < 150; i++) { const r = await H.ev(() => G.Subway.debugTrack('Q', 1)); if (r && r.docked) break; await H.wait(300); }
  await H.at(18, info.bot, 'up'); await H.key('ArrowUp', 500); await H.key('ArrowRight', 400); await where('pushed into docked train (should still be station):');
  for (let i = 0; i < 200; i++) { const r = await H.ev(() => G.Subway.debugTrack('Q', 1)); if (r && r.docked) break; await H.wait(300); }
  await H.at(13, info.bot + 2); await H.wait(100);
  const sc = await H.ev((by) => { const r = G.R.canvas.getBoundingClientRect(); return { x: r.left + (G.game.player.x + 40 - G.R.cam.rx + G.R.W / 2) * G.R.ps, y: r.top + (by + 24 - G.R.cam.ry + G.R.H / 2) * G.R.ps }; }, info.by);
  await pg.touchscreen.tap(sc.x, sc.y); await idle(); await H.wait(1800); await where('tap train:');
  await H.shot('tp_car'); console.log('PA:', await H.ev(() => (document.querySelector('#ride .top') || {}).innerText));
  // barista by taps
  await H.ev(() => { G.Subway.abort(); const S = G.S; S.day = 1; S.t = 480; S.quest = 'job'; S.flags.metRoomies = 1; S.home = 'apt_bushwick'; S.jobs.barista.hired = true; S.met.tomas = 1; S.met.june = 1; });
  await H.tp('grind', 'entry'); await H.wait(600);
  const tom = await H.ev(() => { const e = G.game.ents.find(e => e.npc === 'tomas'); return [Math.floor(e.x / 16), Math.floor((e.y - 3) / 16)]; });
  await tapTile(tom[0], tom[1], -4); await idle(); await H.wait(500); console.log('tomas tap ->', await H.text());
  await H.advLog(30, 0); await H.wait(900); await H.advLog(30, 0); await H.wait(600);
  console.log(await H.ev(() => document.getElementById('quest').innerText.replace(/\n/g, ' ')));
  const objs = await H.ev(() => { const o = {}; for (const k in G.game.map.objs) { const v = G.game.map.objs[k]; if (v.type === 'station') o[v.id] = k.split(',').map(Number); } return o; });
  const recipe = { coffee: ['urn'], latte: ['espresso', 'milk'], iced: ['ice', 'urn'], pastry: ['pastry'] };
  for (let i = 0; i < 300; i++) {
    const q = await H.ev(() => document.getElementById('quest').innerText); if (!/Served/.test(q)) break;
    const want = await H.ev(() => G.Jobs.debug());
    if (want && want.length) { for (const st of recipe[want[0]]) { await tapTile(objs[st][0], objs[st][1]); await idle(4000); } const px = await H.ev(() => Math.floor(G.game.player.x / 16)); await tapTile(Math.min(px, 6), 4); await idle(4000); }
    else await H.wait(500);
    if (i % 12 === 0) console.log(q.replace(/\n/g, ' '));
  }
  await H.wait(1500); await H.advLog(30, 0); await where('after tap shift:');
};
