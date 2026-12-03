module.exports = async (H) => {
  await H.newGame(); await H.adv(10); await H.wait(300);
  await H.ev(() => { const S = G.S; S.sub.rides = 5; S.home = 'apt_bushwick'; S.flags.metRoomies = 1; S.quest = 'rent'; S.day = 20; S.t = 1420; S.weather = G.Weather.roll(20); });
  await H.tp('station:midtown', 'stairs'); await H.wait(600);
  console.log('notices:', await H.ev(() => JSON.stringify(G.Subway.notices(G.Subway.service()))));
  await H.use(7, 7, 'right'); await H.advLog(10); await H.wait(300);
  const info = await H.ev(() => ({ bot: G.game.map.trackBot.edge }));
  await H.at(20, info.bot, 'down');
  for (let i = 0; i < 200; i++) { const r = await H.ev(() => G.Subway.debug()); if (r.bot && r.bot.docked && r.bot.line === 'F') break; await H.wait(400); if (i === 5) { await H.shot('rr_board'); console.log(await H.ev(() => document.getElementById('board').innerText.replace(/\n/g, ' | '))); } }
  await H.key('ArrowDown', 200); await H.wait(1500); await H.advLog(10);
  console.log(JSON.stringify(await H.ev(() => G.Subway.debug())));
  await H.wait(2500); await H.shot('rr_car'); console.log(await H.ev(() => document.getElementById('ride').innerText.replace(/\n/g, ' | ')));
  for (let i = 0; i < 90; i++) { await H.wait(800); const r = await H.ev(() => G.Subway.debug()); const t = await H.text(); if (t) { console.log('  >', t.slice(0, 260)); await H.key('z'); } if (!r.ride) break; if (r.ride.state === 'doors' && r.ride.idx === r.ride.stops.length - 1) { await H.key('ArrowDown', 1200); } }
  await H.wait(2000); await H.advLog(20, 0); await H.wait(800);
  console.log(await H.state()); await H.shot('rr_end');
  console.log(await H.dump());
};
