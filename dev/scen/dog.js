module.exports = async (H) => {
  await H.newGame(); await H.adv(10); await H.wait(300);
  await H.ev(() => { const S = G.S; S.sub.rides = 3; S.home = 'apt_bushwick'; S.flags.metRoomies = 1; S.quest = 'rent'; S.day = 9; S.t = 600; S.weather = G.Weather.roll(9); });
  await H.tp('uptown', 'entry'); await H.wait(600); await H.adv(8, 0);
  await H.talk('eleanor'); await H.advLog(30, 0); await H.wait(600);
  for (let i = 0; i < 10; i++) {
    const tgt = await H.ev(() => G.Jobs.debugWalk());
    if (!tgt) break;
    await H.ev(([x, y]) => { const p = G.game.player; p.x = x; p.y = y; }, [tgt.x, tgt.y]);
    await H.wait(900); if (i === 0) await H.shot('dg_walk'); await H.advLog(12, 0); await H.wait(400);
  }
  console.log(await H.ev(() => document.getElementById('quest').innerText));
  await H.talk('eleanor'); await H.advLog(30, 0); await H.wait(500);
  console.log(await H.state(), await H.ev(() => document.getElementById('quest').innerText));
};
