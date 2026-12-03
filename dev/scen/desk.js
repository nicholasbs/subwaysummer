module.exports = async (H) => {
  await H.shot('k_title');
  await H.newGame(); await H.adv(10); await H.wait(2500);
  await H.walkTo(8, 10); await H.wait(900); await H.adv(5); await H.wait(3500);
  await H.shot('k_midtown');
  await H.key('m'); await H.wait(500); await H.shot('k_phone'); 
};
