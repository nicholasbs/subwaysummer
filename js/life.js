// Daily life: sleep & day rollover, rent, shops, eating, home, bars, apartments, garden, museums, Coney, phone.
(function () {
  'use strict';
  const L = (G.Life = {});
  const game = G.game, R = G.R, UI = G.UI, T = G.Time, Art = G.Art, D = G.Data;
  const hNow = () => G.S.t / 60;
  const el = UI.el;

  // =====================================================================
  // EATING & SHOPS
  // =====================================================================
  L.eat = function (id, quiet) {
    const S = G.S, it = D.ITEMS[id]; if (!it || !it.eat) return;
    let e = it.eat[0];
    if (it.caf) { S.caffeine += it.caf; if (S.caffeine > 4) { e = 0; UI.toast('Too much coffee. Your eyelid is twitching in Morse code.', null, 'bad'); } S.stats.coffees++; }
    else { if (S.meals >= 4) e = Math.round(e / 3); S.meals++; }
    G.energy(e); G.passTime(it.eat[1]);
    G.Audio.sfx('item');
    if (!quiet) UI.toast(it.name + ' <small>+' + e + ' energy</small>', it.icon);
    const tags = it.tags || [];
    if (id === 'bec') { S.stats.becs++; G.Events.moment('bec'); }
    if (tags.includes('pizza')) { S.stats.slices++; G.Events.moment('slice'); }
    if (id === 'halal') G.Events.moment('halal');
    if (id === 'bagel' || id === 'lox') G.Events.moment('bagel');
    if (id === 'franks') G.Events.moment('franks');
    if (id === 'softserve' && S.flags.softeeHere) G.Events.moment('softee');
  };
  function buy(id, price, eatNow) {
    const S = G.S, it = D.ITEMS[id];
    if (!G.canPay(price)) { G.Audio.sfx('nope'); UI.toast('You can\'t afford that.', null, 'bad'); return false; }
    if (id === 'houseplant') { if (S.houseplant.has) { UI.toast('You already have a plant to keep alive.'); return false; } G.money(-price, false); S.houseplant = { has: true, stage: 0, watered: true, dry: 0, days: 0 }; UI.toast('You bought a pothos. It\'s waiting in your room. Water it daily.', 'plant'); G.Audio.sfx('item'); return true; }
    if ((id === 'coat' || id === 'umbrella') && S.inv[id]) { UI.toast('You already have one.'); return false; }
    G.money(-price, false); G.Audio.sfx('pay');
    if (id === 'groceries') { S.groceries += 3; UI.toast('Groceries: enough to cook 3 meals at home.', 'tote'); return true; }
    if (eatNow) L.eat(id); else G.give(id, id === 'resume' ? 1 : 1);
    return true;
  }
  L.shop = function (shopId) {
    const S = G.S, sh = D.SHOPS[shopId];
    const tabs = [{ label: 'Menu', render(b) {
      if (sh.greet) b.appendChild(el('div', 'muted', UI.esc(sh.greet)));
      b.appendChild(el('div', 'kv', '<span>Your cash</span><b>' + G.fmtMoney(S.money) + '</b>'));
      sh.items.forEach(([id, price]) => {
        const it = D.ITEMS[id]; if (!it) return;
        if (it.seasons && !it.seasons.includes(T.season(S.day))) return;
        const row = el('div', 'row', UI.icon(it.icon) + '<div class="g">' + UI.esc(it.name) + (it.desc ? '<small>' + UI.esc(it.desc) + '</small>' : '') + '</div><div class="price">' + G.fmtMoney(price) + '</div>');
        const re = () => { b.innerHTML = ''; tabs[0].render(b); };
        if (it.eat) row.appendChild(UI.btn(it.caf ? 'Drink' : 'Eat', () => { if (buy(id, price, true)) re(); }));
        if (!it.eat || it.gift || (it.tags || []).some((t) => ['coffee', 'sweet', 'food'].includes(t))) row.appendChild(UI.btn(it.eat ? 'To go' : 'Buy', () => { if (buy(id, price, false)) re(); }, it.eat ? 'alt' : ''));
        b.appendChild(row);
      });
    } }];
    if (sh.furniture) tabs.push({ label: 'Furniture', render(b) {
      if (!S.home) { b.appendChild(el('div', 'muted', 'You need a home before you can furnish one.')); return; }
      b.appendChild(el('div', 'kv', '<span>Your cash</span><b>' + G.fmtMoney(S.money) + '</b>'));
      Object.keys(D.FURNITURE).forEach((id) => {
        const f = D.FURNITURE[id], own = S.furniture[id];
        const row = el('div', 'row', UI.icon(f.icon) + '<div class="g">' + UI.esc(f.name) + '<small>' + UI.esc(f.desc) + '</small></div><div class="price">' + (own ? 'Owned' : G.fmtMoney(f.price)) + '</div>');
        if (!own) row.appendChild(UI.btn('Buy', () => { if (!G.canPay(f.price)) { G.Audio.sfx('nope'); return; } G.money(-f.price, false); G.Audio.sfx('pay'); S.furniture[id] = true; UI.toast(f.name + ' delivered to your place!', f.icon); b.innerHTML = ''; tabs[1].render(b); }));
        b.appendChild(row);
      });
    } });
    return UI.panel(sh.name, { tabs }).promise;
  };
  const CLOSED = { market_veg: 'market', market_bread: 'market', market_flowers: 'market', holiday: 'holidayMarket' };
  async function openShop(id) {
    const S = G.S, h = hNow(), sh = D.SHOPS[id], season = T.season(S.day);
    if (!sh) { await G.narr('Closed.'); return; }
    if (CLOSED[id] && !G.ctx()[CLOSED[id]]) { await G.narr(CLOSED[id] === 'market' ? 'The Greenmarket sets up here Wednesdays and Saturdays (not in winter).' : 'The holiday market runs here in December.'); return; }
    if (['boardwalk', 'icecream', 'franks'].includes(id) && season === 'winter' && !(G.Events.fest() === 'plunge')) { await G.narr('Shuttered for the season. A hand-painted sign: "SEE YOU IN THE SPRING, SWEETHEARTS."'); return; }
    const allNight = ['bodega', 'bodega_drinks', 'bodega_flowers', 'slice', 'pretzel', 'tacos'].includes(id);
    if (id === 'tacos' && h < 12) { await G.narr('The taco truck is shuttered. It wakes up at noon and keeps going until the bars close.'); return; }
    if (id === 'halal' && !game.ents.some((e) => e.npc === 'ahmed')) { await G.narr('The cart is locked up for the night, propane tanks chained.'); return; }
    if (!allNight && id !== 'halal' && (h < 7 || h >= 22)) { await G.narr('Closed. The gate is down. A sticker on it says "POST NO BILLS." Someone has posted a bill.'); return; }
    if (id === 'bodega' && S.flags.usual && S.meals === 0 && h < 12) {
      const c = await G.ask('hassan', 'The usual, my friend?', [{ label: 'The usual', right: G.fmtMoney(5.5) }, 'Let me look around'], { cancel: 1 });
      if (c === 0) { if (buy('bec', 5.5, true)) await G.say('hassan', 'Saltpepperketchup. Go, go, you\'ll be late.'); return; }
    }
    await L.shop(id);
  }
  G.objHandlers.shop = (o) => openShop(o.id);
  G.actions.shop = (id) => openShop(id);
  G.objLabels.market_sell = 'Sell';
  G.objHandlers.market_sell = async () => {
    const S = G.S;
    if (!G.ctx().market) { await G.narr('An empty stretch of plaza. On Wednesdays and Saturdays, this is the Greenmarket.'); return; }
    const mine = Object.keys(S.inv).filter((k) => D.ITEMS[k] && D.ITEMS[k].sell);
    if (!mine.length) { await G.say({ name: 'Market Manager' }, 'This table\'s for community growers. You bring something you grew yourself, I\'ll give you a fair price. No bodega bananas.'); return; }
    let total = 0; mine.forEach((k) => (total += D.ITEMS[k].sell * S.inv[k]));
    const c = await G.ask({ name: 'Market Manager' }, 'You grew these? In MANHATTAN? Let me see... I can do ' + G.fmtMoney(total) + ' for the lot.', ['Sell everything', 'Keep them'], { cancel: 1 });
    if (c !== 0) return;
    mine.forEach((k) => delete S.inv[k]);
    G.money(total, 'Greenmarket'); G.Events.moment('market'); S.cred += 2;
    if (S.met.rosa) G.People.heart('rosa', 0.3);
  };

  // =====================================================================
  // HOME
  // =====================================================================
  const isHome = () => game.map.key === G.S.home;
  G.objLabels.bed = 'Sleep'; G.objLabels.fridge = 'Fridge'; G.objLabels.stove = 'Cook'; G.objLabels.couch = 'Sit'; G.objLabels.tv = 'TV'; G.objLabels.houseplant = 'Plant'; G.objLabels.closet = 'Closet'; G.objLabels.fireescape = 'Look'; G.objLabels.window = 'Look'; G.objLabels.roommate_note = 'Read'; G.objLabels.recordplayer = 'Play';
  G.objHandlers.bed = async () => {
    const S = G.S, h = hNow();
    if (!isHome()) { await G.narr('Not your bed. You stand there a second anyway, imagining it.'); return; }
    if (S.quest === 'find_apt') return;
    const opts = [];
    if (h >= 19 || S.energy < 35 || S.quest === 'sleep1') opts.push({ label: 'Sleep until morning', id: 'sleep' });
    if (h < 21) opts.push({ label: 'Nap (2 hours)', id: 'nap' });
    opts.push({ label: 'Stay up', id: 'no' });
    const c = opts[await G.ask(null, S.furniture.bed ? 'Your bed. An actual bed, with a frame, like an adult.' : 'Your mattress, on the floor. The "Bushwick box spring."', opts, { cancel: opts.length - 1 })].id;
    if (c === 'nap') { await UI.fade(true, 500); G.Audio.sfx('sleep'); G.passTime(120); G.energy(22); await UI.fade(false, 500); }
    else if (c === 'sleep') await L.sleep();
  };
  async function cook() {
    const S = G.S;
    if (!isHome()) { await G.narr('That is someone else\'s kitchen.'); return; }
    if (S.groceries <= 0) { await G.narr('The fridge contains: mustard, a single egg of unknown provenance, and a bag of spinach that has become a liquid. (Buy groceries at a bodega or supermarket.)'); return; }
    const c = await G.ask(null, 'Groceries for ' + S.groceries + ' more meal' + (S.groceries === 1 ? '' : 's') + '. Cook something?', ['Cook dinner (35 min)', 'Not now'], { cancel: 1 });
    if (c !== 0) return;
    S.groceries--; G.passTime(35); if (S.meals >= 4) G.energy(12); else G.energy(40); S.meals++;
    G.Audio.sfx('item');
    await G.narr(G.pick(['Pasta, garlic, the good olive oil. You eat it out of the pot, standing at the counter. It\'s perfect.', 'Rice, beans, a fried egg, hot sauce. Four dollars of food. Tastes like competence.', 'You make a stir-fry. The smoke detector also participates.', 'Grilled cheese at the stove. The oldest magic.']));
    const rm = game.ents.find((e) => e.npc === 'dev' || e.npc === 'mika');
    if (rm && Math.random() < 0.5) { await G.say(rm.npc, 'That smells incredible. Is there — can I — just a bite?'); G.People.heart(rm.npc, 0.3); }
  }
  G.objHandlers.fridge = cook; G.objHandlers.stove = cook;
  G.objHandlers.couch = async () => {
    const S = G.S;
    const rm = game.ents.find((e) => (e.npc === 'dev' || e.npc === 'mika') && e.where && e.where.spot === 'couch');
    if (rm && S.flags['couch_' + rm.npc] !== S.day) {
      S.flags['couch_' + rm.npc] = S.day;
      await G.narr(rm.npc === 'dev' ? 'You sink into the couch next to Dev. He\'s watching a documentary about a man who makes cymbals by hand. It\'s weirdly gripping.' : 'You sit with Mika. She\'s sketching the radiator. Neither of you says anything for a while. It\'s nice.');
      G.People.heart(rm.npc, 0.3); G.passTime(40); G.energy(8); return;
    }
    await G.narr('You sit. The couch exhales. For a minute you are not a person with obligations.'); G.passTime(30); G.energy(6);
  };
  G.objHandlers.tv = async () => {
    const S = G.S, f = S.forecast;
    await G.say({ name: 'NY1' }, 'Tomorrow in the city: ' + G.Weather.desc(f) + '. ' + (f.type === 'blizzard' ? 'The mayor says STAY HOME. Subways will be suspended. Bodegas, as always, will be open.' : f.type === 'heat' ? 'Cooling centers are open. Check on your neighbors. Do not check on the subway platforms.' : f.type === 'storm' ? 'Flash flood watch. Expect subway delays, and expect them to be described as "residual."' : 'And now, a man in Queens who taught his parrot to say "the BQE is backed up."'));
    G.passTime(8);
  };
  G.objHandlers.houseplant = async () => {
    const S = G.S, pl = S.houseplant;
    if (!pl.has) { await G.narr('An empty pot the last tenant left behind. Fern & Fauna on Wyckoff sells plants.'); return; }
    if (pl.dead) { await G.narr('Your pothos has passed on. It was not the watering. It was the forgetting. (You can buy another.)'); pl.has = false; pl.dead = false; G.rebuildMap(); return; }
    if (pl.watered) { await G.narr(['A tiny cutting in a big pot. It\'s trying.', 'Two new leaves since last week. You are unreasonably proud.', 'It\'s trailing over the shelf now. It looks like the plants in the apartments you used to envy.', 'A jungle. Mika asked for a cutting. You have become a plant person.'][pl.stage]); return; }
    pl.watered = true; pl.dry = 0; G.Audio.sfx('splash'); UI.toast('Watered.', 'plant');
  };
  G.objHandlers.window = async () => {
    const S = G.S, s = T.season(S.day), n = T.isNight(S), w = G.Weather.current();
    await G.narr(w === 'blizzard' ? 'White. Just white. A plow scrapes by somewhere below, and then it\'s silent again. You have never heard this city silent.' : w === 'rain' || w === 'storm' ? 'Rain streaks the glass. Down on the street, umbrellas bob past like a slow regatta.' : n ? 'Other people\'s windows, lit up. Someone cooking. Someone dancing alone. Someone, like you, just looking.' : s === 'fall' ? 'The one tree on the block has gone orange all at once.' : s === 'winter' ? 'The radiator clanks under the sill. Outside, people walk fast with their chins down.' : 'A slice of sky between two buildings. A water tower. A pigeon with somewhere to be.');
  };
  G.objHandlers.fireescape = async () => {
    const S = G.S, s = T.season(S.day), h = hNow();
    if (G.Weather.precip()) { await G.narr('The fire escape is slick. You stay in.'); return; }
    if (G.Events.fest() === 'july4' && h >= 20.5) { await G.Events.fireworks('roof'); return; }
    if (s === 'winter') { await G.narr('You open the window an inch. The cold comes in like it pays rent. You close the window.'); return; }
    await G.narr(h >= 19 ? 'You climb out onto the fire escape. The whole block is out tonight — music from three windows, somebody grilling on a roof, the skyline lit up past the rooftops like a promise somebody else made.' : 'You sit on the fire escape with your legs through the bars. Technically illegal. Spiritually essential.');
    G.energy(6); G.passTime(20);
  };
  const NOTES = ['"Whoever keeps buying oat milk: thank you. Whoever keeps finishing it: we need to talk. —M"', '"Landlord coming Thurs to look at the ceiling. Act like we don\'t have a drum kit. —D"', '"There is a mouse. I have named him Gregory. Do not kill Gregory. —M"', '"GIG FRI @ the venue on Wyckoff!! Sublet goes on at 9 (so, 10:30). —D"', '"Super says heat comes on Oct 15. Super has said many things. —M"', '"Rent due on the 1st. Venmo Dev. Dev: stop spending it on cymbals. —M"', '"If the stove clicks but doesn\'t light, there\'s a lighter in the drawer with the takeout menus. —D"'];
  G.objHandlers.roommate_note = async () => { await G.narr('The whiteboard on the fridge: ' + NOTES[(G.S.day + (G.S.seen.note = (G.S.seen.note || 0) + 1)) % NOTES.length]); };
  G.objHandlers.recordplayer = async () => { const on = G.Audio.current() === 'date'; await G.narr(on ? 'You lift the needle.' : 'You put on a record. The apartment becomes 30% more like a movie about New York.'); G.Audio.music(on ? 'home' : 'date'); };
  G.objHandlers.closet = async () => {
    const S = G.S;
    if (!isHome()) { await G.narr('A stranger\'s closet. Tempting. No.'); return; }
    const cols = [['Red', '#d8473d'], ['Blue', '#3d6fd8'], ['Green', '#3fa652'], ['Mustard', '#f0c43c'], ['Purple', '#8e5bc4'], ['Black', '#2a2238'], ['White', '#f4f1e8'], ['Teal', '#2fa7a0'], ['Pink', '#ee7fb0']];
    const c = await G.ask(null, S.laundry > 9 ? 'Your closet. Most of it is in the hamper. The hamper is winning.' : 'Your closet (a rail and a milk crate). What are you wearing today?', cols.map((x) => x[0]).concat(['Never mind']), { cancel: cols.length });
    if (c === undefined || c >= cols.length) return;
    S.look = Object.assign({}, S.look, { top: cols[c][1] }); game.player.spec = S.look; game.player.refreshSheet();
  };

  // =====================================================================
  // SLEEP / NEW DAY / RENT
  // =====================================================================
  L.sleep = async function (o) {
    o = o || {};
    const S = G.S, bed = hNow();
    game.busy++;
    G.Audio.music(null); G.Audio.sfx('sleep');
    await UI.fade(true, 900);
    if (G.Jobs) G.Jobs.abort(); if (G.Subway) G.Subway.abort();
    let e = 100;
    if (bed > 24) e -= (bed - 24) * 12;
    if (!S.furniture.bed) e -= 8;
    if (S.meals === 0) e -= 12;
    if ((S.flags.drinks || 0) >= 3) e -= 15;
    if (o.passout) e -= 22;
    if (S.partner) e += 5;
    const wasHeat = S.weather.type === 'heat';
    if (wasHeat && !S.furniture.ac) e -= 22;
    G.Jobs.dayEnd(S);
    L.newDay(bed > 25 ? 8 * 60 : 6 * 60 + 30);
    S.energy = G.clamp(e, 28, 100);
    game.busy--;
    G.loadMap(S.home || 'apt_bushwick', 'bed', { quiet: true });
    G.save();
    await G.wait(500);
    UI.banner(T.dowName(S.day).toUpperCase() + ' · ' + T.monthName(S.day) + ' ' + T.dom(S.day), G.Weather.temp(S) + '° · ' + G.Weather.desc(S.weather));
    await UI.fade(false, 900);
    G.Events.music();
    if (wasHeat && !S.furniture.ac) UI.toast('You barely slept. It was 91° in your room at 3 AM. (A window A/C would fix this.)', null, 'bad');
    else if ((S.flags.hang || 0) === S.day) UI.toast('Your head hurts. Everything is too loud. The city does not care.', null, 'bad');
    game.busy++;
    try { await G.Events.morning(); } catch (err) { console.error(err); } finally { game.busy--; G.I.flush(); }
  };
  L.newDay = function (wake) {
    const S = G.S, yest = S.weather;
    if ((S.flags.drinks || 0) >= 3) S.flags.hang = S.day + 1;
    S.flags.drinks = 0;
    S.day++; S.t = wake || 390;
    S.weather = S.forecast && S.forecast.type ? S.forecast : G.Weather.roll(S.day);
    S.forecast = G.Weather.roll(S.day + 1);
    // snow melts unless it keeps snowing
    if (yest && yest.type === 'blizzard') S.snow = 3;
    else if (yest && yest.type === 'snow') S.snow = Math.max(S.snow, 2);
    else if (!['snow', 'blizzard'].includes(S.weather.type)) { if (T.season(S.day) !== 'winter' || Math.random() < 0.6) S.snow = Math.max(0, S.snow - 1); }
    if (S.weather.type === 'blizzard') S.snow = Math.max(S.snow, 2);
    if (T.season(S.day) !== 'winter') S.snow = 0;
    S.meals = 0; S.caffeine = 0; S.laundry++;
    if (T.dow(S.day) === 0) S.sub.week = 0;
    // garden
    const wet = ['rain', 'storm'].includes(yest.type), season = T.season(S.day);
    for (const id in S.garden.plots) {
      const p = S.garden.plots[id]; if (!p || !p.crop || p.dead) continue;
      const cd = D.CROPS[p.crop];
      if (season === 'winter') { if (cd.overwinter) { p.days++; } else p.dead = true; }
      else if (p.watered || wet) { p.days++; p.dry = 0; } else { p.dry = (p.dry || 0) + 1; if (p.dry >= 3) p.dead = true; }
      p.watered = false;
      p.stage = Math.min(3, Math.floor((p.days / cd.days) * 3));
    }
    // houseplant
    const pl = S.houseplant;
    if (pl.has && !pl.dead) {
      if (pl.watered) { pl.days = (pl.days || 0) + 1; pl.dry = 0; pl.stage = Math.min(3, Math.floor(pl.days / 7)); if (pl.days >= 28) G.Events.momentLater('plant'); }
      else { pl.dry++; if (pl.dry >= 5) pl.dead = true; }
      pl.watered = false;
    }
    // rent on the 1st
    if (T.dow(S.day) === 0 && S.home) { S.flags.rentDue = (S.flags.rentDue || 0) + D.APTS[S.home].rent; S.flags.rentDay = S.day; }
    if (S.quest === 'sleep1') G.setQuest('job');
    if (S.day % 3 === 1 && S.day > 1) S.flags.momText = 1;
  };
  L.payRent = async function () {
    const S = G.S, due = S.flags.rentDue || 0;
    if (!due) return;
    if (!G.canPay(due)) { await G.narr('Rent is ' + G.fmtMoney(due) + '. You have ' + G.fmtMoney(S.money) + '. The math is not mathing.'); return false; }
    G.money(-due, 'rent'); S.flags.rentDue = 0; S.rentLate = 0;
    G.Events.moment('rent');
    await G.narr(S.home === 'apt_bushwick' ? 'You Venmo Dev. Memo: "🏠💸😭". He hearts it immediately.' : 'You pay through the landlord\'s portal, which was last updated in 2009 and charges a $4 "convenience fee."');
    G.refreshQuest();
    return true;
  };
  L.rentCheck = async function () {
    const S = G.S, due = S.flags.rentDue || 0;
    if (!due) return;
    const lateDays = S.day - (S.flags.rentDay || S.day);
    if (G.canPay(due)) {
      const c = await G.ask(null, 'It\'s the ' + (lateDays ? 'day after the ' : '') + '1st. Rent is due: ' + G.fmtMoney(due) + '.', ['Pay rent', 'Later (risky)'], { cancel: 1 });
      if (c === 0) { await L.payRent(); return; }
    } else await G.narr('Rent is due: ' + G.fmtMoney(due) + '. You have ' + G.fmtMoney(S.money) + '.');
    S.rentLate = lateDays + 1;
    if (lateDays === 1) G.sms(S.home === 'apt_bushwick' ? 'dev' : 'Landlord', S.home === 'apt_bushwick' ? 'hey no stress but landlord\'s asking about rent. some stress. medium stress' : 'RENT PAST DUE. Late fee applies after the 3rd.');
    if (lateDays >= 3) {
      if (!S.flags.momBail) {
        S.flags.momBail = 1;
        const gap = Math.max(0, due - S.money) + 60;
        G.sms('mom', 'I could hear it in your voice. I sent ' + G.fmtMoney(gap) + '. Don\'t tell your father. Pay your rent and buy a vegetable.');
        G.money(gap, 'from Mom'); await L.payRent();
      } else if (S.home !== 'apt_bushwick') {
        await G.narr('A notice is taped to your door. Then another. Then a man with a clipboard. You are out.');
        await G.say('dev', 'Yo. Heard what happened. Your old room\'s still here — it\'s mostly cymbals right now but we can move the cymbals. Come home.');
        S.home = 'apt_bushwick'; S.flags.rentDue = 0; S.rentLate = 0; S.money = Math.max(S.money, 40);
        G.loadMap('apt_bushwick', 'room'); G.save();
      } else {
        await G.say('dev', 'Okay. I covered you with the landlord. You owe me, plus fifty for my pain and suffering. Mika\'s mad. I\'m not mad. I\'m a little mad.');
        S.flags.rentDue = due + 50; S.flags.rentDay = S.day; G.People.heart('dev', -1.5); G.People.heart('mika', -1.5);
      }
    }
  };

  // =====================================================================
  // BARS & NIGHTLIFE
  // =====================================================================
  G.objLabels.bar = 'Order'; G.objLabels.jukebox = 'Jukebox'; G.objLabels.pool = 'Pool'; G.objLabels.mic = 'Mic'; G.objLabels.signup = 'Sign up'; G.objLabels.chess = 'Look';
  const TRIVIA = [
    ['Which borough is the only one on the U.S. mainland?', ['The Bronx', 'Queens', 'Staten Island'], 0], ['What do you call the sandwich: bacon, egg, and cheese on a roll?', ['A "BEC"', 'A "Brooklyn"', 'A "morning hero"'], 0],
    ['Which of these is NOT a real subway line?', ['The K', 'The G', 'The Z'], 0], ['The Wonder Wheel has been spinning at Coney Island since...', ['1920', '1955', '1987'], 0],
    ['What are the names of the library lions?', ['Patience and Fortitude', 'Leo and Lenny', 'Fifth and Forty-Second'], 0], ['A "regular coffee" in a New York deli comes with...', ['Milk and sugar', 'Nothing', 'A small bagel'], 0],
    ['What\'s the correct way to eat a slice while walking?', ['Folded', 'Flat, with pride', 'With a fork'], 0], ['How do you pronounce "Houston Street"?', ['HOW-ston', 'HEW-ston', 'You don\'t; you avoid it'], 0],
    ['Manhattanhenge is when the sunset lines up with...', ['The street grid', 'The Empire State Building\'s spire', 'The L train schedule'], 0], ['Which is the longest subway line by route?', ['The A', 'The 7', 'The shuttle'], 0],
  ];
  async function bar(id) {
    const S = G.S, b = D.BARS[id], h = hNow();
    if (id !== 'basement' && h < 15) { await G.narr('The stools are up. A guy is mopping. "We open at three."'); return; }
    const keeper = b.keeper && game.ents.some((e) => e.npc === b.keeper) ? b.keeper : { name: 'Bartender' };
    const trivia = id === 'luckys' && T.dow(S.day) === 1 && h >= 19 && S.flags.trivia !== S.day;
    const opts = [{ label: 'Beer', right: G.fmtMoney(b.beer), id: 'beer' }, { label: 'Cocktail', right: G.fmtMoney(b.cocktail), id: 'cocktail' }, { label: 'Buy a round', right: G.fmtMoney(b.beer * 3), id: 'round' }];
    if (trivia) opts.push({ label: 'Join trivia night', sub: 'Tuesdays at Lucky\'s', id: 'trivia' });
    opts.push({ label: 'Nothing', id: 'no' });
    const c = opts[await G.ask(keeper, G.pick(['What\'ll it be?', b.special, 'You look like you\'ve had a day.']), opts, { cancel: opts.length - 1 })].id;
    if (c === 'no') return;
    if (c === 'trivia') return trivia_();
    const cost = c === 'beer' ? b.beer : c === 'cocktail' ? b.cocktail : b.beer * 3;
    if (!G.canPay(cost)) { await G.say(keeper, 'Card\'s declined. It happens to the best of us. Usually on the 30th.'); return; }
    G.money(-cost, c === 'round' ? 'a round' : 'drink');
    S.flags.drinks = (S.flags.drinks || 0) + 1; G.passTime(25);
    if (c === 'round') {
      const there = game.ents.filter((e) => e.npc && G.People.defs[e.npc]);
      there.forEach((e) => { e.emote('heart'); G.People.heart(e.npc, 0.3); });
      await G.narr(there.length ? 'You buy a round. Glasses go up. For a second, this is your bar.' : 'You buy a round for the bar. The bar is you and a man asleep on a stool. He stirs. He approves.');
      S.cred += 1;
    } else {
      G.energy(S.flags.drinks <= 2 ? 5 : -4);
      await G.narr(S.flags.drinks >= 4 ? 'The room has developed a gentle tilt. You should probably eat something. You should probably go home.' : c === 'beer' ? G.pick(['Cold, cheap, perfect.', 'A can in a tiny paper bag. Ceremony.']) : G.pick(['It comes in a coupe glass with a single enormous ice cube, like a paperweight.', 'It\'s called a "Rent Hike." Mezcal, grapefruit, regret.']));
    }
  }
  async function trivia_() {
    const S = G.S; S.flags.trivia = S.day;
    await G.say('nico', 'Welcome to Trivia Tuesday at Lucky\'s! Three questions. All about this beautiful, terrible city. No phones. I can see you, Kevin.');
    const qs = G.shuffle(TRIVIA.slice()).slice(0, 3); let score = 0;
    for (const q of qs) {
      const order = G.shuffle([0, 1, 2]);
      const c = await G.ask('nico', q[0], order.map((i) => q[1][i]));
      if (order[c] === q[2]) { score++; G.Audio.sfx('right'); await G.say('nico', G.pick(['Correct! Look at you.', 'That\'s right. Somebody lives here.', 'Yes! Ding ding.'])); } else { G.Audio.sfx('wrong'); await G.say('nico', G.pick(['Ooh. No. The answer was: ' + q[1][q[2]] + '.', 'Wrong! It\'s "' + q[1][q[2]] + '." We\'ll allow you to stay.'])); }
    }
    G.passTime(60);
    if (score === 3) { await G.say('nico', 'A PERFECT SCORE. Your prize: a twenty-dollar bar tab and the respect of eleven strangers.'); G.money(20, 'trivia'); S.cred += 3; G.People.heart('nico', 0.5); G.Audio.sfx('cheer'); }
    else { await G.say('nico', score + ' out of 3. The winning team is called "Quiz Khalifa." They win every week. We hate them.'); S.cred += 1; G.People.heart('nico', 0.2); }
  }
  G.objHandlers.bar = (o) => bar(o.id);
  G.actions.bar = (id) => bar(id);
  G.objHandlers.jukebox = async () => {
    const tracks = [['Something with horns', 'bar'], ['A slow one', 'date'], ['The one everyone knows', 'summer'], ['Deep cut', 'night']];
    const c = await G.ask(null, 'The jukebox. A dollar a song. Someone has queued the same song eleven times.', tracks.map((t) => ({ label: t[0], right: '$1' })).concat(['Never mind']), { cancel: tracks.length });
    if (c === undefined || c >= tracks.length || !G.canPay(1)) return;
    G.money(-1, false); G.Audio.music(tracks[c][1]);
    game.ents.forEach((e) => { if (e.npc && Math.random() < 0.6) e.emote('note'); });
  };
  G.objHandlers.pool = async () => {
    const S = G.S;
    const opp = game.ents.find((e) => e.npc && ['marcus', 'dev', 'nico', 'june', 'zoe'].includes(e.npc));
    const c = await G.ask(null, 'A pool table with one short cue and a felt that\'s seen things.' + (opp ? ' ' + G.People.defs[opp.npc].name + ' raises an eyebrow at you.' : ''), ['Play a game ($2)', 'Nah'], { cancel: 1 });
    if (c !== 0 || !G.canPay(2)) return;
    G.money(-2, false); G.passTime(30);
    const win = Math.random() < 0.4 + Math.min(0.3, (S.flags.pool || 0) * 0.04); S.flags.pool = (S.flags.pool || 0) + 1;
    await G.narr(win ? 'You sink the eight ball off two rails. You did not mean to. You act like you meant to.' : 'You scratch on the eight. A man at the bar says "ooh" without turning around.');
    if (opp) { G.People.heart(opp.npc, 0.35); await G.say(opp.npc, win ? 'Okay, hustler. Rematch next week.' : 'Don\'t worry, the table leans. That\'s what I tell myself.'); }
  };
  // open mic
  G.objHandlers.signup = async () => {
    const S = G.S;
    if (T.dow(S.day) !== 0 || hNow() < 19) { await G.narr('A clipboard on a nail. "OPEN MIC — MONDAYS 7 PM. 3 minutes. No guitars. Okay, one guitar."'); return; }
    if (S.flags.mic === S.day) { await G.narr('You already went up tonight. Leave them wanting more. Or leave them, at least.'); return; }
    const c = await G.ask(null, 'The sign-up sheet. Fourteen names. Eleven of them are "Mike."', ['Sign up', 'Absolutely not'], { cancel: 1 });
    if (c !== 0) return;
    S.flags.mic = S.day;
    await G.say('nico', 'Alright, keep it going for... *squints* ...{name}! First time? FIRST TIME, everybody! Be nice or be quiet!');
    const p = game.player, st = game.map.spots.stage;
    await UI.fade(true, 250); p.x = st.x * 16 + 8; p.y = st.y * 16 + 12; p.face('down'); p.sync(); await UI.fade(false, 250);
    const bits = [['"So I just moved here. My apartment is so small..."', ['"...I have to go outside to change my mind."', '"...the mice are hunchbacked."', '"...it\'s actually fine and I\'m grateful."'], [1, 2, 0]], ['"I took the subway today."', ['"A man was clipping his nails. On the EXPRESS. No shame AND he\'s in a hurry."', '"It was on time." (pause) "That\'s the joke. That\'s the whole joke."', '"I like trains."'], [2, 2, 0]], ['"My rent is insane."', ['"I pay $850 to live in a closet. The closet doesn\'t have a closet."', '"My landlord thinks Venmo is \'the Facebook.\'"', '"But you know. Location."'], [2, 1, 0]]];
    let score = 0;
    for (const b of G.shuffle(bits).slice(0, 2)) {
      const c2 = await G.ask('me', b[0], b[1]);
      const s = b[2][c2]; score += s;
      if (s === 2) { G.Audio.sfx('cheer'); game.ents.forEach((e) => e !== p && e.emote && Math.random() < 0.7 && e.emote('note')); await G.narr('A real laugh. A big, surprised, collective laugh. It goes through you like electricity.'); }
      else if (s === 1) await G.narr('A chuckle. Two chuckles. One guy exhales through his nose. You\'ll take it.');
      else await G.narr('Silence. A glass clinks. Somewhere in Queens, a dog barks, and you can hear it.');
    }
    await UI.fade(true, 250); p.x = (st.x) * 16 + 8; p.y = (st.y + 3) * 16 + 12; p.sync(); await UI.fade(false, 250);
    await G.say('nico', score >= 3 ? 'Okay, okay! Give it up! That was a real set. Come back next week. I mean it — I never mean it.' : 'Hey. You got up there. Ninety percent of this city never does. The other ten percent won\'t stop.');
    G.Events.moment('openmic'); G.People.heart('nico', score >= 3 ? 0.8 : 0.4); S.cred += 3; G.passTime(40); G.energy(score >= 3 ? 10 : -5);
    const z = game.ents.find((e) => e.npc === 'zoe'); if (z) { z.emote('heart'); G.People.heart('zoe', 0.3); }
  };
  G.objHandlers.mic = async () => { await G.narr('A microphone that smells like other people\'s nerves. Sign up at the clipboard by the door.'); };
  G.objHandlers.chess = async () => { await G.narr('A concrete chess table. The board is inlaid. Someone has scratched "WALT RULES" into the edge, and below it, in different handwriting, "WALT CHEATS."'); };
  G.actions.venue = async function () {
    const S = G.S, h = hNow(), fri = T.dow(S.day) === 4;
    if (h < 19.5) { await G.narr('The venue on Wyckoff. A roll-down gate covered in band stickers. Doors at 8.' + (fri ? ' Tonight: SUBLET.' : '')); return; }
    if (fri) {
      const list = (S.hearts.dev || 0) >= 2;
      const c = await G.ask({ name: 'Door Guy' }, 'Tonight: Sublet, with Wet Receipt opening. ' + (list ? 'Name? ...Yeah, you\'re on the napkin. Go ahead.' : 'Ten bucks.'), ['Go in', 'Skip it'], { cancel: 1 });
      if (c !== 0) return; if (!list) { if (!G.canPay(10)) return; G.money(-10, 'cover'); }
      await UI.fade(true, 400); G.Audio.music('showtime');
      await G.narr('The room holds eighty people and there are a hundred and ten. The opener is two people and a laptop. Then Sublet goes on, and Dev counts off, and—');
      await G.narr('—they\'re good. They\'re actually, really good. Dev plays like the kit owes him money. For forty minutes, the whole sweaty room is one animal.');
      if (S.met.dev) { await G.say('dev', 'YOU CAME! Did you hear the new one?? I dropped a stick in the bridge and just — kept going. That\'s jazz. That\'s not jazz. Whatever!'); G.People.heart('dev', 0.9); }
      G.passTime(150); G.energy(-10); S.cred += 2; G.Events.moment('gig');
      await UI.fade(false, 400); G.Events.music();
    } else {
      const acts = ['an experimental noise act. It is one man and a contact mic taped to a salad spinner', 'a "sound bath." You lie on the floor with strangers while someone plays a gong at you', 'a band where everyone is the bassist', 'a poet reading her ex\'s texts over a drum machine'];
      const c = await G.ask({ name: 'Door Guy' }, 'Tonight is ' + acts[S.day % acts.length] + '. Eight bucks.', ['Go in', 'Skip it'], { cancel: 1 });
      if (c !== 0 || !G.canPay(8)) return;
      G.money(-8, 'cover'); await UI.fade(true, 400);
      await G.narr('It is exactly what was described. You hate it for ten minutes. Then something clicks, and you stay for the whole thing, and you can\'t explain why to anyone ever.');
      G.passTime(90); G.energy(4); S.cred += 1; await UI.fade(false, 400);
    }
  };

  // =====================================================================
  // ERRANDS: REALTY, LAUNDRY
  // =====================================================================
  const CHAD = { name: 'Chad (Apex Realty)', spec: { skin: '#f6d3b0', hair: '#d8a85a', hairStyle: 'spiky', top: '#3d6fd8', bottom: '#2a2238', tie: '#d8473d', formal: true, indoor: true } };
  G.actions.realty = async function () {
    const S = G.S, h = hNow();
    if (h < 9 || h > 19) { await G.narr('APEX REALTY — "No Fee!*"  (*Fee.)  Closed. Open 9 to 7.'); return; }
    if (!S.home) { await G.say(CHAD, 'Looking to rent? Love that for you. What\'s your budget? ...Oh. Oh no. Come back when you\'ve got a job, champ.'); return; }
    await G.say(CHAD, G.pick(['Chad. Apex Realty. I\'m gonna be real with you: this market? Insane. You snooze, you live in Jersey.', 'Great to see you. I\'ve got units that haven\'t even hit the market. They haven\'t even been built. That\'s how exclusive.']));
    const of = S.jobs.office, bar_ = S.jobs.barista;
    const list = ['apt_ev', 'apt_uws'].filter((k) => k !== S.home);
    const opts = list.map((k) => ({ label: D.APTS[k].name, sub: D.APTS[k].desc, right: G.fmtMoney(D.APTS[k].rent) + '/mo', id: k }));
    opts.push({ label: 'Just looking', id: 'no' });
    const k = opts[await G.ask(CHAD, 'Here\'s what I\'ve got. Move-in is first month plus my fee — one month\'s rent. Standard. Totally standard.', opts, { cancel: opts.length - 1 })].id;
    if (k === 'no') return;
    const a = D.APTS[k], cost = a.rent * 2;
    const incomeOK = k === 'apt_ev' ? of.hired || bar_.level >= 2 : of.hired && of.level >= 2;
    if (!incomeOK) { await G.say(CHAD, k === 'apt_ev' ? 'Love the enthusiasm. But the landlord wants to see steady income — an office job, or at least a couple raises. Rules are rules. I don\'t make \'em. I do enforce \'em.' : 'The Upper West Side? The board\'s gonna want a title with "Senior" in it. Come back when your business card has more words.'); return; }
    if (!G.canPay(cost)) { await G.say(CHAD, 'So it\'s ' + G.fmtMoney(cost) + ' to move in. You\'ve got ' + G.fmtMoney(S.money) + '. I\'m not a math guy but I\'m enough of a math guy.'); return; }
    const c = await G.ask(CHAD, a.name + '. ' + G.fmtMoney(a.rent) + ' a month. ' + G.fmtMoney(cost) + ' today and it\'s yours. I have six other people looking at it. (I don\'t.) (I might.)', ['Sign the lease', 'I need to think'], { cancel: 1 });
    if (c !== 0) { await G.say(CHAD, 'Think fast. In this city, "thinking" is how you end up with roommates at forty.'); return; }
    G.money(-cost, 'first month + broker fee');
    const old = S.home; S.home = k; S.flags.rentDue = 0;
    G.Audio.sfx('levelup');
    await G.say(CHAD, 'Congrats, champ! Keys. Welcome home. Do NOT call me about the radiator.');
    await UI.fade(true, 600);
    if (old === 'apt_bushwick') {
      await G.narr('Moving day. Dev borrows a van from his bassist. Mika wraps your one good mug in three sweaters.');
      if (S.met.dev) await G.say('dev', 'It\'s gonna be weird without you. Who\'s gonna pretend to like my demos? ...Come back for Friday shows. And Thanksgiving. And like, most days.');
      if (S.met.mika) await G.say('mika', 'I painted you something. Don\'t open it till you\'re there. It\'s a pigeon. It\'s you. It\'s both.');
      S.furniture.poster = true;
    } else await G.narr('Moving day. Everything you own fits in one van, which is either sad or enlightened.');
    G.passTime(180); G.energy(-20);
    G.Events.moment(k === 'apt_uws' ? 'doorman' : 'ownplace'); if (k === 'apt_uws') G.Events.moment('ownplace');
    S.cred += 6;
    G.loadMap(k, 'room');
    await UI.fade(false, 600);
    await G.narr(k === 'apt_ev' ? 'Your own place. Four hundred square feet. The bathtub is in the kitchen. You lie down on the floor in the middle of it and laugh.' : 'A one-bedroom. With a door, that closes, on a bedroom, that is only a bedroom. You walk from room to room just because you can.');
    G.sms('mom', 'YOUR OWN APARTMENT. Send pictures. Is there a lock? Is it a good lock? We\'re coming to visit. (We\'re not. Your father won\'t drive in the city.)');
    G.save();
  };
  G.actions.laundry = async function () {
    const S = G.S, h = hNow();
    if (h < 7 || h > 22) { await G.narr('The laundromat is dark. Through the glass, one dryer is still turning. It will turn forever.'); return; }
    const c = await G.ask(null, 'SPIN CITY LAUNDROMAT. It\'s warm and smells like dryer sheets. ' + (S.laundry > 9 ? 'You are wearing your last clean anything.' : S.laundry > 5 ? 'Your hamper is getting ideas.' : 'You don\'t really need to yet.'), [{ label: 'Wash & dry', right: '$6' }, 'Leave'], { cancel: 1 });
    if (c !== 0 || !G.canPay(6)) return;
    G.money(-6, 'laundry');
    await UI.fade(true, 400);
    const ev = Math.random();
    await G.narr(ev < 0.25 ? 'You step out for a coffee. When you come back, someone has moved your wet clothes onto the folding table. On top is a note: "20 MINS OVER." Fair.' : ev < 0.45 ? 'You find a five-dollar bill in the dryer. It is warm. It is yours now.' : ev < 0.7 ? 'An old woman shows you how to fold a fitted sheet. It takes her four seconds. You will never be able to do it again.' : 'You sit in a plastic chair and watch your clothes go around. It\'s the most peaceful hour of your week.');
    if (ev >= 0.25 && ev < 0.45) G.money(5, 'dryer money');
    G.passTime(75); S.laundry = 0; G.energy(4);
    await UI.fade(false, 400);
    G.Events.moment('laundry');
  };

  // =====================================================================
  // GARDEN
  // =====================================================================
  G.objLabels.plot = () => { const S = G.S; if (!S.garden.unlocked) return 'Look'; const p = S.garden.plots; return 'Tend'; };
  L.rosa = async function (ent, first) {
    const S = G.S, g = S.garden;
    if (g.unlocked) return false;
    if (g.waitlist === null || g.waitlist === undefined) {
      const c = await G.ask('rosa', 'You want a bed? Everybody wants a bed. There\'s a list. The list is long. You put your name, you come back, you show me you\'re serious.', ['Put your name on the list', 'Maybe later'], { cancel: 1 });
      if (c === 0) { g.waitlist = S.day; await G.say('rosa', 'Good. Now we wait. Gardening is mostly waiting. Come say hello. I notice who says hello.'); }
      return true;
    }
    if (first) return true;
    if (S.day - g.waitlist >= 5 || (S.hearts.rosa || 0) >= 2) {
      await G.say('rosa', 'Bueno. You kept coming back. Bed number four was Mr. Feldman\'s — he moved to Florida, God help him. It\'s yours now.');
      await G.say('rosa', 'Rules: water every day it doesn\'t rain. Don\'t plant mint, it\'s a criminal. And when you have too many tomatoes — you WILL — you share. Here. To start.');
      g.unlocked = true; G.give('seeds_kale', 2); G.give(T.season(S.day) === 'fall' ? 'seeds_tulip' : 'seeds_tomato', 2);
      G.Events.moment('garden'); S.cred += 2;
      G.Maps.paintPlots(game.map, g); R.touch(game.map.base);
      return true;
    }
    return false;
  };
  G.objHandlers.plot = async (o) => {
    const S = G.S, g = S.garden, M = game.map;
    if (!g.unlocked) { await G.narr('Raised beds, each with a little painted name stake. FELDMAN. ORTIZ. "BIG LINDA." None of them say your name. Yet.'); return; }
    const season = T.season(S.day);
    let p = g.plots[o.id];
    const repaint = () => { G.Maps.paintPlots(M, g); R.touch(M.base); };
    if (!p || !p.crop) {
      const seeds = Object.keys(S.inv).filter((k) => D.ITEMS[k] && D.ITEMS[k].crop);
      if (season === 'winter' && !seeds.includes('seeds_tulip')) { await G.narr('The bed is frozen solid. Nothing to do until spring.'); return; }
      if (!seeds.length) { await G.narr('An empty bed, dark soil turned and ready. You need seeds — the Greenmarket (Wed & Sat) and the plant shop sell them.'); return; }
      const c = await G.choose(seeds.map((k) => ({ label: D.ITEMS[k].name, icon: 'seeds', right: '×' + S.inv[k], sub: D.ITEMS[k].seasons.includes(season) ? D.CROPS[D.ITEMS[k].crop].days + ' days' : 'wrong season!' })).concat(['Never mind']), { title: 'Plant what?', cancel: seeds.length });
      if (c === undefined || c >= seeds.length) return;
      const it = D.ITEMS[seeds[c]];
      if (!it.seasons.includes(season)) { await G.narr('Rosa\'s voice in your head: "Not now, mija. Wrong season."'); return; }
      G.give(seeds[c], -1); g.plots[o.id] = { crop: it.crop, days: 0, stage: 0, watered: false, dry: 0 };
      G.Audio.sfx('item'); repaint(); return;
    }
    const cd = D.CROPS[p.crop];
    if (p.dead) { await G.narr('Dead. Crisp and brown. You pull it up and apologize to it a little.'); delete g.plots[o.id]; repaint(); return; }
    if (p.days >= cd.days && !(p.crop === 'tulip' && season !== 'spring')) {
      G.give(p.crop, cd.yield); G.Events.moment('harvest');
      if (cd.regrow && season !== 'winter') { p.days = cd.days - cd.regrow; p.stage = 2; } else delete g.plots[o.id];
      repaint(); return;
    }
    if (!p.watered && season !== 'winter') { p.watered = true; G.Audio.sfx('splash'); repaint(); UI.toast('Watered the ' + p.crop + '. Day ' + p.days + ' of ' + cd.days + '.', 'seeds'); return; }
    await G.narr(p.crop === 'tulip' && season !== 'spring' ? 'The bulbs are down there in the dark, doing whatever bulbs do. Trust.' : 'Growing. Day ' + p.days + ' of ' + cd.days + '. Already watered today.');
  };

  // =====================================================================
  // MUSEUMS
  // =====================================================================
  const MUSE = { moma: ['MoMA', 'moma', 'door_moma', 'midtown'], amnh: ['the Museum of Natural History', 'amnh', 'door_amnh', 'uptown'], met: ['the Met', 'met', 'door_met', 'uptown'] };
  game.hooks.enter.push((M) => {
    if (!MUSE[M.key]) return;
    const S = G.S, m = MUSE[M.key];
    if (S.flags['adm_' + M.key] === S.day) return;
    setTimeout(() => G.runSoon(async () => {
      const h = hNow(), late = T.dow(S.day) === 4 ? 20 : 17.5;
      if (h < 10 || h > late) { await G.say({ name: 'Guard' }, 'We\'re closed. Ten to five-thirty. Fridays till eight.'); await G.warp(m[3], m[2]); return; }
      const opts = [{ label: 'Suggested admission', right: '$30', id: 30 }];
      if (S.home) opts.push({ label: 'Pay what you wish', sub: 'New York residents', right: '$1', id: 1 });
      opts.push({ label: 'Leave', id: 0 });
      const c = opts[await G.ask({ name: 'Admissions' }, 'Welcome to ' + m[0] + '.' + (S.home && !S.flags.pww ? ' ...Oh, you live here? Then it\'s pay-what-you-wish. Most people don\'t know to ask.' : ''), opts, { cancel: opts.length - 1 })].id;
      if (!c || !G.canPay(c)) { await G.warp(m[3], m[2]); return; }
      G.money(-c, 'admission'); S.flags['adm_' + M.key] = S.day; if (c === 1) S.flags.pww = 1;
    }), 500);
  });
  G.objHandlers.exhibit = async (o) => {
    const S = G.S, M = game.map;
    await G.say({ name: o.title }, o.text);
    G.passTime(6);
    if (!S.museum[o.id]) {
      S.museum[o.id] = 1; G.energy(3); S.cred += 0.4; UI.toast('Culture +1', 'star');
      const ids = {}; for (const k in M.objs) if (M.objs[k].type === 'exhibit') ids[M.objs[k].id] = 1;
      if (Object.keys(ids).every((i) => S.museum[i])) G.Events.moment(M.key);
    }
  };
  G.objLabels.seat_look = 'Sit'; G.objLabels.metroof = 'Stairs';
  G.objHandlers.seat_look = async () => { await G.narr('You sit on the bench in the middle of the gallery and just look at one thing for a long time. Your shoulders come down from around your ears.'); G.passTime(20); G.energy(9); };
  G.objHandlers.metroof = async () => {
    const S = G.S;
    if (T.season(S.day) === 'winter' || G.Weather.precip()) { await G.narr('ROOF GARDEN — closed ' + (T.season(S.day) === 'winter' ? 'for the season.' : 'for weather.')); return; }
    await UI.fade(true, 400);
    await G.narr('You take the secret elevator to the roof. And there it is: the whole park laid out like a green carpet, and the skyline standing up all around the edges of it.');
    await G.narr(T.isNight(S) || hNow() > 17 ? 'The light goes gold, then pink. Somebody\'s glass clinks. Nobody is in a hurry up here.' : 'You stand at the hedge for a long time. From up here the city looks almost reasonable.');
    G.passTime(30); G.energy(10); G.Events.moment('roof');
    await UI.fade(false, 400);
  };

  // =====================================================================
  // CONEY ISLAND
  // =====================================================================
  G.objLabels.ride = 'Ride'; G.objLabels.game = 'Play';
  G.objHandlers.ride = async (o) => {
    const S = G.S, winter = T.season(S.day) === 'winter';
    if (winter || G.Weather.precip() || hNow() < 11 || hNow() > 23) { await G.narr(winter ? 'Closed for the season. The cars sit under tarps like sleeping animals.' : hNow() < 11 || hNow() > 23 ? 'Closed. Rides run 11 to 11.' : 'Closed for weather. The operator is under the awning, eating a knish.'); return; }
    if (o.id === 'cyclops') {
      const c = await G.ask(null, 'THE CYCLOPS. A wooden roller coaster from 1927. You can hear it from here — a clatter, then screaming, then the clatter again.', [{ label: 'Ride it', right: '$10' }, 'Absolutely not'], { cancel: 1 });
      if (c !== 0 || !G.canPay(10)) return;
      G.money(-10, 'The Cyclops');
      await G.narr('The lap bar clicks down. It is a single padded pipe. That is the entire safety system. Clack. Clack. Clack. Clack.');
      await G.narr('At the top, for one second, you can see everything: the beach, the ocean, the whole borough, the towers far off like a rumor. And then—');
      G.Audio.sfx('whoosh'); G.Audio.sfx('train');
      const t0 = performance.now();
      game.camOff = { x: 0, y: 0 }; const iv = setInterval(() => { const k = (performance.now() - t0) / 3200; if (k >= 1) { clearInterval(iv); game.camOff = null; return; } game.camOff = { x: (Math.random() - 0.5) * 14 * (1 - k), y: (Math.random() - 0.5) * 14 * (1 - k) }; if (Math.random() < 0.1) R.fx.flash = 0.2; }, 30);
      await G.wait(3300);
      await G.narr('You stagger off. Your spine has been rearranged. You are laughing and cannot stop. Ninety-eight years old, that thing, and it just tried to kill you with love.');
      G.energy(-4); S.cred += 2; G.passTime(15); G.Events.moment('cyclops');
    } else {
      const c = await G.ask(null, 'THE WONDER WHEEL. A hundred and fifty feet of steel, turning slow since 1920. Some of the cars swing.', [{ label: 'Swinging car', right: '$8' }, { label: 'Stationary car', right: '$8' }, 'Just watch'], { cancel: 2 });
      if (c === 2 || c === undefined || !G.canPay(8)) return;
      G.money(-8, 'Wonder Wheel');
      await UI.fade(true, 500);
      if (c === 0) await G.narr('The car slides out along its track and SWINGS over open air. You say a word your mother wouldn\'t like.');
      await G.narr(T.isNight(S) ? 'At the top, the boardwalk is a string of colored lights and the ocean is just a darkness that breathes. The wheel stops. You hang there in the wind.' : 'At the top, it all goes quiet. The beach is a quilt of towels and umbrellas. A plane drags a banner across the sky. Out past the pier, the Atlantic just keeps going.');
      await G.narr('Forty-one times around, Walt said. You think you understand.');
      G.passTime(15); G.energy(8); G.Events.moment('wheel');
      await UI.fade(false, 500);
    }
  };
  // timing minigame: stop the marker in the zone. returns 0..3 per throw.
  L.timing = function (title, sub, throws) {
    return new Promise((resolve) => {
      const pn = UI.panel(title, { noClose: true, tabs: [{ label: 'x', render() {} }] });
      UI.$('panel-tabs').innerHTML = '';
      const b = pn.body; let n = 0, score = 0, t = 0, last = performance.now(), wait = false, done = false;
      b.appendChild(el('div', 'muted center', sub));
      const track = el('div', '', ''); track.style.cssText = 'position:relative;height:44px;background:#171a30;border:2px solid #3a4170;border-radius:8px;margin:14px 0;overflow:hidden';
      track.innerHTML = '<div style="position:absolute;left:38%;width:24%;top:0;bottom:0;background:#3a5a3a"></div><div style="position:absolute;left:46%;width:8%;top:0;bottom:0;background:#f0c43c"></div><div id="tm-m" style="position:absolute;top:4px;bottom:4px;width:8px;margin-left:-4px;background:#f4f1e8;border-radius:3px"></div>';
      b.appendChild(track);
      const stat = el('div', 'center', ''); b.appendChild(stat);
      const mk = track.querySelector('#tm-m');
      const upd = () => (stat.innerHTML = 'Throw ' + Math.min(n + 1, throws) + ' of ' + throws + ' · Score <b>' + score + '</b>');
      const go = () => {
        if (wait || done) return;
        const pos = 0.5 + 0.5 * Math.sin(t), d = Math.abs(pos - 0.5);
        const s = d < 0.04 ? 3 : d < 0.12 ? 1 : 0; score += s; n++;
        G.Audio.sfx(s === 3 ? 'coin' : s ? 'right' : 'wrong'); upd();
        wait = true; setTimeout(() => { wait = false; if (n >= throws) { done = true; UI.closePanel(); resolve(score); } }, 450);
      };
      b.appendChild(UI.btn('THROW', go, 'big'));
      const key = (e) => { if (e.key === ' ' || e.key === 'Enter' || e.key === 'z') go(); }; window.addEventListener('keydown', key);
      upd();
      const tick = (now) => { if (done) { window.removeEventListener('keydown', key); return; } const dt = (now - last) / 1000; last = now; if (!wait) t += dt * (3.4 + n * 0.5); mk.style.left = (50 + 50 * Math.sin(t)) * 0.96 + 2 + '%'; requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    });
  };
  async function prize(score, max) {
    const S = G.S;
    if (score >= max * 0.6) { await G.say({ name: 'Carny' }, 'WINNER! We got a WINNER! Pick a prize, any prize — from the bottom shelf.'); G.give('plushie'); S.cred += 1; }
    else if (score > 0) { G.give('ticket', score); await G.say({ name: 'Carny' }, 'So close! You get tickets. Tickets are redeemable for more tickets.'); if ((S.inv.ticket || 0) >= 12) { G.give('ticket', -12); G.give('plushie'); await G.narr('You trade twelve tickets for a plushie. It is a shade of green not found in nature.'); } }
    else await G.say({ name: 'Carny' }, 'Ohh! Tough break, tough break. Three more for five? No? Everybody\'s a critic.');
  }
  G.objHandlers.game = async (o) => {
    const S = G.S;
    if (T.season(S.day) === 'winter' || G.Weather.precip() || hNow() < 11 || hNow() > 23) { await G.narr('The booth is shuttered. A row of plush bananas hangs in the dark.'); return; }
    if (o.id === 'ringtoss') {
      const c = await G.ask({ name: 'Carny' }, 'RING TOSS! Three rings, three dollars! Land one on a bottle, win a prize! It\'s easy! (It is not easy.)', [{ label: 'Play', right: '$3' }, 'Walk on'], { cancel: 1 });
      if (c !== 0 || !G.canPay(3)) return; G.money(-3, false);
      await prize(await L.timing('RING TOSS', 'Tap THROW when the marker is in the gold.', 3), 9);
    } else {
      const c = await G.ask({ name: 'Carny' }, 'WATER GUNS! Shoot the clown in the mouth, fill the balloon, first to pop wins! You\'re up against Destiny. She\'s nine. She has never lost.', [{ label: 'Play', right: '$4' }, 'Walk on'], { cancel: 1 });
      if (c !== 0 || !G.canPay(4)) return; G.money(-4, false);
      const sc = await L.timing('WATER GUNS', 'Keep your aim on the clown\'s mouth! Tap when centered.', 5);
      if (sc >= 9) { await G.narr('Your balloon pops first. Destiny looks at you like you\'ve ended her career. She\'s nine. You feel incredible and terrible.'); await prize(99, 9); }
      else await G.narr('Destiny\'s balloon pops while yours is the size of a grape. She collects her prize without looking at you. A legend.');
    }
    G.passTime(8);
  };
  G.actions.sideshow = async function () {
    const S = G.S;
    if (T.season(S.day) === 'winter' || hNow() < 12 || hNow() > 22) { await G.narr('SIDESHOWS BY THE SEASHORE. The painted banners flap: "THE HUMAN BLOCKHEAD." "SERPENTINA." Closed.'); return; }
    const c = await G.ask({ name: 'Barker' }, 'STEP RIGHT UP! Ten in one! Ten acts for one price! Sword swallowers! Fire eaters! A man who hammers a nail into his own face — and LIKES it!', [{ label: 'Go in', right: '$10' }, 'Keep walking'], { cancel: 1 });
    if (c !== 0 || !G.canPay(10)) return; G.money(-10, 'sideshow');
    await UI.fade(true, 400);
    await G.narr('A tiny theater with wooden bleachers. A woman eats fire like it\'s a snack. A man lies on a bed of nails and takes a phone call.');
    await G.narr('Then the Blockhead: a four-inch nail, a hammer, his own nostril. Tap. Tap. Tap. A kid in front of you says, with reverence, "That\'s the best thing I\'ve ever seen."');
    G.passTime(45); G.energy(5); S.cred += 1.5; await UI.fade(false, 400);
  };
  G.actions.arcade = async function () {
    const S = G.S;
    if (T.season(S.day) === 'winter' && G.Events.fest() !== 'plunge') { await G.narr('The arcade is locked. Through the glass, a skee-ball lane glows faintly, waiting for summer.'); return; }
    const c = await G.ask(null, 'The arcade: a wall of noise. Skee-ball lanes worn smooth by a hundred years of elbows. A fortune-telling machine named Grandma.', [{ label: 'Skee-ball', right: '$2' }, { label: 'Ask Grandma your fortune', right: '$1' }, 'Leave'], { cancel: 2 });
    if (c === 0 && G.canPay(2)) { G.money(-2, false); const sc = await L.timing('SKEE-BALL', 'Roll for the 100 ring.', 5); G.give('ticket', sc); if ((S.inv.ticket || 0) >= 12) { G.give('ticket', -12); G.give('plushie'); await G.narr('You feed twelve tickets into the counter and receive a plushie that smells like 1994.'); } G.passTime(10); }
    else if (c === 1 && G.canPay(1)) { G.money(-1, false); G.Audio.sfx('bell'); await G.say({ name: 'Grandma\'s Predictions' }, G.pick(['"You will soon take a journey. It will be delayed. You will arrive anyway."', '"Someone who serves you coffee is thinking of you."', '"A great fortune awaits. It is not money. Stop asking if it is money."', '"Beware the empty car."', '"The city you are looking for is the one you are standing in."', '"Your lucky numbers: 4, 5, 6, and the express."'])); }
  };

  // =====================================================================
  // PHONE
  // =====================================================================
  L.phone = function (tab) {
    const S = G.S;
    if (UI.panelOpen()) return Promise.resolve();
    G.Audio.sfx('select');
    S.flags.unread = 0;
    const tabs = [
      { label: 'Today', render: todayTab }, { label: 'Map', render: mapTab }, { label: 'People', render: peopleTab }, { label: 'Moments', render: momentsTab }, { label: 'Bag', render: bagTab }, { label: 'Texts', render: textsTab }, { label: '⚙', render: settingsTab },
    ];
    const idx = { today: 0, map: 1, people: 2, moments: 3, bag: 4, texts: 5 }[tab] || 0;
    return UI.panel('PHONE', { tabs, tab: idx }).promise;
  };
  function todayTab(b) {
    const S = G.S, fest = D.FEST[S.day % 84];
    b.appendChild(el('div', 'kv', '<span>' + T.dowName(S.day) + ', ' + T.monthName(S.day) + ' ' + T.dom(S.day) + ' · Year ' + (T.year(S.day) + 1) + '</span><b>' + T.clock(S.t) + '</b>'));
    b.appendChild(el('div', 'kv', '<span>Today</span><b>' + G.Weather.temp(S) + '° ' + G.Weather.desc(S.weather) + '</b>'));
    b.appendChild(el('div', 'kv', '<span>Tomorrow</span><b>' + G.Weather.desc(S.forecast) + '</b>'));
    if (fest) b.appendChild(el('div', 'alert', '<b>' + fest.name + '</b> — ' + fest.text));
    const tm = D.FEST[(S.day + 1) % 84]; if (tm) b.appendChild(el('div', 'muted', 'Tomorrow: ' + tm.name));
    b.appendChild(el('div', 'sec', 'MONEY'));
    b.appendChild(el('div', 'kv', '<span>Cash</span><b>' + G.fmtMoney(S.money) + '</b>'));
    if (S.home) {
      const due = S.flags.rentDue || 0;
      b.appendChild(el('div', 'kv', '<span>' + D.APTS[S.home].name + '</span><b>' + G.fmtMoney(D.APTS[S.home].rent) + '/mo</b>'));
      if (due) { b.appendChild(el('div', 'alert', 'Rent due NOW: <b>' + G.fmtMoney(due) + '</b>')); b.appendChild(UI.btn('Pay rent', () => { UI.closePanel(); G.run(() => L.payRent()); }, 'big')); }
      else b.appendChild(el('div', 'muted', 'Next rent due in ' + (7 - (S.day % 7)) + ' day(s), on the 1st.'));
    }
    b.appendChild(el('div', 'sec', 'TO DO'));
    const todo = [];
    const of = S.jobs.office, br = S.jobs.barista;
    if (!S.home) todo.push('Get to the apartment: 1280 Jefferson St, Bushwick (L train).');
    if (S.home && !br.hired && !of.hired) todo.push('Find a job. Grind (Bushwick) is hiring. Offices in Midtown want a paper résumé.');
    if (br.hired) todo.push('Barista shifts: any day at Grind, 6:30 AM–3 PM' + (br.today ? ' (done today)' : '') + '.');
    if (of.hired) todo.push('Loopr: weekdays, be at your desk by 9:30–10 AM' + (of.today ? ' (done today)' : '') + '. You are a ' + D.OFFICE_LEVELS[of.level].title + '.');
    if (of.interview !== null && of.interview !== undefined && !of.hired) todo.push('Interview at Loopr: ' + T.dowName(of.interview) + ' before noon.');
    if (S.jobs.dogs.hired) todo.push('Walk Biscuit: mornings Uptown (W 81st), $40' + (S.jobs.dogs.today ? ' (done today)' : '') + '.');
    if (S.home && S.day >= 2) todo.push('Side money: bike courier runs from the bike shop in Bushwick.');
    if (S.garden.unlocked) todo.push('Water your garden bed at La Plazita (Union Sq). Sell at the Greenmarket Wed/Sat.');
    else if (S.garden.waitlist !== null && S.garden.waitlist !== undefined) todo.push('You\'re on Rosa\'s garden waitlist. Keep saying hello.');
    if (S.houseplant.has && !S.houseplant.watered) todo.push('Water your plant.');
    if (S.laundry > 6) todo.push('Do laundry (Bushwick laundromat).');
    if (S.home === 'apt_bushwick' && (of.hired || br.level >= 2)) todo.push('Maybe time for your own place? Apex Realty, Midtown.');
    if (!S.partner && S.day > 6) todo.push('Get to know people. Gifts help. So does showing up.');
    todo.push('Explore: Union Sq · Uptown museums & the park · Coney Island (Q/F to the end).');
    todo.forEach((t) => b.appendChild(el('div', 'row', '<div class="g">' + t + '</div>')));
    b.appendChild(el('div', 'sec', 'YOU'));
    b.appendChild(el('div', 'kv', '<span>Street cred</span><b>' + Math.floor(S.cred) + '</b>'));
    b.appendChild(el('div', 'kv', '<span>Subway sense</span><b>' + Math.round(G.Subway.skill() * 100) + '%</b>'));
    b.appendChild(el('div', 'kv', '<span>Moments</span><b>' + Object.keys(S.moments).length + ' / ' + Object.keys(D.MOMENTS).length + '</b>'));
  }
  function mapTab(b) {
    const S = G.S;
    const cv = el('canvas'); cv.width = 352; cv.height = 424; cv.style.cssText = 'width:100%;max-width:352px;display:block;margin:0 auto;border-radius:8px;image-rendering:pixelated';
    b.appendChild(cv); G.Subway.drawMap(cv);
    b.appendChild(el('div', 'sec', 'SERVICE STATUS'));
    G.Subway.notices().forEach((n) => b.appendChild(el('div', 'alert', n)));
    b.appendChild(el('div', 'muted', UI.bullet('Q') + ' 86 St (the Met) ↔ Herald Sq ↔ Union Sq ↔ Coney Island<br>' + UI.bullet('F') + ' Herald Sq ↔ 14 St–6 Av ↔ Coney Island<br>' + UI.bullet('L') + ' 8 Av ↔ 6 Av ↔ Union Sq ↔ Jefferson St<br>' + UI.bullet('C') + ' 81 St (museum) ↔ Penn Station ↔ 14 St–8 Av &nbsp; ' + UI.bullet('A') + ' same, express'));
    if (game.map.key !== 'car' && !G.Jobs.busy()) {
      b.appendChild(el('div', 'sec', 'CALL A CAR'));
      const co = G.Subway.cabOptions();
      if (co.surge > 1.05) b.appendChild(el('div', 'muted', '⚡ Surge pricing ×' + co.surge.toFixed(1)));
      co.list.forEach((o) => { const row = el('div', 'row', '<div class="g">' + o.label + '</div><div class="price">' + G.fmtMoney(o.cost) + '</div>'); row.appendChild(UI.btn('Go', () => { UI.closePanel(); G.run(() => G.Subway.cab(o)); }, G.canPay(o.cost) ? '' : 'dis')); b.appendChild(row); });
    }
  }
  function peopleTab(b) {
    const S = G.S, ids = Object.keys(G.People.defs).filter((k) => S.met[k] && k !== 'mom');
    if (!ids.length) { b.appendChild(el('div', 'muted', 'You don\'t know anyone yet. Eight million people, and you don\'t know one. Go say hi.')); return; }
    ids.sort((a, c) => (S.hearts[c] || 0) - (S.hearts[a] || 0));
    ids.forEach((id) => {
      const d = G.People.defs[id];
      const row = el('div', 'row');
      const pc = el('canvas'); pc.width = 48; pc.height = 48; pc.style.cssText = 'width:44px;height:44px;image-rendering:pixelated;border-radius:6px;background:#2a3158;flex:0 0 auto';
      pc.getContext('2d').drawImage(G.portraitOf(id), 0, 0);
      row.appendChild(pc);
      row.appendChild(el('div', 'g', '<b>' + d.name + '</b>' + (S.partner === id ? ' <span style="color:#ff9fd0">♥ partner</span>' : '') + '<br>' + UI.hearts(S.hearts[id] || 0) + '<small>' + G.People.whereText(id) + (d.loves.length && (S.hearts[id] || 0) >= 2 ? ' · loves: ' + d.loves.join(', ') : '') + '</small>'));
      b.appendChild(row);
    });
  }
  function momentsTab(b) {
    const S = G.S, all = Object.keys(D.MOMENTS), have = all.filter((k) => S.moments[k]);
    b.appendChild(el('div', 'muted', have.length + ' of ' + all.length + ' New York moments collected.'));
    all.forEach((k) => { const m = D.MOMENTS[k], got = S.moments[k]; b.appendChild(el('div', 'moment' + (got ? '' : ' locked'), UI.icon(got ? 'star' : 'pin') + '<div><b>' + (got ? m[0] : '???') + '</b><small>' + (got ? m[1] : 'Still out there somewhere.') + '</small></div>')); });
  }
  function bagTab(b) {
    const S = G.S, ids = Object.keys(S.inv);
    if (!ids.length) { b.appendChild(el('div', 'muted', 'Your tote bag is empty, except for a receipt and a single loose almond.')); }
    ids.forEach((id) => {
      const it = D.ITEMS[id] || { name: id, icon: 'star' };
      const row = el('div', 'row', UI.icon(it.icon) + '<div class="g">' + UI.esc(it.name) + (S.inv[id] > 1 ? ' ×' + S.inv[id] : '') + (it.desc ? '<small>' + UI.esc(it.desc) + '</small>' : '') + '</div>');
      if (it.eat) row.appendChild(UI.btn(it.caf ? 'Drink' : 'Eat', () => { G.give(id, -1); L.eat(id); b.innerHTML = ''; bagTab(b); }));
      b.appendChild(row);
    });
    if (S.groceries) b.appendChild(el('div', 'muted', 'Groceries at home: ' + S.groceries + ' meal(s).'));
    const f = Object.keys(S.furniture); if (f.length) b.appendChild(el('div', 'muted', 'Furniture: ' + f.map((k) => D.FURNITURE[k].name).join(', ')));
  }
  function textsTab(b) {
    const S = G.S;
    if (!S.sms.length) b.appendChild(el('div', 'muted', 'No messages.'));
    S.sms.forEach((m) => b.appendChild(el('div', 'sms', '<small>' + T.dowName(m.day) + ' ' + T.clock(m.t) + '</small><b>' + UI.esc(G.nameOf(m.from) || m.from) + '</b><br>' + UI.esc(m.text))));
  }
  function settingsTab(b) {
    const S = G.S;
    b.appendChild(UI.btn(G.Audio.muted ? 'Sound: OFF' : 'Sound: ON', () => { G.Audio.unlock(); G.Audio.setMute(!G.Audio.muted); b.innerHTML = ''; settingsTab(b); }, 'big alt'));
    b.appendChild(UI.btn('Save game', () => { G.save(); UI.toast('Saved.'); }, 'big alt'));
    b.appendChild(UI.btn('Quit to title', () => { G.save(); location.reload(); }, 'big alt'));
    b.appendChild(el('div', 'sec', 'HOW TO PLAY'));
    b.appendChild(el('div', 'muted', 'Tap a spot to walk there; tap a person, door, counter or train to use it. Or drag anywhere to steer. <b>A</b> also talks, opens, and boards. Hold <b>B</b> to hustle. Keyboard: arrows/WASD, Z/Space, X, M.<br><br>The game saves when you change places and when you sleep. A month is one week long; rent is due on the 1st. Be in bed by 2 AM or the city will put you to bed itself.'));
    b.appendChild(el('div', 'sec', 'STATS'));
    b.appendChild(el('div', 'kv', '<span>Subway rides</span><b>' + S.sub.rides + '</b>')); b.appendChild(el('div', 'kv', '<span>Times lost</span><b>' + S.sub.lost + '</b>'));
    b.appendChild(el('div', 'kv', '<span>BECs eaten</span><b>' + S.stats.becs + '</b>')); b.appendChild(el('div', 'kv', '<span>Slices</span><b>' + S.stats.slices + '</b>')); b.appendChild(el('div', 'kv', '<span>Coffees</span><b>' + S.stats.coffees + '</b>'));
    b.appendChild(el('div', 'kv', '<span>Earned / spent</span><b>' + G.fmtMoney(S.stats.earned) + ' / ' + G.fmtMoney(S.stats.spent) + '</b>'));
  }

  // =====================================================================
  // CLOCK PRESSURE
  // =====================================================================
  L.passOut = async function () {
    const S = G.S;
    if (G.Subway) G.Subway.abort(); if (G.Jobs) G.Jobs.abort();
    await G.narr('It\'s 2 AM. Your body makes an executive decision.');
    if (!S.home) {
      await G.narr('...You wake up to someone shaking your shoulder. "Yo. {name}? I\'m Dev. You fell asleep. I came looking — you weren\'t answering texts."');
      S.home = 'apt_bushwick'; S.met.dev = S.day + 1; S.hearts.dev = 0; G.setQuest('job');
    } else if (game.map.key !== S.home) {
      const fare = Math.min(S.money, 34);
      await G.narr(fare >= 34 ? 'You don\'t remember the cab. Your bank account does.' : 'You don\'t remember getting home. Your feet do. All forty blocks of it.');
      if (fare > 0) G.money(-fare, 'late-night cab');
    }
    await L.sleep({ passout: true });
  };
  let warnT = 0;
  game.hooks.tick.push((dt) => {
    const S = G.S;
    if (S.t >= 1560 && !game.busy && !UI.modal && !game.halt) { G.run(L.passOut); return; }
    warnT -= dt;
    if (warnT <= 0) {
      warnT = 20;
      if (S.t >= 1500 && S.flags.warn2 !== S.day) { S.flags.warn2 = S.day; UI.toast('It\'s 1 AM. You should really get home.', null, 'bad'); }
      if (S.energy < 12 && S.flags.warnE !== S.day) { S.flags.warnE = S.day; UI.toast('You\'re running on fumes. Eat something or sleep.', 'bolt', 'bad'); }
    }
  });
})();
