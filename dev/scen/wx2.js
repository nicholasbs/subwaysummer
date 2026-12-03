module.exports = async (H) => {
  await H.newGame(); await H.adv(10); await H.wait(300);
  const go = async (name, day, t, map, spot, pre) => {
    await H.ev(([day, t]) => { const S = G.S; S.sub.rides = 3; S.flags.metRoomies = 1; S.home = 'apt_bushwick'; S.quest = 'rent'; S.day = day; S.t = t; S.weather = G.Weather.roll(day); S.snow = S.weather.type === 'blizzard' ? 3 : S.weather.type === 'snow' ? 2 : 0; }, [day, t]);
    await H.tp(map, spot); await H.wait(1500); if (pre) await pre(); await H.wait(1200);
    await H.shot('x_' + name);
    console.log(name, JSON.stringify(await H.ev(() => ({ w: G.S.weather, p: G.Weather.precip(), svc: G.Subway.service(), n: G.game.ents.length }))));
  };
  await go('storm', 16, 1000, 'midtown', 'subway_midtown');
  await go('blizzard', 58, 700, 'bushwick', 'subway_bushwick');
  await go('snow_uptown', 51, 1100, 'uptown', 'subway_uptowne');
  await go('july4', 17, 1290, 'coney', 'subway_coney', async () => { await H.wait(1500); });
  await go('blizzard_station', 58, 700, 'station:bushwick', 'stairs', async () => { await H.use(7, 7, 'right'); await H.wait(400); });
};
