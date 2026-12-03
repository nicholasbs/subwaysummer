module.exports = async (H) => {
  const pg = H.pg; const cdp = await pg.context().newCDPSession(pg);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i })) });
  await pg.evaluate(() => { try { localStorage.clear(); } catch (e) {} });
  await pg.touchscreen.tap(195, 687); await H.wait(500);
  await H.shot('tc_creator');
  await pg.touchscreen.tap(195, 672); await H.wait(2200);  // step off
  console.log(await H.state(), await H.text());
  for (let i = 0; i < 8; i++) { await pg.touchscreen.tap(340, 675); await H.wait(350); }
  await H.wait(1500);
  console.log(await H.state(), 'touch=', await H.ev(() => G.I.touch));
  await H.shot('tc_penn');
  // drag stick down for 2.5s
  await touch('touchStart', [[100, 500]]); await H.wait(50);
  await touch('touchMove', [[100, 560]]); await H.wait(700); await H.shot('tc_stick');
  await H.wait(2500);
  await touch('touchEnd', []);
  await H.wait(1200);
  console.log(await H.state());
  await H.shot('tc_out');
  // phone button
  await pg.touchscreen.tap(342, 595); await H.wait(600); await H.shot('tc_phone');
  console.log('modal', await H.ev(() => G.UI.modal));
};
