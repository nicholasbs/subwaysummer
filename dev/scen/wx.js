module.exports = async (H) => {
  await H.newGame(); await H.adv(10); await H.wait(300);
  const go = async (name, day, t, map, spot, wx) => {
    await H.ev(([day, t, wx]) => { const S = G.S; S.sub.rides = 3; S.flags.metRoomies = 1; S.home = 'apt_bushwick'; S.quest = 'rent'; S.day = day; S.t = t; S.weather = wx ? { type: wx } : G.Weather.roll(day); if (wx === 'blizzard' || wx === 'snow') S.snow = 3; else if (G.Time.season(day) !== 'winter') S.snow = 0; }, [day, t, wx]);
    await H.tp(map, spot); await H.wait(1800); await H.advLog(12, 0); await H.wait(1200);
    await H.shot('w_' + name);
    console.log(name, JSON.stringify(await H.ev(() => ({ w: G.S.weather, fest: G.Events.fest && G.Events.fest(), svc: G.Subway.service(), n: G.game.ents.length }))));
  };
  await go('rain_night', 2, 1290, 'midtown', 'subway_midtown', 'storm');
  await go('summer_union', 12, 780, 'union', 'subway_union');
  await go('fall_uptown', 30, 900, 'uptown', 'subway_uptownw');
  await go('halloween', 41, 1200, 'union', 'subway_union');
  await go('blizzard', 58, 700, 'bushwick', 'subway_bushwick', 'blizzard');
  await go('coney_july4', 17, 1290, 'coney', 'subway_coney');
  await go('late_station', 20, 1420, 'station:midtown', 'platform');
  await go('nye', 55, 1430, 'midtown', 'subway_midtown');
};
