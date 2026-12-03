module.exports = async (H) => {
  await H.newGame(); await H.adv(10); await H.wait(300);
  await H.ev(() => { const S = G.S; S.sub.rides = 3; S.home = 'apt_bushwick'; S.flags.metRoomies = 1; S.quest = 'sleep1'; });
  await H.tp('apt_bushwick', 'entry'); await H.wait(500); await H.advLog(40, 0);
  const rich = process.env.POOR ? 0 : 1;
  let lastDay = -1;
  for (let i = 0; i < 100; i++) {
    const st = await H.state();
    if (st.day === lastDay) { console.log('!! day did not advance', JSON.stringify(st), await H.text()); }
    lastDay = st.day;
    const home = await H.ev(() => G.S.home);
    if (st.map !== home) { await H.tp(home, 'entry'); await H.wait(300); }
    await H.ev((rich) => { const S = G.S; S.t = 1300; if (rich) S.money = Math.max(S.money, 2500); else S.money = Math.min(S.money, 300); S.energy = 50; }, rich);
    const bed = await H.ev(() => { for (const k in G.game.map.objs) if (G.game.map.objs[k].type === 'bed') return k; });
    const [x, y] = bed.split(',').map(Number);
    await H.ev(([x, y]) => { const o = G.game.map.objs[x + ',' + y]; G.run(() => G.objHandlers.bed(o, x, y)); }, [x, y]);
    await H.wait(200);
    // advance through sleep + morning; log texts
    for (let k = 0; k < 80; k++) {
      const s2 = await H.ev(() => ({ modal: G.UI.modal, busy: G.game.busy, day: G.S.day, panel: !document.getElementById('panel').classList.contains('hidden') }));
      if (s2.panel) { console.log('  [panel]', (await H.ev(() => document.getElementById('panel').innerText.slice(0, 160).replace(/\n/g, ' | ')))); await H.ev(() => G.UI.closePanel()); await H.wait(100); continue; }
      if (!s2.modal && !s2.busy && s2.day !== st.day) break;
      const t = await H.text(); if (t && s2.day !== st.day) console.log('  d' + s2.day + ' >', t.slice(0, 230));
      await H.key('z', 30); await H.wait(110);
    }
    await H.wait(1500);
    for (let k = 0; k < 40; k++) {
      const s2 = await H.ev(() => ({ modal: G.UI.modal, busy: G.game.busy, panel: !document.getElementById('panel').classList.contains('hidden') }));
      if (s2.panel) { console.log('  [panel]', (await H.ev(() => document.getElementById('panel').innerText.slice(0, 200).replace(/\n/g, ' | ')))); await H.ev(() => G.UI.closePanel()); await H.wait(100); continue; }
      if (!s2.modal && !s2.busy) break;
      const t = await H.text(); if (t) console.log('   >', t.slice(0, 230));
      await H.key('z', 30); await H.wait(110);
    }
    const s3 = await H.ev(() => ({ day: G.S.day, date: G.Time.dowName(G.S.day) + ' ' + G.Time.monthName(G.S.day) + ' ' + G.Time.dom(G.S.day), wx: G.S.weather.type, money: G.S.money, spent: G.S.stats.spent, sms: G.S.sms[0] && (G.S.sms[0].from + ': ' + G.S.sms[0].text).slice(0, 90), home: G.S.home, quest: G.S.quest, snow: G.S.snow, fest: G.Events.fest(), map: G.game.map.id, ended: G.S.flags.ended }));
    console.log(JSON.stringify(s3));
    if (s3.day >= +(process.env.DAYS || 86)) break;
  }
};
