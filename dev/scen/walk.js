module.exports = async (H) => {
  await H.newGame(); await H.adv(10); await H.wait(600);
  const where = async (tag) => { const s = await H.state(); console.log(tag, s.map, Math.floor(s.x / 16) + ',' + Math.floor(s.y / 16), 't=' + s.t); return s; };
  // Penn -> street
  await H.walkTo(8, 10); await H.wait(900); await H.adv(5); await where('left penn:');
  // (the subway leg, stairs and all, is walked in ride.js)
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
