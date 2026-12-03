module.exports = async (H) => {
  await H.shot('t1_title');
  await H.pg.click('#title-btns .pbtn:last-child'); await H.wait(400);
  await H.shot('t2_creator');
  await H.pg.fill('input.name', 'Nick'); await H.pg.click('#panel-body .pbtn.big'); await H.wait(1800);
  await H.shot('t3_intro');
  await H.adv(10); await H.wait(2500);
  await H.shot('t4_penn');
  console.log(await H.state());
};
