module.exports = async (H) => {
  await H.newGame(); await H.adv(10); await H.wait(300);
  await H.ev(() => { G.S.quest = 'l_train'; G.S.sub.rides = 1; G.S.t = 1150; });
  await H.tp('station:union', 'stairs'); await H.wait(600);
  await H.use(7, 7, 'right'); await H.advLog(10); await H.wait(300);
  const info = await H.ev(() => ({ top: G.game.map.trackTop, bot: G.game.map.trackBot }));
  await H.at(20, info.bot.edge, 'down');
  for (let i = 0; i < 160; i++) { const r = await H.ev(() => G.Subway.debug()); if (r.bot && r.bot.docked && r.bot.line === 'L') break; await H.wait(400); }
  await H.key('ArrowDown', 200); await H.wait(1500); await H.advLog(10);
  for (let i = 0; i < 80; i++) {
    await H.wait(800);
    const r = await H.ev(() => G.Subway.debug());
    const t = await H.text(); if (t) { console.log('  >', t.slice(0, 200)); await H.key('z'); }
    if (!r.ride) break;
    if (r.ride.state === 'doors' && r.ride.at === 'bushwick') break;
  }
  await H.shot('h_doors');
  await H.key('ArrowDown', 900); await H.wait(1500); await H.advLog(10);
  console.log(await H.state());
  // exit station
  await H.use(7, 7, 'left'); await H.wait(300);
  await H.at(2, 5, 'up'); await H.key('ArrowUp', 400); await H.wait(900); await H.advLog(10);
  console.log(await H.state());
  await H.shot('h_bushwick');
  const d = JSON.parse(await H.dump()); console.log(JSON.stringify(d.warps), JSON.stringify(d.spots), d.ents.join(' '));
  await H.spot('door_apt_bushwick'); await H.key('ArrowUp', 500); await H.wait(1200);
  await H.shot('h_apt0');
  await H.advLog(60, 0); await H.wait(800);
  console.log(await H.state());
  await H.shot('h_apt');
  console.log(await H.dump());
};
