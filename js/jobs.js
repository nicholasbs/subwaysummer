// Jobs: barista (in-world rush), office (inbox triage), bike courier, dog walking.
(function () {
  'use strict';
  const J = (G.Jobs = {});
  const game = G.game, R = G.R, UI = G.UI, T = G.Time, Art = G.Art;
  const hNow = () => G.S.t / 60;

  // =====================================================================
  // BARISTA
  // =====================================================================
  let shift = null;
  const ORDER_NAME = { coffee: 'Drip coffee', latte: 'Latte', iced: 'Iced coffee', pastry: 'Croissant' };
  const HOLD_TEXT = { shot: 'espresso shot — <b>add milk</b>', ice: 'cup of ice — <b>fill at the urn</b>', coffee: 'drip coffee', latte: 'latte', iced: 'iced coffee', pastry: 'croissant' };
  const HOLD_EMO = { shot: 'dots', ice: 'sweat', coffee: 'coffee', latte: 'latte', iced: 'iced', pastry: 'pastry' };
  G.objLabels.station = (o) => (shift ? { espresso: 'Pull', milk: 'Steam', urn: 'Pour', ice: 'Scoop', pastry: 'Grab', trash: 'Toss' }[o.id] : 'Look');
  G.objLabels.grind_counter = () => (shift ? 'Serve' : 'Order'); G.objLabels.gate = 'Open'; G.objLabels.helpwanted = 'Read';
  G.objHandlers.helpwanted = async () => { await G.narr('HELP WANTED. Barista. "Must be nice. Must show up. Latte art a plus but honestly just show up." — ask for Tomás.'); };
  G.objHandlers.station = async (o) => {
    if (!shift) { await G.narr({ espresso: 'A two-group espresso machine, older than you and better maintained.', milk: 'Milk pitchers: whole, oat, and a third one labeled "DO NOT (June\'s)".', urn: 'The drip urn. The lifeblood of Bushwick.', ice: 'An ice bin and a scoop on a chain.', pastry: 'Croissants under glass, delivered at 5 AM by a man nobody has ever seen.', trash: 'Knock box. Full of spent pucks.' }[o.id]); return; }
    setHold(o.id);
  };
  function setHold(station) {
    const h = shift.hold; let n = h, ok = true;
    if (station === 'trash') n = null;
    else if (station === 'espresso') { if (!h) n = 'shot'; else ok = false; }
    else if (station === 'milk') { if (h === 'shot') n = 'latte'; else ok = false; }
    else if (station === 'urn') { if (!h) n = 'coffee'; else if (h === 'ice') n = 'iced'; else ok = false; }
    else if (station === 'ice') { if (!h) n = 'ice'; else ok = false; }
    else if (station === 'pastry') { if (!h) n = 'pastry'; else ok = false; }
    if (!ok) { G.Audio.sfx('nope'); UI.toast(h ? 'Hands full: ' + HOLD_TEXT[h].replace(/<[^>]+>/g, '') + '. (Toss it at the knock box.)' : 'Pull a shot first.'); return; }
    shift.hold = n;
    G.Audio.sfx(station === 'espresso' || station === 'milk' ? 'steam' : station === 'urn' ? 'pour' : 'blip');
    game.player.emote(n ? HOLD_EMO[n] : null, 9999);
    shiftHud();
  }
  function shiftHud() {
    if (!shift) return;
    const left = Math.max(0, Math.ceil(shift.dur - shift.t));
    UI.quest('<b>' + left + 's</b> · Served ' + shift.served + ' · Tips ' + G.fmtMoney(shift.tips) + '<br>Holding: ' + (shift.hold ? HOLD_TEXT[shift.hold] : '<span class="muted">nothing</span>'));
  }
  G.objHandlers.grind_counter = async () => {
    const S = G.S;
    if (shift) return serve();
    const h = hNow();
    if (h < 6.5 || h >= 17) { await G.narr('The chairs are up on the tables. Grind opens at 6:30.'); return; }
    await G.Life.shop('grind');
  };
  function serve() {
    if (!shift.hold) { G.Audio.sfx('nope'); return; }
    const c = shift.custs.find((x) => x.state === 'wait' && x.order === shift.hold);
    if (!c) { G.Audio.sfx('nope'); UI.toast('Nobody ordered that.'); return; }
    const k = G.clamp(c.pat / c.pat0, 0, 1);
    const tip = Math.round((1 + k * 3 + (shift.lvl * 0.5)) * (Math.random() < 0.15 ? 2 : 1));
    shift.tips += tip; shift.served++; shift.hold = null; game.player.emote(null);
    c.state = 'leave'; c.ent.emote(k > 0.5 ? 'heart' : 'money', 1.5);
    G.Audio.sfx('coin'); G.World.spark(c.ent.x, c.ent.y - 20, '#ffd060', 6);
    const M = game.map, e = M.spots.entry;
    c.ent.goto(e.x * 16 + 8, (e.y + 1) * 16, 60).then(() => c.ent.remove());
    shiftHud();
  }
  function spawnCustomer() {
    const M = game.map, e = M.spots.entry;
    const kinds = shift.lvl === 0 && shift.t < 20 ? ['coffee', 'pastry', 'coffee', 'latte'] : ['coffee', 'latte', 'latte', 'iced', 'pastry'];
    const order = G.pick(kinds);
    const spec = Art.randomPerson(Math.random, G.pick(['hip', 'hip', null, 'suit']));
    const ent = new G.Person(spec, e.x * 16 + 8, e.y * 16 + 10, { dir: 'up', solid: false, speed: 55 });
    ent.label = 'Customer'; ent.interact = null;
    G.addEnt(ent);
    const pat0 = (shift.first ? 34 : 26) - Math.min(8, shift.lvl * 2);
    shift.custs.push({ ent, order, pat: pat0, pat0, state: 'walk', slot: -1 });
  }
  function shiftTick(dt) {
    const M = game.map;
    if (game.busy || UI.modal) return;
    shift.t += dt;
    shift.spawnT -= dt;
    const waiting = shift.custs.filter((c) => c.state !== 'leave');
    if (shift.spawnT <= 0 && waiting.length < 4 && shift.t < shift.dur - 6) { spawnCustomer(); shift.spawnT = Math.max(3.2, 7.5 - shift.lvl * 0.7 - shift.t * 0.03) * (0.7 + Math.random() * 0.6); }
    // queue slots
    let slot = 0;
    for (const c of shift.custs) {
      if (c.state === 'leave') continue;
      if (c.slot !== slot) { c.slot = slot; const q = M.queue[slot]; c.state = 'walk'; c.ent.gotoTile(q.x, q.y, 55).then(() => { if (c.state === 'walk') { c.state = 'wait'; c.ent.face('up'); c.ent.emote(c.order, 9999); } }); }
      if (c.state === 'wait') {
        c.pat -= dt;
        if (c.pat < c.pat0 * 0.3 && !c.angry) { c.angry = true; c.ent.spr.lift = 0; }
        if (c.angry) c.ent.x += Math.sin(shift.t * 30) * 0.3;
        if (c.pat <= 0) { c.state = 'leave'; shift.miss++; c.ent.emote('anger', 1.5); G.Audio.sfx('nope'); const e = M.spots.entry; c.ent.goto(e.x * 16 + 8, (e.y + 1) * 16, 70).then(() => c.ent.remove()); }
      }
      slot++;
    }
    shift.custs = shift.custs.filter((c) => !c.ent.dead);
    if (((shift.t * 2) | 0) !== (((shift.t - dt) * 2) | 0)) shiftHud();
    if (shift.t >= shift.dur && !shift.ending) { shift.ending = true; G.run(endShift); }
  }
  async function startShift() {
    const S = G.S, jb = S.jobs.barista, M = game.map, p = game.player;
    jb.today = true;
    await UI.fade(true, 250);
    const b = M.spots.behind; p.x = b.x * 16 + 8; p.y = b.y * 16 + 12; p.face('down'); p.sync();
    game.ents.slice().forEach((e) => { if (e.npc === 'tomas' || e.npc === 'june') e.remove(); });
    await UI.fade(false, 250);
    if (!jb.shifts) {
      await G.say('june', 'First shift! Okay. Customers show what they want in a little bubble. Make it at the stations behind you, then hand it over the counter. Just tap a station, then tap the counter.');
      await G.say('june', 'Drip is just the urn. Latte: pull a shot, then steam milk. Iced: scoop ice, THEN the urn. Croissants are in the case. You\'ve got two hands and one of them is decorative, so: one thing at a time.');
    }
    shift = { t: 0, dur: 75, served: 0, tips: 0, miss: 0, hold: null, custs: [], spawnT: 1.2, lvl: jb.level, first: !jb.shifts };
    game.timeStop = 1; game.noSave = true;
    G.Audio.music('work');
    UI.banner('MORNING RUSH', 'Tap a station · then tap the counter');
    shiftHud();
  }
  async function endShift() {
    const S = G.S, jb = S.jobs.barista, M = game.map, p = game.player;
    const sh = shift; shift = null;
    p.emote(null);
    sh.custs.forEach((c) => c.ent.remove());
    game.timeStop = 0; game.noSave = false;
    UI.banner('SHIFT OVER', sh.served + ' served · ' + sh.miss + ' walked out');
    await UI.fade(true, 400);
    const e = M.spots.entry; p.x = e.x * 16 + 8; p.y = (e.y - 1) * 16 + 12; p.face('up'); p.sync();
    G.passTime(240); G.energy(-16 - sh.miss);
    const wage = [15, 17, 20][jb.level] * 4;
    jb.shifts++;
    G.World.spawnNPCs();
    await UI.fade(false, 400);
    G.refreshQuest();
    const good = sh.served >= 9 && sh.miss <= 1;
    await G.say('tomas', sh.miss >= 4 ? 'Rough one. People left. It happens. Tomorrow you\'ll be faster — or I\'ll be sadder.' : good ? 'That was a real shift. You see the line? There was no line. That\'s the job.' : 'Not bad. You kept your head. The speed comes.');
    G.money(wage, 'wages'); if (sh.tips) G.money(sh.tips, 'tips');
    if (S.met.june) G.People.heart('june', 0.15, true);
    G.People.heart('tomas', good ? 0.3 : 0.1, true);
    if ((jb.level === 0 && jb.shifts >= 5) || (jb.level === 1 && jb.shifts >= 12)) {
      jb.level++;
      await G.say('tomas', jb.level === 1 ? 'Five shifts and you haven\'t quit or cried in the walk-in. I\'m bumping you to seventeen an hour.' : 'You\'re shift lead now. Twenty an hour. It\'s the same job, but now when the grinder breaks, it\'s your fault.');
      G.Audio.sfx('levelup'); G.Events.moment('promo');
    }
    G.Events.music();
    G.save();
  }
  async function offerShift(who) {
    const S = G.S, jb = S.jobs.barista, h = hNow();
    if (jb.today) { await G.say(who, 'You already worked today. Go have a life. That\'s an order.'); return true; }
    if (h < 6.5 || h > 15) { await G.say(who, 'Shifts start between 6:30 and 3. Come back then.'); return true; }
    if (S.energy < 15) { await G.say(who, 'You look dead on your feet. I\'m not putting you near the steam wand. Eat something.'); return true; }
    const c = await G.ask(who, 'You want a shift? Four hours, ' + G.fmtMoney([15, 17, 20][jb.level]) + ' an hour plus tips.', ['Clock in', 'Not right now'], { cancel: 1 });
    if (c === 0) await startShift();
    return true;
  }
  J.tomas = async function (ent, first) {
    const S = G.S, jb = S.jobs.barista;
    if (!jb.hired) {
      const c = await G.ask('tomas', 'You here about the sign? Fifteen an hour, plus tips, plus all the day-old croissants you can carry. You ever worked a bar?', ['"No, but I learn fast."', '"I once made a pour-over at a party."', 'Not right now'], { cancel: 2 });
      if (c === 2 || c === undefined) return true;
      await G.say('tomas', c === 0 ? 'Good. Honest. I can teach coffee. I can\'t teach honest.' : 'Ha! Okay. That\'s the worst answer I\'ve heard and you said it with confidence. You\'ll do fine here.');
      await G.say('tomas', 'You\'re hired. Come in any morning — any time before three — and talk to me or come through the gate. June will show you the bar.');
      jb.hired = true; S.cred += 2;
      G.Audio.sfx('levelup'); G.Events.moment('job');
      if (S.quest === 'job') G.setQuest('rent');
      if (hNow() >= 6.5 && hNow() <= 15 && S.energy >= 15) { await G.say('tomas', 'Actually — the line\'s about to be out the door. You free right now?'); return offerShift('tomas'); }
      return true;
    }
    if (first) return true;
    const c = await G.ask('tomas', 'What do you need?', ['Work a shift', 'Just saying hi'], { cancel: 1 });
    if (c === 0) return offerShift('tomas');
    return false;
  };
  G.objHandlers.gate = async () => {
    if (shift) return;
    if (!G.S.jobs.barista.hired) { await G.narr('A little swinging gate: EMPLOYEES ONLY. You are, at present, not an employee.'); return; }
    if (hNow() < 6.5 || hNow() >= 17) { await G.narr('Nobody\'s here to clock you in.'); return; }
    await offerShift('tomas');
  };

  // =====================================================================
  // OFFICE
  // =====================================================================
  G.objLabels.reception = 'Talk'; G.objLabels.workdesk = 'Work'; G.objLabels.freecoffee = 'Coffee'; G.objLabels.officefridge = 'Open'; G.objLabels.officepizza = 'Look';
  const RECEP = { name: 'Front Desk', spec: { skin: '#e8b890', hair: '#2a2238', hairStyle: 'pony', top: '#f4f1e8', bottom: '#2a2238', headphones: '#5a5d6a', indoor: true } };
  function nextWeekday(d) { let n = d + 1; while (T.dow(n) >= 5) n++; return n; }
  G.objHandlers.reception = async () => {
    const S = G.S, of = S.jobs.office, dow = T.dow(S.day);
    if (of.hired) { await G.say(RECEP, G.pick(['Morning! Brenda\'s already in. She\'s been "circling back" since seven.', 'There are bagels in the kitchen. There WERE bagels in the kitchen.', 'Loopr, please hold. Loopr, please hold. Loopr — oh, hi. Go on in.'])); return; }
    if (dow >= 5) { await G.narr('The front desk is empty. A sign: "Loopr is closed weekends. We believe in work-life synergy."'); return; }
    if (of.interview !== null && of.interview !== undefined && S.day >= of.interview) {
      if (S.day > of.interview) { await G.say(RECEP, 'Your interview was... not today. I\'ll see if Brenda can squeeze you in. Try not to miss this one.'); }
      if (hNow() > 16) { await G.say(RECEP, 'Brenda\'s gone for the day. Come back tomorrow before noon.'); of.interview = nextWeekday(S.day); return; }
      await G.say(RECEP, 'Brenda will see you now. Good luck. She likes eye contact and the word "ownership."');
      return interview();
    }
    if (of.applied && S.day < of.interview) { await G.say(RECEP, 'Your interview\'s ' + T.dowName(of.interview) + '. Before noon. Wear a shirt with buttons.'); return; }
    if (S.flags.rejected && S.day < S.flags.rejected + 3) { await G.say(RECEP, 'We\'re keeping your résumé on file. Give it a few days before you try again.'); return; }
    if (!G.has('resume')) { await G.say(RECEP, 'Welcome to Loopr. Are you here about the Associate Coordinator role? I\'ll need a résumé. Paper. Brenda prints everything. ...There\'s a copy shop on Seventh.'); if (!S.flags.knowOffice) { S.flags.knowOffice = 1; G.refreshQuest(); } return; }
    await G.say(RECEP, 'A résumé! On paper! Brenda\'s going to love you. Let me see when she\'s free...');
    G.give('resume', -1);
    of.applied = true; of.interview = nextWeekday(S.day);
    await G.say(RECEP, 'Okay: ' + T.dowName(of.interview) + ', any time before noon. Don\'t be late. She notices late.');
    G.sms('Loopr HR', 'Your interview for Associate Coordinator is confirmed for ' + T.dowName(of.interview) + ' morning. We\'re excited to synergize!');
    G.setQuest('interview');
  };
  async function interview() {
    const S = G.S, of = S.jobs.office;
    let score = 0;
    await G.say('brenda', 'So! {name}. Thanks for coming in. I\'ll be honest, the title is "Associate Coordinator." Nobody knows what it means. Not even me. Let\'s begin.');
    S.met.brenda = S.met.brenda || S.day + 1;
    let c = await G.ask('brenda', 'Tell me about a time you faced a challenge.', ['"I moved to New York with two bags and no job."', '"I once assembled a bookshelf with no instructions."', '"This interview."']);
    if (c === 0) { score += 2; await G.say('brenda', 'Ha! Okay. That\'s real. I respect that. I did the same thing in \'09.'); } else if (c === 1) { score += 1; await G.say('brenda', 'Resourceful. I\'ll put down "self-starter."'); } else await G.say('brenda', '...I\'m going to write "honest" and move on.');
    c = await G.ask('brenda', 'Where do you see yourself in five years?', ['"Honestly? Able to afford a one-bedroom."', '"In your chair. Respectfully."', '"I try not to look."']);
    if (c === 0) { score += 2; await G.say('brenda', 'A dreamer AND a realist. That\'s the whole job.'); } else if (c === 1) { score += 1; await G.say('brenda', 'Bold. I\'d be threatened, but I\'m planning to be in a bigger chair by then.'); } else await G.say('brenda', 'Mm. Relatable. Not hireable, but relatable.');
    c = await G.ask('brenda', 'Last one. A client sends an angry email at 4:59 PM on a Friday. What do you do?', ['Reply right away, calm and clear', 'Forward it to you and run', 'Reply-all with a meme']);
    if (c === 0) { score += 2; await G.say('brenda', 'Correct. That\'s the correct answer. You\'d be amazed how few people get that.'); } else if (c === 1) { score += 1; await G.say('brenda', 'Technically that IS our escalation process.'); } else await G.say('brenda', 'We had a guy who did that. We HAD a guy.');
    G.passTime(50);
    if (score >= 3) {
      const lv = G.Data.OFFICE_LEVELS[0];
      await G.say('brenda', 'I\'m going to stop you there — you\'re hired. ' + G.fmtMoney(lv.pay) + ' a day, Monday to Friday, 9:30 sharp. Your desk is the one by the window that doesn\'t open.');
      await G.say('brenda', 'The job is email. You answer the ones that need answers, forward the ones that aren\'t yours, flag what\'s important, delete the rest. Welcome to the family!');
      of.hired = true; of.interview = null; of.start = S.day; S.cred += 3;
      G.Audio.sfx('levelup'); G.Events.moment('office'); if (!S.moments.job) G.Events.moment('job');
      if (S.quest === 'interview' || S.quest === 'job') G.setQuest('rent');
      G.sms('mom', 'A REAL JOB!! With a DESK!! Your father is telling the neighbors. Do they give you health insurance? Ask about dental.');
    } else {
      await G.say('brenda', 'Well! This was fun. We\'ll keep your résumé on file. That\'s a real file. I\'ve seen it.');
      of.applied = false; of.interview = null; S.flags.rejected = S.day;
      await G.narr('You did not get it. The elevator ride down takes eleven years. (You can print a new résumé and try again in a few days.)');
      if (S.quest === 'interview') G.setQuest('job');
    }
    return true;
  }
  J.brenda = async function (ent, first) {
    const S = G.S, of = S.jobs.office;
    if (!of.hired) {
      if (of.interview !== null && of.interview !== undefined && S.day >= of.interview) { await interview(); return true; }
      if (!first) { await G.say('brenda', 'Are you my 2 o\'clock? No? Then check in at the front desk, please. We love process here.'); return true; }
      return true;
    }
    return false;
  };
  function inbox(secs, level) {
    return new Promise((resolve) => {
      const deck = G.shuffle(G.Data.EMAILS.slice());
      let i = 0, good = 0, bad = 0, left = secs, done = false, last = performance.now();
      const pn = UI.panel('INBOX (' + (99 + level * 40) + '+)', { noClose: true, tabs: [{ label: 'Triage', render() {} }] });
      UI.$('panel-tabs').innerHTML = '';
      const body = pn.body;
      const bar = UI.el('div', 'timerbar', '<div></div>'), mail = UI.el('div', 'mail'), btns = UI.el('div', 'mailbtns'), stat = UI.el('div', 'muted center', '');
      btns.style.gridTemplateColumns = '1fr 1fr';
      body.appendChild(bar); body.appendChild(mail); body.appendChild(btns); body.appendChild(stat);
      const show = () => { const e = deck[i % deck.length]; mail.innerHTML = '<div class="from">From: ' + UI.esc(e[0]) + '</div><div class="subj">' + UI.esc(e[1]) + '</div><div class="body">' + UI.esc(e[2]).replace('{first_name}', '{first_name}') + '</div>'; stat.innerHTML = '✔ ' + good + ' &nbsp; ✘ ' + bad; };
      const act = (a) => {
        if (done) return;
        const e = deck[i % deck.length];
        if (e[3] === a) { good++; G.Audio.sfx('right'); mail.classList.remove('flash-ok', 'flash-bad'); void mail.offsetWidth; mail.classList.add('flash-ok'); }
        else { bad++; left -= 1.5; G.Audio.sfx('wrong'); mail.classList.remove('flash-ok', 'flash-bad'); void mail.offsetWidth; mail.classList.add('flash-bad'); UI.toast('That one wanted: ' + G.Data.EMAIL_LABEL[e[3]]); }
        i++; show();
      };
      ['reply', 'fwd', 'flag', 'del'].forEach((a) => btns.appendChild(UI.btn(G.Data.EMAIL_LABEL[a], () => act(a), 'alt')));
      const keys = (ev) => { const m = { '1': 'reply', '2': 'fwd', '3': 'flag', '4': 'del', r: 'reply', f: 'fwd', g: 'flag', d: 'del' }[ev.key]; if (m) act(m); };
      window.addEventListener('keydown', keys);
      show();
      const tick = (now) => {
        if (done) return;
        left -= (now - last) / 1000; last = now;
        bar.firstChild.style.width = Math.max(0, (left / secs) * 100) + '%';
        if (left <= 0) { done = true; window.removeEventListener('keydown', keys); UI.closePanel(); resolve({ good, bad }); return; }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }
  G.objHandlers.workdesk = async () => {
    const S = G.S, of = S.jobs.office, h = hNow(), dow = T.dow(S.day);
    if (!of.hired) { await G.narr('An empty desk by a window that doesn\'t open. A sticky note on the monitor: "RESERVED: new hire (TBD)".'); return; }
    if (dow >= 5) { await G.narr('It\'s the weekend. The office hums to itself. Go outside.'); return; }
    if (of.today) { await G.narr('You\'re done for the day. The inbox will regenerate overnight, like a starfish.'); return; }
    if (h < 8.5) { await G.narr('Nobody\'s in yet. You could be the first one here. You decide against setting that precedent.'); return; }
    if (h > 14.5) { await G.narr('It\'s too late to pretend you were here all day.'); return; }
    const late = h > 10.2;
    const c = await G.ask(null, late ? 'It\'s ' + T.clock(S.t) + '. You are late. Brenda is pretending not to look at the clock.' : 'Your desk. Your chair. Your 114 unread emails.', ['Start working', 'Not yet'], { cancel: 1 });
    if (c !== 0) return;
    of.today = true; if (late) of.late++;
    G.Audio.music('work');
    if (!of.days) await G.narr('TRIAGE YOUR INBOX: read each email and pick the right move. Answer people. Forward what isn\'t yours. Flag deadlines. Delete junk. Fast.');
    const res = await inbox(40, of.level);
    const score = res.good - res.bad;
    of.score = (of.score || 0) + score;
    // lunch
    await UI.fade(true, 300); G.passTime(Math.max(0, 12.5 * 60 - S.t)); await UI.fade(false, 300);
    const lunchOpts = [];
    if (S.met.priya) lunchOpts.push({ label: 'Halal cart with Priya', sub: '$8', id: 'priya' });
    if (S.met.marcus) lunchOpts.push({ label: 'Dollar slices with Marcus', sub: '$3', id: 'marcus' });
    lunchOpts.push({ label: 'Sad desk salad', sub: '$14', id: 'salad' }, { label: 'Skip lunch, keep working', id: 'skip' });
    const lc = lunchOpts[await G.ask(null, 'Lunch. The best forty minutes of the nine hours.', lunchOpts)].id;
    if (lc === 'priya') { G.money(-8, 'lunch'); G.energy(40); G.People.heart('priya', 0.35); await G.say('priya', G.pick(['White sauce, hot sauce, and gossip. Okay so you did NOT hear this from me—', 'I come here for the chicken and to not look at a screen for twenty minutes.'])); }
    else if (lc === 'marcus') { G.money(-3, 'lunch'); G.energy(30); G.People.heart('marcus', 0.35); await G.say('marcus', G.pick(['Two slices, standing up, napkin as a plate. This is the executive lunch.', 'Fold it. FOLD it. There you go. Now you\'re from here.'])); }
    else if (lc === 'salad') { G.money(-14, 'lunch'); G.energy(26); await G.narr('Fourteen dollars of leaves, eaten over your keyboard. A crouton falls between the keys. It lives there now.'); }
    else { G.energy(-6); of.score += 2; await G.narr('You power through. Brenda notices. Your stomach also notices.'); }
    await UI.fade(true, 400);
    await G.narr(G.pick(['The afternoon is one long meeting that could have been an email, about an email that could have been nothing.', 'Afternoon: a "brainstorm." Somebody writes SYNERGY on the whiteboard and underlines it twice. It is never erased.', 'You spend the afternoon in a spreadsheet so wide it has weather.']));
    G.passTime(Math.max(0, 17.5 * 60 - S.t)); G.energy(-14);
    await UI.fade(false, 400);
    const lv = G.Data.OFFICE_LEVELS[of.level];
    let pay = lv.pay; if (late) pay = Math.round(pay * 0.85);
    of.days++;
    await G.say('brenda', score >= 13 ? 'Inbox ZERO? In this economy? I\'m putting your name on the kudos board.' : score >= 7 ? 'Solid day. Good hustle. Great ownership.' : 'So... a little behind on email. Let\'s make tomorrow a "growth opportunity."');
    G.money(pay, 'salary' + (late ? ' (docked: late)' : ''));
    G.People.heart('brenda', score >= 13 ? 0.3 : score >= 7 ? 0.15 : -0.1, true);
    // promotion: every 5 days with decent average
    const need = [5, 11, 18, 26][of.level];
    if (need && of.days >= need && of.score / of.days >= 7.5 && of.level < 4) {
      of.level++;
      const nl = G.Data.OFFICE_LEVELS[of.level];
      await G.say('brenda', 'Before you go — we\'re promoting you. You are now "' + nl.title + '." It\'s ' + G.fmtMoney(nl.pay) + ' a day and a slightly better chair. Don\'t tell the others about the chair.');
      G.Audio.sfx('levelup'); G.Events.moment('promo'); S.cred += 3;
    }
    G.Events.music(); G.save();
  };
  G.objHandlers.freecoffee = async () => {
    const S = G.S;
    if (!S.jobs.office.hired) { await G.narr('The office coffee machine. A sign: "FOR LOOPR FAMILY ONLY." You are not yet family.'); return; }
    if (S.caffeine >= 4) { await G.narr('Your hands are vibrating at a frequency only dogs can hear. No more coffee.'); return; }
    await G.narr('Free office coffee. It tastes like a pencil. It is free.');
    G.energy(8); S.caffeine++; G.Audio.sfx('pour'); G.passTime(4);
  };
  G.objHandlers.officefridge = async () => {
    const S = G.S;
    const c = await G.ask(null, 'The office fridge. Inside: nine salad dressings, a birthday cake from an unknown era, and a yogurt labeled "PRIYA — DO NOT."', ['Eat the yogurt', 'Close the fridge'], { cancel: 1 });
    if (c === 0) { G.energy(10); await G.narr('It is delicious. It tastes like crime.'); if (S.met.priya) G.People.heart('priya', -0.4); S.flags.yogurt = (S.flags.yogurt || 0) + 1; G.sms('Kitchen Fridge', 'WHO ATE MY YOGURT. It was LABELED. —P', true); }
  };
  G.objHandlers.officepizza = async () => {
    const S = G.S;
    if (T.dow(S.day) === 4 && S.jobs.office.hired && S.flags.pizzaDay !== S.day) { S.flags.pizzaDay = S.day; await G.narr('Friday. Leftover pizza from a meeting you weren\'t in. Cold, a little stiff, absolutely free.'); G.energy(20); G.Audio.sfx('item'); return; }
    await G.narr('An empty conference table. On Fridays there is sometimes leftover pizza. Today there is only a dry-erase marker with no cap.');
  };
  // daily accounting (called at day rollover, before day++)
  J.dayEnd = function (S) {
    const of = S.jobs.office, dow = T.dow(S.day);
    if (of.hired && dow < 5 && !of.today && S.day > (of.start || 0) && G.Weather.current() !== 'blizzard' && S.weather.type !== 'blizzard') {
      of.missed++;
      if (of.missed >= 4) { of.hired = false; of.missed = 0; of.applied = false; of.level = Math.max(0, of.level - 1); G.sms('brenda', 'Hi! We\'re "transitioning you out of the Loopr family," effective now. Your badge has been deactivated. Best of luck on your journey!!'); }
      else G.sms('brenda', G.pick(['Missed you today! Everything okay? (That is ' + of.missed + ' this month. HR counts. I don\'t. HR does.)', 'No-show today?? Let\'s "sync" tomorrow. 9:30. Sharp.']));
    }
    if (dow === 6) of.missed = Math.max(0, of.missed - 1);
    of.today = false; S.jobs.barista.today = false; S.jobs.dogs.today = false; S.jobs.courier.today = 0;
  };

  // =====================================================================
  // COURIER
  // =====================================================================
  let run = null;
  const PICKUPS = [['Tacos El Jefe', 17, 27], ['Sunny\'s Deli', 'door_bodega'], ['Grind', 'door_grind'], ['Lucky\'s (wings)', 'door_luckys']];
  const DROPS = ['a fourth-floor walk-up', 'a loft with a "NO MENUS" sign', 'a guy who meets you on the stoop in a robe', 'a recording studio — the door opens one inch', 'a birthday party for a dog', 'someone who is, visibly, in the middle of a breakup'];
  G.actions.bikeshop = async function () {
    const S = G.S;
    if (run) return;
    const h = hNow();
    const c = await G.ask({ name: 'Spoke & Word' }, 'A bike shop that smells like rubber and chain lube. A corkboard by the door: "RIDERS WANTED — food delivery, paid per drop, tips are yours. Loaner bike provided. Helmet strongly suggested."', ['Do a delivery run', 'Leave'], { cancel: 1 });
    if (c !== 0) return;
    if (h < 10.5 || h > 22.5) { await G.narr('The dispatcher shrugs. "Nobody\'s ordering right now. Come back between 11 and 10."'); return; }
    if (S.energy < 18) { await G.narr('"You look like you\'d fall off the bike. Eat something first."'); return; }
    if (G.Weather.current() === 'blizzard') { await G.narr('"In THIS? Kid, even the app is closed."'); return; }
    await G.narr('The dispatcher hands you an insulated bag and a bike with one working brake. "Pick up, drop off, don\'t die. The timer\'s real."');
    startRun();
  };
  function spotXY(M, s) { if (typeof s[1] === 'string') { const sp = M.spots[s[1]]; return { x: sp.x * 16 + 8, y: sp.y * 16 + 12 }; } return { x: s[1] * 16 + 8, y: s[2] * 16 + 12 }; }
  function dropSpots(M) { return Object.keys(M.spots).filter((k) => k.indexOf('door_') === 0).map((k) => M.spots[k]).concat(Object.values(M.npcSpots).filter((s) => M.isWalk(s.x, s.y))); }
  function startRun() {
    const M = game.map;
    run = { n: 0, earned: 0, stage: 'pickup', t: 0, limit: 0, marker: new R.Sprite(Art.marker('#f0c43c'), 12, 14, { zb: 0.2 }) };
    game.speedMul = 1.55; game.noSave = true;
    nextLeg();
  }
  function nextLeg() {
    const M = game.map, p = game.player;
    if (run.stage === 'pickup') {
      const pk = G.pick(PICKUPS); run.from = pk[0]; run.target = spotXY(M, pk);
      run.limit = 0; run.label = 'Pick up at <b>' + pk[0] + '</b>';
    } else {
      const ds = dropSpots(M).filter((s) => Math.hypot(s.x * 16 - p.x, s.y * 16 - p.y) > 130);
      const d = G.pick(ds); run.target = { x: d.x * 16 + 8, y: d.y * 16 + 12 };
      const dist = Math.hypot(run.target.x - p.x, run.target.y - p.y);
      run.limit = 9 + dist / 38; run.t = 0; run.label = 'Deliver to the <b>marker</b>';
    }
    run.marker.x = run.target.x; run.marker.y = run.target.y - 4;
  }
  function runTick(dt) {
    const p = game.player, S = G.S;
    if (game.busy || UI.modal) return;
    if (game.map.key !== 'bushwick') { endRun(true); return; }
    run.marker.lift = 18 + Math.sin(performance.now() / 200) * 3;
    const d = Math.hypot(p.x - run.target.x, p.y - run.target.y);
    // arrow hint
    const dx = run.target.x - p.x, dy = run.target.y - p.y;
    const arrow = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? '→' : '←') : dy > 0 ? '↓' : '↑';
    if (run.stage === 'drop') { run.t += dt; }
    const left = run.limit ? Math.max(0, Math.ceil(run.limit - run.t)) : null;
    UI.quest(run.label + ' ' + arrow + (left !== null ? ' · <b>' + left + 's</b>' : '') + ' · Earned ' + G.fmtMoney(run.earned));
    S.energy = Math.max(0, S.energy - dt * 0.35);
    if (d < 16) {
      if (run.stage === 'pickup') { run.stage = 'drop'; G.Audio.sfx('item'); p.emote('bag', 1.2); nextLeg(); }
      else {
        const k = G.clamp(1 - run.t / run.limit, 0, 1), late = run.t > run.limit;
        const wet = G.Weather.precip();
        const pay = Math.round((9 + (late ? 0 : 4 + k * 12)) * (wet ? 1.6 : 1));
        run.earned += pay; run.n++; S.jobs.courier.runs++;
        G.money(pay, late ? 'delivery (late — no tip)' : 'delivery + tip');
        G.World.spark(p.x, p.y - 16, '#ffd060', 8);
        UI.toast('Delivered ' + run.from + ' to ' + G.pick(DROPS) + '.');
        if (!S.moments.courier) G.Events.moment('courier');
        run.stage = 'pickup';
        if (run.n >= 4 || S.energy < 10) { endRun(false); return; }
        G.run(async () => { const c = await G.choose(['Another delivery', 'Call it — return the bike'], { title: 'Run ' + run.n + ' of 4 done' }); if (c === 0) nextLeg(); else endRun(false); });
      }
    }
  }
  function endRun(abandoned) {
    if (!run) return;
    run.marker.remove();
    const earned = run.earned; run = null;
    game.speedMul = 1; game.noSave = false;
    G.refreshQuest();
    if (abandoned) UI.toast('You left your delivery zone. The dispatcher texts a single thumbs-down.', null, 'bad');
    else UI.toast('Run complete: ' + G.fmtMoney(earned) + ' earned. Your thighs are filing a complaint.', 'dollar');
    G.S.cred += 1; G.save();
  }

  // =====================================================================
  // DOG WALKING
  // =====================================================================
  let walk = null;
  const BISCUIT = { col: '#f4f1e8', col2: '#d8a85a', big: false, spot: true, collar: '#d8473d' };
  G.People.defs.eleanor.onSpawn = function (n) {
    if (walk) return;
    const d = new G.World.Dog(BISCUIT, n.x + 12, n.y + 2, n); d.lag = 14; d.biscuit = true;
    d.interact = async () => { G.Audio.sfx('bark'); d.emote('heart'); await G.narr('Biscuit sniffs your shoe with the thoroughness of a customs agent.'); }; d.label = 'Pet';
    G.addEnt(d);
    const rm = n.remove.bind(n); n.remove = () => { rm(); if (!walk || walk.dog !== d) d.remove(); };
  };
  J.eleanor = async function (ent, first) {
    const S = G.S, dg = S.jobs.dogs;
    if (walk) {
      if (walk.idx < walk.stops.length) { await G.say('eleanor', 'He hasn\'t seen the whole park yet, darling. He\'ll know. He always knows.'); return true; }
      const tip = Math.min(20, Math.round(dg.love * 2)) + (walk.bagged ? 5 : 0);
      await G.say('eleanor', walk.bagged ? 'Look at that face! He\'s exhausted. He adores you. Here — and a little extra for being a good citizen.' : 'There\'s my boy. Thank you, dear. Same time tomorrow?');
      walk.dog.owner = ent; walk.dog.lag = 14; walk.dog.speed = 75; walk.marker.remove(); walk = null; game.noSave = false;
      G.money(40 + tip, 'dog walking'); dg.walks++; dg.love = Math.min(10, dg.love + 1);
      G.People.heart('eleanor', 0.4); G.Events.moment('dogwalk'); G.refreshQuest(); G.passTime(10); G.save();
      return true;
    }
    if (!dg.hired) {
      const c = await G.ask('eleanor', 'Biscuit needs his constitutional and my hip has opinions. Forty dollars to walk him through the park. He\'ll show you the route — he\'s very particular.', ['"I\'d love to."', 'Not today'], { cancel: 1 });
      if (c !== 0) return true;
      dg.hired = true; S.cred += 1;
    } else {
      if (first) return true;
      if (dg.today) return false;
      const c = await G.ask('eleanor', 'Biscuit has been staring at the door since six. Will you take him?', ['Walk Biscuit ($40)', 'Just visiting'], { cancel: 1 });
      if (c !== 0) return false;
    }
    if (G.Weather.precip()) { await G.say('eleanor', 'In this weather? He won\'t go. He\'ll stand under the awning and look at me like I\'ve betrayed him. Come back when it\'s dry.'); return true; }
    dg.today = true;
    const dog = game.ents.find((e) => e.biscuit);
    if (!dog) return true;
    const M = game.map;
    const stops = G.shuffle(['lawn', 'dogSpot', 'terrace', 'chess']).slice(0, 3).map((k) => M.npcSpots[k]);
    walk = { dog, stops, idx: 0, marker: new R.Sprite(Art.marker('#ee7fb0'), 12, 14, { zb: 0.2 }), bagged: 0, cool: 0 };
    dog.owner = game.player; dog.lag = 15; dog.speed = 95; game.noSave = true;
    await G.say('eleanor', 'Off you go. Don\'t let him eat anything off the ground. He will try. He is a professional.');
    G.Audio.sfx('bark');
    return true;
  };
  const DOG_EVENTS = [
    async (w) => { w.dog.emote('poop', 2.5); const c = await G.ask(null, 'Biscuit circles three times, locks eyes with you, and does his business in the exact center of the path.', ['Bag it', 'Look around... and keep walking'], { cancel: 1 }); if (c === 0) { w.bagged++; await G.narr('You bag it like a citizen. A passing jogger nods. Civilization holds another day.'); G.S.cred += 0.5; } else { await G.narr('You walk away briskly. A woman on a bench says "UNBELIEVABLE" to no one. To everyone.'); G.S.cred -= 1; } },
    async (w) => { w.dog.emote('!', 1.5); G.Audio.sfx('bark'); await G.narr('SQUIRREL. Biscuit hits the end of the leash like a fourteen-pound freight train. Your shoulder will remember this.'); G.energy(-3); },
    async (w) => { w.dog.emote('heart', 2); await G.narr('Biscuit meets a Great Dane named Kevin. They regard each other. Kevin\'s owner says, "He\'s friendly!" Everyone\'s dog is friendly. It is the law.'); },
    async (w) => { w.dog.emote('dots', 2); await G.narr('Biscuit stops dead in front of the hot dog cart and becomes a statue. You negotiate. You plead. You are, eventually, dragging a small dog across a public park.'); },
    async (w) => { w.dog.emote('note', 2); await G.narr('A toddler points and screams "DOGGY." Biscuit accepts this as his due and allows exactly one pat.'); G.energy(3); },
    async (w) => { w.dog.emote('sweat', 2); await G.narr('Biscuit finds the one puddle in the park and lies down in it, belly first, maintaining eye contact.'); },
  ];
  function walkTick(dt) {
    const p = game.player, w = walk;
    if (game.busy || UI.modal) return;
    const tgt = w.idx < w.stops.length ? w.stops[w.idx] : game.map.npcSpots.eleanor;
    const tx = tgt.x * 16 + 8, ty = tgt.y * 16 + 12;
    w.marker.x = tx; w.marker.y = ty - 2; w.marker.lift = 18 + Math.sin(performance.now() / 200) * 3;
    const dx = tx - p.x, dy = ty - p.y, arrow = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? '→' : '←') : dy > 0 ? '↓' : '↑';
    UI.quest(w.idx < w.stops.length ? 'Walk Biscuit to the <b>marker</b> ' + arrow + ' (' + (w.idx + 1) + '/3)' : 'Bring Biscuit back to <b>Eleanor</b> ' + arrow);
    if (w.idx < w.stops.length && Math.hypot(dx, dy) < 20) {
      w.idx++;
      const ev = DOG_EVENTS[(w.idx + G.S.jobs.dogs.walks * 2 + (w.bagged ? 1 : 0)) % DOG_EVENTS.length];
      G.run(async () => { await ev(w); G.passTime(8); });
    }
  }
  game.hooks.tick.push((dt) => { if (shift) shiftTick(dt); if (run) runTick(dt); if (walk) walkTick(dt); });
  game.hooks.enter.push(() => { if (run && game.map.key !== 'bushwick') endRun(true); });
  G.warpGuard = function (w, M) {
    if (walk) { UI.toast('Biscuit plants all four feet. He is not going in there.'); G.bounce(game.player.dir === 'up' ? 'down' : game.player.dir === 'down' ? 'up' : game.player.dir === 'left' ? 'right' : 'left'); return false; }
    if (shift) return false;
    return true;
  };
  J.busy = () => !!(shift || run || walk);
  J.debug = () => (shift ? shift.custs.filter((c) => c.state === 'wait').map((c) => c.order) : null);
  J.debugRun = () => (run ? { x: run.target.x, y: run.target.y } : null);
  J.debugWalk = () => (walk && walk.stops[walk.idx] ? { x: walk.stops[walk.idx].x * 16 + 8, y: walk.stops[walk.idx].y * 16 + 10 } : null);
  J.abort = function () { if (shift) { shift.custs.forEach((c) => c.ent.remove()); shift = null; game.timeStop = 0; } if (run) endRun(true); if (walk) { walk.marker.remove(); walk = null; } game.noSave = false; game.speedMul = 1; };
})();
