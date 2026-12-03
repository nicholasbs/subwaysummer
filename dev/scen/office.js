module.exports = async (H) => {
  await H.newGame(); await H.adv(10); await H.wait(300);
  await H.ev(() => { G.S.sub.rides = 2; G.S.day = 1; G.S.t = 560; G.S.quest = 'job'; G.S.flags.metRoomies = 1; G.S.home = 'apt_bushwick'; });
  await H.tp('midtown', 'door_shop:copy'); await H.wait(500); await H.advLog(5, 0);
  await H.key('ArrowUp', 400); await H.wait(600); await H.shot('o_copy');
  console.log('panel:', await H.ev(() => document.getElementById('panel').innerText.slice(0, 300).replace(/\n/g, ' | ')));
  await H.ev(() => { const b = Array.from(document.querySelectorAll('#panel .pbtn')).find(b => /buy|\$/i.test(b.innerText)); if (b) b.click(); else console.error('no buy btn'); });
  await H.pg.click('#panel-body .pbtn').catch(() => {}); await H.wait(300);
  await H.ev(() => G.UI.closePanel()); await H.wait(300); await H.advLog(5, 0);
  console.log('inv', await H.ev(() => JSON.stringify(G.S.inv)));
  await H.tp('office', 'entry'); await H.wait(500); await H.advLog(5, 0);
  const d = JSON.parse(await H.dump()); console.log(JSON.stringify(d.objs), d.ents.join(' '));
  await H.shot('o_office');
  const rk = d.objs.reception.split(' ')[0].split(',').map(Number);
  await H.use(rk[0], rk[1]); await H.advLog(20, 0); await H.wait(300);
  console.log(await H.state(), await H.ev(() => JSON.stringify(G.S.jobs.office)));
  // next weekday
  await H.ev(() => { G.S.day = 2; G.S.t = 570; });
  await H.use(rk[0], rk[1]); await H.advLog(60, 0); await H.wait(300);
  console.log(await H.ev(() => JSON.stringify(G.S.jobs.office)));
  await H.ev(() => { G.S.day = 3; G.S.t = 570; G.S.jobs.office.today = false; });
  const wk = d.objs.workdesk.split(' ')[0].split(',').map(Number);
  await H.use(wk[0], wk[1]); await H.advLog(12, 0); await H.wait(900);
  await H.shot('o_inbox');
  for (let i = 0; i < 200; i++) {
    const open = await H.ev(() => !!document.querySelector('.mailbtns'));
    if (!open) break;
    await H.pg.keyboard.press(['1', '2', '3', '4'][i % 4]); await H.wait(350);
  }
  await H.wait(800); console.log(await H.text()); await H.advLog(30, 0); await H.wait(600); await H.advLog(30, 0);
  console.log(await H.state());
  await H.shot('o_after');
};
