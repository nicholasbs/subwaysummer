module.exports = async (H) => {
  await H.newGame(); await H.adv(10); await H.wait(300);
  await H.ev(() => { G.S.sub.rides = 2; G.S.day = 1; G.S.t = 480; G.S.quest = 'job'; G.S.flags.metRoomies = 1; G.S.home = 'apt_bushwick'; });
  await H.tp('grind', 'entry'); await H.wait(600); await H.advLog(10, 0);
  const d = JSON.parse(await H.dump()); console.log(JSON.stringify(d.objs), JSON.stringify(d.spots), d.ents.join(' '));
  await H.shot('g_cafe');
  await H.talk('tomas'); await H.advLog(30, 0); await H.wait(800); await H.advLog(30, 0); await H.wait(600);
  console.log(await H.state(), await H.ev(() => document.getElementById('quest').innerText));
  await H.shot('g_shift0');
  // play: find stations
  const objs = await H.ev(() => { const o = {}; for (const k in G.game.map.objs) { const v = G.game.map.objs[k]; if (v.type === 'station') o[v.id] = k; if (v.type === 'grind_counter') (o.counter = o.counter || []).push(k); } return o; });
  console.log(JSON.stringify(objs));
  const useAt = async (k, from) => { const [x, y] = k.split(',').map(Number); await H.use(x, y, from); };
  const recipe = { coffee: ['urn'], latte: ['espresso', 'milk'], iced: ['ice', 'urn'], pastry: ['pastry'] };
  for (let i = 0; i < 400; i++) {
    const s = await H.ev(() => { const q = document.getElementById('quest').innerText; const c = G.game.ents.filter(e => e.label === 'Customer').map(e => e.emo || (e.emoteName) || '?'); return { q, c, busy: G.game.busy }; });
    if (!/Served/.test(s.q)) break;
    const want = await H.ev(() => G.Jobs.debug && G.Jobs.debug());
    if (want && want.length) { for (const st of recipe[want[0]]) await useAt(objs[st], 'up'); await useAt(objs.counter[1], 'down'); }
    else await H.wait(700);
    if (i === 6) await H.shot("g_shift1"); if (i % 15 === 0) console.log(s.q.replace(/\n/g, " "), JSON.stringify(want));
  }
  await H.wait(1500); await H.advLog(30, 0); await H.wait(500);
  console.log(await H.state());
  await H.shot('g_done');
};
