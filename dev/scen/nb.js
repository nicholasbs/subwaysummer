module.exports = async (H) => {
  await H.pg.click('#title-btns .pbtn:last-child'); await H.wait(400);
  await H.pg.click('#panel-body .cc-opts .pbtn:nth-child(3)'); await H.wait(200);
  await H.shot('nb_creator');
  await H.pg.click('#panel-body .pbtn.big'); await H.wait(1800);
  await H.adv(10); await H.wait(2000);
  console.log(await H.pg.evaluate(() => JSON.stringify([G.S.name, G.S.gender, G.S.look.hairStyle])), H.errs);
};
