module.exports = async (H) => {
  await H.newGame(); await H.adv(10); await H.wait(300);
  await H.ev(() => { G.S.sub.rides = 2; G.S.t = 1300; G.S.flags.metRoomies = 1; });
  await H.tp('apt_bushwick', 'entry'); await H.wait(600); await H.advLog(60, 0); await H.wait(500);
  // phone
  await H.key('m'); await H.wait(500); await H.shot('p_today');
  const tabs = await H.ev(() => Array.from(document.querySelectorAll('#panel-tabs > *')).map(e => e.innerText));
  console.log('tabs', tabs);
  for (let i = 1; i < tabs.length; i++) { await H.pg.click('#panel-tabs > *:nth-child(' + (i + 1) + ')'); await H.wait(350); await H.shot('p_tab' + i); }
  await H.key('x'); await H.wait(300);
  await H.ev(() => G.UI.closePanel && G.UI.modal && G.UI.closePanel());
  console.log(await H.state());
  // fridge, bed
  await H.use(0, 2); await H.advLog(8, 0);
  await H.use(12, 4, 'right'); await H.wait(300); console.log(await H.text()); await H.shot('s_bed');
  await H.advLog(30, 0); await H.wait(4000); await H.advLog(30, 0); await H.wait(1500);
  console.log(await H.state());
  await H.shot('s_morning');
  await H.advLog(30, 0);
  // bodega
  await H.tp('bodega', 'entry'); await H.wait(600); await H.advLog(10, 0);
  console.log(await H.dump()); await H.shot('b_bodega');
  await H.talk('hassan'); await H.advLog(20, 0); await H.wait(300); await H.shot('b_shop');
  console.log(await H.state(), await H.ev(() => G.UI.modal + ' ' + document.getElementById('panel').innerText.slice(0, 300)));
};
