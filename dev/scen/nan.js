module.exports = async (H) => {
  await H.newGame(); await H.adv(10); await H.wait(300);
  await H.ev(() => { const S = G.S; S.sub.rides = 3; S.home = 'apt_bushwick'; S.flags.metRoomies = 1; S.quest = 'rent'; S.day = 8; S.t = 700; S.weather = G.Weather.roll(8); });
  for (const m of ['uptown', 'midtown', 'union', 'bushwick', 'coney']) for (let i = 0; i < 3; i++) {
    await H.tp(m, Object.keys(JSON.parse(await H.dump()).spots)[0]); await H.wait(100);
    await H.ev((m) => G.loadMap(m, Object.keys(G.Maps.build(m, G.env(), G.ctx()).spots)[0]), m);
    await H.wait(2500);
    const r = await H.ev(() => JSON.stringify(G.game.ents.filter(e => !(e.x === e.x) || !(e.y === e.y)).map(e => ({ label: e.label, name: e.name, ctor: e.constructor.name, tx: e.tx, ty: e.ty, path: e.path && e.path.length, state: e.state, keys: Object.keys(e).filter(k => typeof e[k] === 'number' && e[k] !== e[k]) }))));
    if (r !== '[]') console.log(m, r);
  }
};
