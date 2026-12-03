// visit every map; use every object type and talk to everyone, at several times of day
module.exports = async (H) => {
  await H.newGame(); await H.adv(10); await H.wait(300);
  const maps = await H.ev(() => Object.keys(G.Maps.defs).filter(k => k !== 'station' && k !== 'car').concat(Object.keys(G.Subway.STATIONS).filter(k => G.Subway.STATIONS[k].map).map(k => 'station:' + k)));
  console.log(maps.join(' '));
  const setups = (process.env.SETUPS || '1:600,5:1250,24:840,58:700').split(',').map(s => s.split(':').map(Number));
  const settle = async (tag) => {
    for (let i = 0; i < 50; i++) {
      const st = await H.ev(() => ({ modal: G.UI.modal, busy: G.game.busy, panel: !document.getElementById('panel').classList.contains('hidden'), ch: !document.getElementById('choices').classList.contains('hidden'), n: document.querySelectorAll('#choices > *').length, mail: !!document.querySelector('.mailbtns'), jobs: G.Jobs.busy(), ride: G.Subway.riding() }));
      if (st.mail) { await H.pg.keyboard.press('1'); await H.wait(60); continue; }
      if (st.panel) { await H.ev(() => { const bs = Array.from(document.querySelectorAll('#panel-body .pbtn')); if (bs.length && Math.random() < 0.5) bs[(Math.random() * bs.length) | 0].click(); else G.UI.closePanel(); }); await H.wait(120); continue; }
      if (!st.modal && !st.busy) return st;
      if (st.ch) { const k = (Math.random() * st.n) | 0; for (let j = 0; j < k; j++) await H.key('ArrowDown', 20); }
      await H.key('z', 30); await H.wait(90);
    }
    console.log('  !! stuck', tag, await H.text(), JSON.stringify(await H.state()));
    return null;
  };
  for (const [day, t] of setups) {
    for (const m of maps) {
      const before = H.errs.length;
      await H.ev(([day, t]) => { const S = G.S; S.sub.rides = 3; S.flags.metRoomies = 1; S.home = S.home || 'apt_bushwick'; if (S.quest === 'arrive') S.quest = 'rent'; S.day = day; S.t = t; S.weather = G.Weather.roll(day); S.money = Math.max(S.money, 600); S.energy = 70; if (G.Jobs.abort) G.Jobs.abort(); if (G.Subway.abort) G.Subway.abort(); G.game.timeStop = 0; }, [day, t]);
      await H.tp(m, 'entry'); await H.wait(350); await settle(m + ' enter');
      const info = await H.ev(() => { const M = G.game.map, ob = {}; for (const k in M.objs) { const o = M.objs[k]; const key = o.type + ':' + (o.kind || o.id || ''); if (!ob[key]) ob[key] = k; } return { objs: ob, ents: G.game.ents.filter(e => e.interact && !e.dead).length }; });
      for (const key in info.objs) {
        if ((await H.ev(() => G.game.map.id)) !== m) { await H.ev(() => { if (G.Jobs.abort) G.Jobs.abort(); if (G.Subway.abort) G.Subway.abort(); G.game.timeStop = 0; }); await H.tp(m, 'entry'); await H.wait(250); await settle(m + ' re'); }
        const [x, y] = info.objs[key].split(',').map(Number);
        const e0 = H.errs.length;
        await H.ev(([x, y]) => { const M = G.game.map, o = M.objs[x + ',' + y]; const h = G.objHandlers[o.type]; if (h) G.run(() => h(o, x, y)); }, [x, y]);
        await H.wait(120); await settle(m + ' obj ' + key);
        if (H.errs.length > e0) console.log('  ^^ error at', m, key, 'day', day, 't', t);
      }
      for (let i = 0; i < info.ents; i++) {
        if ((await H.ev(() => G.game.map.id)) !== m) break;
        const e0 = H.errs.length;
        const nm = await H.ev((i) => { const es = G.game.ents.filter(e => e.interact && !e.dead && !e.isPlayer); const e = es[i]; if (!e) return null; G.run(() => e.interact(e)); return e.npc || e.label || e.name || '?'; }, i);
        if (!nm) break;
        await H.wait(120); await settle(m + ' ent ' + nm);
        if (H.errs.length > e0) console.log('  ^^ error at', m, 'ent', nm, 'day', day, 't', t);
      }
      if (H.errs.length > before) console.log('== errors in', m, 'day', day);
    }
    console.log('setup done', day, t, JSON.stringify(await H.state()));
  }
};
