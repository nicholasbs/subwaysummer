module.exports = async (H) => {
  await H.newGame(); await H.adv(10); await H.wait(300);
  await H.tp('station:midtown', 'stairs'); await H.wait(600);
  await H.use(7, 7, 'right'); await H.advLog(10); await H.wait(300);
  console.log(await H.state());
  const info = await H.ev(() => ({ top: G.game.map.trackTop, bot: G.game.map.trackBot }));
  console.log(JSON.stringify(info));
  await H.at(20, info.bot.edge, 'down');
  // wait for Q
  for (let i = 0; i < 120; i++) {
    const r = await H.ev(() => { const s = G.Subway.debug && G.Subway.debug(); return s; });
    if (i === 0) console.log('dbg', JSON.stringify(r));
    if (r && r.bot && r.bot.docked && r.bot.line === 'Q') break;
    await H.wait(500);
    if (i === 20) await H.shot('r_wait');
  }
  await H.shot('r_docked');
  await H.key('ArrowDown', 200); await H.wait(1500); await H.advLog(10);
  console.log(await H.state());
  await H.shot('r_car');
  for (let i = 0; i < 60; i++) {
    await H.wait(1000);
    const r = await H.ev(() => G.Subway.debug());
    const t = await H.text(); if (t) { console.log('  >', t.slice(0, 200)); if (i % 3 === 0) await H.shot('r_event' + i); await H.key('z'); }
    if (i % 5 === 0) console.log(JSON.stringify(r.ride));
    if (r.ride && r.ride.state === 'doors' && r.ride.at === 'union') break;
    if (!r.ride) break;
    if (i === 6) await H.shot('r_moving');
  }
  await H.shot('r_doors');
  await H.key('ArrowDown', 900); await H.wait(1500); await H.advLog(10);
  console.log(await H.state());
  await H.shot('r_union');
};
