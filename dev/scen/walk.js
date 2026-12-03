module.exports = async (H) => {
  await H.newGame(); await H.adv(10); await H.wait(600);
  const where = async (tag) => { const s = await H.state(); console.log(tag, s.map, Math.floor(s.x / 16) + ',' + Math.floor(s.y / 16), 't=' + s.t); return s; };
  // Penn -> street
  await H.walkTo(8, 10); await H.wait(900); await H.adv(5); await where('left penn:');
  // -> subway entrance (warp tile 20,17)
  await H.walkTo(20, 17); await H.wait(900); await H.adv(5); await where('subway:');
  // -> turnstile: stand left of 7,7 and press A facing right
  await H.walkTo(6, 7); await H.key('ArrowRight', 120); await H.key('z'); await H.wait(300); await H.adv(6); await where('past turnstile:');
  const info = await H.ev(() => ({ bot: G.game.map.trackBot.edge }));
  await H.walkTo(20, info.bot); await where('platform edge:');
  for (let i = 0; i < 120; i++) { const r = await H.ev(() => G.Subway.debug()); if (r.bot && r.bot.docked && r.bot.line === 'Q') break; await H.wait(400); }
  await H.key('ArrowDown', 300); await H.wait(1500); await H.adv(6); await where('in car:');
  // sit down?
  const d = JSON.parse(await H.dump()); console.log(JSON.stringify(d.objs), d.w, d.h);
  for (let i = 0; i < 70; i++) { await H.wait(800); const r = await H.ev(() => G.Subway.debug()); if (await H.text()) await H.key('z'); if (r.ride && r.ride.state === 'doors' && r.ride.at === 'union') break; }
  // walk out the door: find nearest row >=6
  const p = await H.state(); await H.key('ArrowDown', 1200); await H.wait(1500); await H.adv(6); await where('union platform:');
  // out via turnstile and stairs
  await H.walkTo(8, 7); await H.key('ArrowLeft', 150); await H.key('z'); await H.wait(300); await where('exited turnstile:');
  await H.walkTo(2, 4); await H.wait(900); await H.adv(6); await where('union street:');
  // apartments
  for (const [m, spot] of [['apt_bushwick', 'bed'], ['apt_ev', 'bed'], ['apt_uws', 'bed']]) {
    await H.ev((m) => { G.S.home = m; G.S.flags.metRoomies = 1; }, m);
    await H.tp(m, 'entry'); await H.wait(400); await H.adv(40, 0);
    const s = await H.ev((spot) => G.game.map.spots[spot], spot);
    const ok = await H.walkTo(s.x, s.y); await where(m + ' -> bed ' + (ok ? 'OK' : 'FAIL') + ':');
  }
  // grind: through the gate
  await H.tp('grind', 'entry'); await H.wait(400); await H.adv(10, 0);
  console.log('grind behind:', await H.walkTo(7, 3)); await where('grind:');
  // union: garden + basement door
  await H.tp('union', 'subway_union'); await H.wait(400); await H.adv(10, 0);
  console.log('garden:', await H.walkTo(48, 20)); await where('garden:');
  console.log('basement:', await H.walkTo(36, 8)); await H.wait(900); await H.adv(10, 0); await where('basement:');
};
