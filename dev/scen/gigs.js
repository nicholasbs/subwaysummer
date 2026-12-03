module.exports = async (H) => {
  await H.newGame(); await H.adv(10); await H.wait(300);
  await H.ev(() => { const S = G.S; S.sub.rides = 3; S.home = 'apt_bushwick'; S.flags.metRoomies = 1; S.quest = 'rent'; S.day = 8; S.t = 700; S.weather = G.Weather.roll(8); S.money = 900; });
  // courier
  await H.tp('bushwick', 'door_bikeshop'); await H.wait(600); await H.adv(8, 0);
  await H.key('ArrowUp', 400); await H.wait(600); await H.advLog(20, 0); await H.wait(600);
  console.log('quest:', await H.ev(() => document.getElementById('quest').innerText));
  await H.shot('c_run0');
  for (let i = 0; i < 12; i++) {
    const tgt = await H.ev(() => { const s = G.Jobs.debugRun && G.Jobs.debugRun(); return s; });
    if (!tgt) break;
    await H.ev(([x, y]) => { const p = G.game.player; p.x = x; p.y = y + 2; }, [tgt.x, tgt.y]);
    await H.wait(500); if (i === 1) await H.shot('c_run1');
    await H.advLog(6, i > 4 ? 1 : 0); await H.wait(300);
  }
  await H.wait(600); await H.advLog(10, 0);
  console.log(await H.state());
  // dog walk
  await H.ev(() => { const S = G.S; S.day = 9; S.t = 600; S.weather = G.Weather.roll(9); });
  const w = await H.ev(() => G.People.where('eleanor')); console.log('eleanor', JSON.stringify(w));
  await H.tp(w.map, 'entry'); await H.wait(600); await H.adv(8, 0);
  await H.talk('eleanor'); await H.advLog(30, 0); await H.wait(400);
  await H.talk('eleanor'); await H.advLog(30, 0); await H.wait(600);
  console.log('quest:', await H.ev(() => document.getElementById('quest').innerText));
  await H.shot('dg_walk');
  for (let i = 0; i < 10; i++) {
    const tgt = await H.ev(() => G.Jobs.debugWalk && G.Jobs.debugWalk());
    if (!tgt) break;
    await H.ev(([x, y]) => { const p = G.game.player; p.x = x; p.y = y + 2; }, [tgt.x, tgt.y]);
    await H.wait(900); await H.advLog(12, 0); await H.wait(400);
  }
  await H.talk('eleanor'); await H.advLog(30, 0);
  console.log(await H.state(), await H.ev(() => document.getElementById('quest').innerText));
  // a date
  await H.ev(() => { const S = G.S; S.day = 10; S.t = 900; S.weather = { type: 'clear', from: 0, to: 1560 }; S.met.june = 1; S.hearts.june = 6.5; S.flags.he_june = 9; });
  for (let v = 0; v < 6; v++) {
    await H.ev(() => { G.S.t = 900; G.S.money = 500; G.S.energy = 80; G.run(() => G.People.date('june', null)); });
    await H.wait(300); await H.advLog(60, (i, t) => (/Where are we going|did you have in mind/.test(t) ? v : 0)); await H.wait(1200); await H.advLog(60, 0); await H.wait(500);
    console.log('--', JSON.stringify(await H.state()));
  }
};
