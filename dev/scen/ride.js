// First trip, the real way: Herald Sq -> Q -> Union Sq, walk the stairs to the L, L -> Jefferson St.
module.exports = async (H) => {
  const dbg = () => H.ev(() => G.Subway.debug());
  const track = (line, dir) => H.ev(([l, d]) => { const t = G.game.map.tracks.find((t) => t.line === l && t.dir === d); return t && { edge: t.edge, plat: t.plat }; }, [line, dir]);
  const waitTrain = async (line, dir, n) => { for (let i = 0; i < (n || 200); i++) { const r = await dbg(); if (r.trains.some((t) => t.docked && t.line === line && t.dir === dir)) return true; await H.wait(400); } return false; };
  const rideTo = async (dest) => { for (let i = 0; i < 90; i++) { await H.wait(900); const r = await dbg(); const t = await H.text(); if (t) { console.log('  >', t.slice(0, 160)); await H.key('z'); } if (!r.ride) return false; if (r.ride.state === 'doors' && r.ride.at === dest) break; } await H.key('ArrowDown', 900); await H.wait(1500); await H.advLog(10); return true; };
  await H.newGame(); await H.adv(10); await H.wait(300);
  await H.tp('midtown', 'subway_herald'); await H.wait(400);
  await H.walkTo(30, 17); await H.wait(900);
  console.log('entered', (await H.state()).map);
  await H.use(7, 7, 'right'); await H.advLog(10); await H.wait(300);
  await H.shot('r_mezz');
  const q = await track('Q', 1); console.log('Q+ track', JSON.stringify(q));
  // walk down the stairs for that platform
  await H.walkTo(11 + 6 * q.plat, 10); await H.wait(700);
  console.log('on platform', JSON.stringify(await H.state()));
  await H.shot('r_plat');
  await H.walkTo(20, q.edge);
  console.log('Q docked', await waitTrain('Q', 1));
  await H.shot('r_docked');
  await H.key('z', 80); await H.wait(1500); await H.advLog(10);
  console.log('ride', JSON.stringify((await dbg()).ride));
  await rideTo('union');
  console.log('at', JSON.stringify(await H.state()), 'quest', await H.ev(() => G.S.quest));
  await H.shot('r_union');
  // transfer on foot: up to the mezzanine, down to the L
  const pl = await H.ev(() => { const M = G.game.map, P = M.platAt(Math.floor((G.game.player.y - 2) / 16)); const w = Object.keys(M.warps).filter((k) => M.warps[k].tp && M.warps[k].tp.y === 9).map((k) => k.split(',').map(Number)).filter(([x, y]) => y >= P.y - 1 && y < P.y + P.rows); return { idx: P.idx, stair: w[0] }; });
  console.log('arrived on plat', JSON.stringify(pl));
  await H.walkTo(pl.stair[0], pl.stair[1]); await H.wait(700);
  console.log('mezz', JSON.stringify(await H.state()));
  const l = await track('L', 1);
  await H.walkTo(11 + 6 * l.plat, 10); await H.wait(700);
  await H.shot('r_lplat');
  await H.walkTo(22, l.edge);
  console.log('board:', await H.ev(() => document.getElementById('board').innerText.replace(/\n/g, ' | ')));
  console.log('L docked', await waitTrain('L', 1));
  await H.key('z', 80); await H.wait(1500); await H.advLog(10);
  await rideTo('bushwick');
  console.log('at', JSON.stringify(await H.state()), 'quest', await H.ev(() => G.S.quest));
  await H.shot('r_jeff');
  // out: stairs up, through the turnstile, street
  const pl2 = await H.ev(() => { const M = G.game.map, P = M.platAt(Math.floor((G.game.player.y - 2) / 16)); const w = Object.keys(M.warps).filter((k) => M.warps[k].tp && M.warps[k].tp.y === 9).map((k) => k.split(',').map(Number)).filter(([x, y]) => y >= P.y - 2 && y < P.y + P.rows); return w[0]; });
  await H.walkTo(pl2[0], pl2[1]); await H.wait(700);
  await H.walkTo(8, 7); await H.key('ArrowLeft', 200); await H.key('z', 80); await H.wait(400); await H.walkTo(2, 4); await H.wait(1200);
  console.log('out', JSON.stringify(await H.state()), 'errs', H.errs.length);
};
