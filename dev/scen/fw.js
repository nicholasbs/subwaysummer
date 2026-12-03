module.exports = async (H) => {
  await H.newGame(); await H.adv(10); await H.wait(300);
  await H.ev(() => { const S = G.S; S.sub.rides = 3; S.flags.metRoomies = 1; S.home = 'apt_bushwick'; S.quest = 'rent'; S.day = 17; S.t = 1290; S.weather = G.Weather.roll(17); });
  await H.tp('coney', 'subway_coney'); await H.wait(2500);
  console.log(await H.text()); await H.key('z'); await H.wait(300); await H.key('z'); await H.wait(400); console.log(await H.text()); await H.key('z'); await H.wait(300); await H.key('z');
  await H.wait(4500); await H.shot('fw_show');
  await H.wait(6500); await H.advLog(5); await H.wait(1500); await H.shot('fw_after');
  console.log(await H.state());
};
