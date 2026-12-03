module.exports = async (H) => {
  await H.newGame(); await H.adv(10); await H.wait(300);
  await H.ev(() => { const S = G.S; S.sub.rides = 3; S.home = 'apt_bushwick'; S.flags.metRoomies = 1; S.quest = 'rent'; S.day = 8; S.t = 600; S.weather = G.Weather.roll(8); S.money = 900; });
  for (const id of ['june', 'priya', 'zoe', 'dev', 'marcus', 'nico']) {
    const w = await H.ev((id) => { const S = G.S; S.day += 1; S.t = 660; S.met[id] = 1; S.hearts[id] = 8.5; S.flags['dates_' + id] = 2; S.partner = null; S.inv = { flowers: 1 }; const w = G.People.where(id); return w; }, id);
    console.log('==', id, JSON.stringify(w));
    if (!w) { console.log('  nowhere'); continue; }
    await H.tp(w.map, 'entry'); await H.wait(500); await H.adv(8, 0);
    const picks = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    // 1) gift
    await H.ev((id) => { const e = G.game.ents.find(e => e.npc === id); if (!e) { console.error('npc not on map ' + id); return; } G.run(() => e.interact(e)); }, id);
    await H.wait(200); await H.advLog(40, 0); await H.wait(400);
    // 2) date
    await H.ev((id) => { G.S.gifted[id] = G.S.day; const e = G.game.ents.find(e => e.npc === id); if (e) G.run(() => e.interact(e)); }, id);
    await H.wait(200); await H.advLog(60, 0); await H.wait(1200); await H.advLog(60, 0);
    // 3) confess
    await H.ev((id) => { const S = G.S; S.flags['date_' + id] = S.day; if (G.game.map.id !== (G.People.where(id) || {}).map) return; const e = G.game.ents.find(e => e.npc === id); if (e) G.run(() => e.interact(e)); }, id);
    await H.wait(200); await H.advLog(60, 0); await H.wait(600); await H.advLog(30, 0);
    console.log('  partner:', await H.ev(() => G.S.partner), JSON.stringify(await H.state()));
  }
  await H.shot('l_end');
};
