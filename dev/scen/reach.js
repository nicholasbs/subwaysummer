// static reachability: from each map's entry, can you reach every warp, spot, object and NPC?
module.exports = async (H) => {
  await H.newGame(); await H.adv(10); await H.wait(300);
  await H.ev(() => { const S = G.S; S.sub.rides = 3; S.home = 'apt_bushwick'; S.flags.metRoomies = 1; S.quest = 'rent'; S.day = 8; S.t = 700; S.weather = G.Weather.roll(8); });
  const maps = await H.ev(() => Object.keys(G.Maps.defs).filter(k => k !== 'station' && k !== 'car').concat(Object.keys(G.Subway.STATIONS).filter(k => G.Subway.STATIONS[k].map).map(k => 'station:' + k)));
  for (const m of maps) {
    await H.tp(m, 'entry'); await H.wait(250); await H.adv(6, 0);
    await H.ev(() => { const M = G.game.map; if (!M.spots.entry) { const k = Object.keys(M.spots)[0], s = M.spots[k], p = G.game.player; p.x = s.x * 16 + 8; p.y = s.y * 16 + 13; } });
    const r = await H.ev(() => {
      const M = G.game.map, p = G.game.player, W = M.w, Hh = M.h;
      const seen = new Uint8Array(W * Hh), q = [[Math.floor(p.x / 16), Math.floor(p.y / 16)]];
      seen[q[0][1] * W + q[0][0]] = 1;
      const solid = (x, y) => M.isSolid(x, y) || (M.objs[x + ',' + y] && M.objs[x + ',' + y].type === 'turnstile' ? false : false);
      while (q.length) { const [x, y] = q.shift(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= Hh || seen[ny * W + nx] || solid(nx, ny)) continue; seen[ny * W + nx] = 1; q.push([nx, ny]); } }
      const ok = (x, y) => x >= 0 && y >= 0 && x < W && y < Hh && seen[y * W + x];
      const near = (x, y) => ok(x, y) || ok(x + 1, y) || ok(x - 1, y) || ok(x, y + 1) || ok(x, y - 1);
      const near2 = (x, y) => near(x, y) || near(x, y + 1) || near(x, y - 1) || near(x + 1, y) || near(x - 1, y);
      const bad = [];
      for (const k in M.warps) { const [x, y] = k.split(',').map(Number); if (!near(x, y)) bad.push('warp ' + k + ' ' + JSON.stringify(M.warps[k])); }
      for (const k in M.spots) { const s = M.spots[k]; if (!ok(s.x, s.y)) bad.push('spot ' + k + ' ' + s.x + ',' + s.y); }
      const types = {};
      for (const k in M.objs) { const [x, y] = k.split(',').map(Number); const o = M.objs[k]; const key = o.type + ':' + (o.kind || o.id || ''); if (near2(x, y)) types[key] = 1; else if (types[key] === undefined) types[key] = k; }
      for (const k in types) if (types[k] !== 1) bad.push('obj ' + k + ' @' + types[k]);
      G.game.ents.forEach((e) => { if (e.interact && !e.isPlayer && !e.dead) { const x = Math.floor(e.x / 16), y = Math.floor((e.y - 2) / 16); if (!near2(x, y)) bad.push('ent ' + (e.npc || e.label || e.name) + ' @' + x + ',' + y); } });
      let n = 0; for (let i = 0; i < seen.length; i++) n += seen[i];
      return { n, total: W * Hh, bad };
    });
    console.log(m, r.n + '/' + r.total, r.bad.length ? '\n   ' + r.bad.join('\n   ') : 'ok');
  }
};
