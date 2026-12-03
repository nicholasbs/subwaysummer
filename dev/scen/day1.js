module.exports = async (H) => {
  await H.newGame(); await H.adv(10); await H.wait(500);
  console.log(await H.dump());
  // exit penn
  const d = JSON.parse(await H.dump());
  const wk = Object.keys(d.warps)[0].split(',').map(Number);
  await H.at(wk[0], wk[1] - 1, 'down'); await H.key('ArrowDown', 500); await H.wait(900); await H.adv(10);
  console.log(await H.state());
  await H.shot('d1_midtown');
  console.log(await H.dump());
  await H.spot('subway_midtown'); await H.key('ArrowUp', 500); await H.wait(900); await H.adv(10);
  console.log(await H.state());
  await H.shot('d1_station');
  console.log(await H.dump());
};
