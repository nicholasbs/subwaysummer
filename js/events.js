// Story & happenings: intro, quests, moments, festivals, street events, heart events, the one-year ending.
(function () {
  'use strict';
  const E = (G.Events = {});
  const game = G.game, R = G.R, UI = G.UI, T = G.Time, Art = G.Art, D = G.Data, W = G.World;
  const hNow = () => G.S.t / 60;
  const yd = () => G.S.day % 84;
  E.fest = () => { const f = D.FEST[yd()]; return f ? f.id : null; };

  // ---------- moments ----------
  const later = [];
  E.moment = function (id) {
    const S = G.S; if (S.moments[id] || !D.MOMENTS[id]) return false;
    S.moments[id] = S.day + 1; S.cred += 1.5;
    const m = D.MOMENTS[id];
    UI.toast('<b>NYC MOMENT</b><br>' + UI.esc(m[0]) + ' <small>' + UI.esc(m[1]) + '</small>', 'star', 'moment');
    G.Audio.sfx('moment');
    if (game.player) game.player.emote('star', 1.5);
    if (S.cred >= 34) E.moment('walkfast');
    return true;
  };
  E.momentLater = (id) => later.push(id);

  // ---------- music ----------
  E.music = function () {
    const M = game.map, S = G.S; if (!M) return;
    const k = M.key, A = G.Audio;
    let tr;
    if (k === 'station' || k === 'car' || k === 'penn') tr = 'subway';
    else if (['luckys', 'omalleys', 'basement'].includes(k)) tr = 'bar';
    else if (['moma', 'met', 'amnh'].includes(k)) tr = 'museum';
    else if (k === 'office') tr = 'work';
    else if (!M.outdoor) tr = 'home';
    else if (k === 'coney' && T.season(S.day) !== 'winter' && !T.isNight(S)) tr = 'coney';
    else if (T.isNight(S)) tr = 'night';
    else tr = T.season(S.day);
    if (E.musicOverride) tr = E.musicOverride;
    A.music(tr);
    const w = G.Weather.current();
    if (k !== 'car') A.amb(M.outdoor && (w === 'rain' || w === 'storm') ? 'rain' : null, w === 'storm' ? 0.07 : 0.04);
  };

  // ---------- extras (ambient, non-roster NPCs) ----------
  function extra(M, spotName, spec, lines, o) {
    o = o || {};
    const sp = typeof spotName === 'string' ? M.npcSpots[spotName] || M.spots[spotName] : spotName; if (!sp) return null;
    if (game.ents.some((e) => e !== game.player && Math.abs(e.x - (sp.x * 16 + 8)) < 8 && Math.abs(e.y - (sp.y * 16 + 12)) < 8)) return null;
    const e = new G.Person(spec, sp.x * 16 + 8, sp.y * 16 + 12, { dir: o.dir || 'down', wander: o.wander || 0 });
    if (o.sit) { e.sitting = true; e.pose(); }
    if (o.emote) e.emote(o.emote, 99999);
    e.label = o.label || 'Talk';
    e.interact = o.interact || (async () => { await G.say({ name: o.name || 'New Yorker', spec }, typeof lines === 'function' ? lines() : G.pick(lines)); });
    e.extra = true;
    return G.addEnt(e);
  }
  const rp = (fl) => Art.randomPerson(Math.random, fl);
  const GUARD = { skin: '#9a6642', hair: '#2a2238', hairStyle: 'short', top: '#3a4a68', bottom: '#2a2238', tie: '#2a2238', formal: true, indoor: true };
  class Cat extends G.Ent {
    constructor(x, y, col, col2) { super(x, y); this.spr = new R.Sprite(Art.catSheet(col, col2), 16, 16, { oy: 1 }); this.t = Math.random() * 5; this.h = 14; this.label = 'Pet'; this.solid = true; this.bw = 8; this.bh = 6;
      this.interact = async () => { G.Audio.sfx('meow'); this.emote('heart'); await G.narr(G.pick(['Bodega the cat allows it. Her eyes close. A purr starts up like a tiny generator.', 'She headbutts your shin once, firmly, and returns to guarding the chips.', 'She is asleep on the bread. You pet her. She remains asleep on the bread.'])); G.energy(4); E.moment('bodegacat'); }; this.sync(); }
    update(dt) { this.t += dt; this.tickEmote(dt); this.spr.frame(Math.floor(this.t * 1.2) % 2, 0); this.sync(); }
  }
  function populateExtras(M) {
    const S = G.S, h = hNow(), k = M.key, dow = T.dow(S.day), fest = E.fest();
    if (k === 'penn') { ['a', 'b', 'c'].forEach((s, i) => extra(M, s, rp(i === 1 ? 'suit' : 'tourist'), ['Track 7? TRACK 7?! It said track 12 a second ago!', 'I\'ve been staring at this board for an hour. I think it\'s staring back.', 'Is this New Jersey Transit or the Long Island Rail Road? ...Is this even a train station?', 'First time in the city? Word of advice: don\'t stop walking at the top of the stairs. Ever.'], { name: 'Traveler', wander: 10 })); }
    if (k === 'bodega') G.addEnt(new Cat(M.npcSpots.cat.x * 16 + 8, M.npcSpots.cat.y * 16 + 12, '#ee8a2e', '#f4f1e8'));
    if (k === 'office' && dow < 5 && h >= 8.5 && h < 18.5) {
      extra(M, 'reception', G.Jobs && { skin: '#e8b890', hair: '#2a2238', hairStyle: 'pony', top: '#f4f1e8', bottom: '#2a2238', headphones: '#5a5d6a', indoor: true }, [], { name: 'Front Desk', interact: () => G.objHandlers.reception() });
      extra(M, 'cw1', rp('suit'), ['Can\'t talk. On mute. Wait — am I on mute?', 'Per my last email...', 'I\'ve been in back-to-backs since nine. I have forgotten my own name.'], { name: 'Coworker', dir: 'up' });
      extra(M, 'cw2', rp('suit'), ['Do you know how to unjam the printer? Nobody does. It\'s a philosophical jam.', 'Is it Friday? It feels like it should be Friday.'], { name: 'Coworker', dir: 'up' });
    }
    if (['moma', 'met', 'amnh'].includes(k)) {
      extra(M, 'guard', GUARD, ['Step back from the art, please.', 'No flash. ...That includes the phone flash. Yes, that one.', 'Forty years I\'ve stood in this room. You start to notice things. That painting? It looks back.', 'Bathrooms are downstairs. Everybody asks. I\'m thinking of getting it tattooed.'], { name: 'Guard' });
      for (let i = 0; i < 3; i++) { const f = W.findWalk(); if (f) extra(M, f, rp(G.pick(['tourist', null, 'hip'])), ['Shh.', 'I don\'t get it. But I feel like I\'m not supposed to say that.', 'My kid could paint that. My kid has not, however, painted that.', '*whispering* ...is that the real one?'], { name: 'Visitor', dir: 'up' }); }
    }
    if (['luckys', 'omalleys'].includes(k) && h >= 17) {
      ['stool2', 'stand2', 'booth'].forEach((s) => { if (Math.random() < (h >= 20 ? 0.8 : 0.4)) extra(M, s, rp(k === 'luckys' ? 'hip' : 'suit'), k === 'luckys' ? ['I\'m in a band. No, a different band.', 'This place used to be a different bar that was pretending to be this bar.', 'I moved here for six months. That was nine years ago.'] : ['Happy hour ends at seven and so does my will to live.', 'I work in finance. Don\'t ask what I do. I don\'t know either.', 'GO SPORTS. I mean — which sports are on?'], { name: 'Regular', dir: s === 'booth' ? 'right' : 'up', sit: s === 'booth' }); });
      if (fest === 'nye' && k === 'luckys') E.musicOverride = 'bar';
    }
    if (k === 'basement') {
      if (dow === 0 && h >= 19) ['aud1', 'aud3', 'aud4', 'aud5'].forEach((s) => extra(M, s, rp('hip'), ['I\'m number nine on the list. I\'ve been number nine for two hours.', 'My whole set is about my roommate. He\'s sitting right there. He doesn\'t know.', 'Shh, this guy\'s about to bomb. I love this part.'], { name: 'Comic', dir: 'up', sit: true }));
      else extra(M, 'bar', rp(null), ['Open mic\'s on Mondays. Tonight it\'s just me and the ice machine.'], { name: 'Bartender' });
    }
    if (k === 'grind' && h >= 7 && h < 17 && !game.ents.some((e) => e.npc === 'marcus')) extra(M, 'laptop', { skin: '#f6d3b0', hair: '#5a3d28', hairStyle: 'short', top: '#5a5d6a', bottom: '#3a4a68', glasses: true, beard: '#5a3d28', indoor: true }, ['FADE IN: A coffee shop. A WRITER, handsome but tortured, stares at a laptop. ...That\'s all I have.', 'Don\'t tell me how it ends. I don\'t know how it ends. Do YOU know how it ends?', 'I\'m on page one. But it\'s a really good page one.'], { name: 'Laptop Guy', dir: 'up', sit: true });
    if (k === 'bookstore' && !game.ents.some((e) => e.npc === 'june')) extra(M, 'browse', rp('hip'), ['*reading the back cover of the same book for the ninth time*', 'I only read dead authors. They can\'t disappoint you on social media.'], { name: 'Browser', dir: 'up' });
    if (k === 'uptown' && h >= 9 && h < 20 && !G.Weather.precip()) extra(M, 'hotdog', { skin: '#c98e62', hair: '#2a2238', hairStyle: 'short', top: '#d8473d', bottom: '#2a2238', apron: '#f4f1e8', hat: '#d8473d', hatType: 'cap' }, ['Dog? Pretzel? Directions are a dollar. I\'m kidding. The Met is right there. It\'s the enormous building.'], { name: 'Vendor' });
    if ((k === 'union' || k === 'midtown') && h >= 10 && h < 22 && !G.Weather.precip() && Math.random() < 0.7) {
      const act = G.pick([['a full drum kit made of buckets', 'note'], ['a violin, playing something that makes the pigeons hold still', 'note'], ['a man painted silver, standing perfectly still', 'dots'], ['breakdancers with a boombox and a cardboard floor', 'note']]);
      extra(M, 'busker', rp('hip'), [], { name: 'Busker', emote: act[1], label: 'Watch', interact: async () => { const c = await G.ask(null, 'A street performer: ' + act[0] + '. A loose half-circle of people has formed.', ['Tip $1', 'Watch for a minute'], { cancel: 1 }); if (c === 0 && G.canPay(1)) { G.money(-1, false); S.cred += 0.4; } G.energy(3); G.passTime(5); } });
    }
    // umbrella guy appears with the rain
    if (M.outdoor && ['rain', 'storm'].includes(G.Weather.current()) && (k === 'midtown' || k === 'union' || k === 'bushwick')) {
      const st = { midtown: 'subway_midtown', union: 'subway_union', bushwick: 'subway_bushwick' }[k], sp = M.spots[st];
      if (sp) extra(M, { x: sp.x + 2, y: sp.y }, { skin: '#6e4428', hair: '#2a2238', hairStyle: 'buzz', top: '#2a2238', bottom: '#3a4a68', hat: '#2a2238', hatType: 'cap' }, [], { name: 'Umbrella Guy', label: 'Buy', interact: async () => {
        if (S.inv.umbrella) { await G.say({ name: 'Umbrella Guy' }, 'You got one already. Come back when it breaks. It\'ll break.'); return; }
        const c = await G.ask({ name: 'Umbrella Guy' }, 'Umbrella umbrella umbrella. Five dollars. It was three dollars before it started raining. Supply and demand, my friend.', ['Buy ($5)', 'I\'ll just get wet'], { cancel: 1 });
        if (c === 0 && G.canPay(5)) { G.money(-5, false); G.give('umbrella'); }
      } });
    }
    streetEvents(M);
    festivalEnter(M);
  }
  function streetEvents(M) {
    const S = G.S, h = hNow(), k = M.key, season = T.season(S.day), w = G.Weather.current();
    if (!M.outdoor) return;
    const seed = G.hash(S.day, 3, 17);
    // Mister Softee (summer afternoons)
    if (season === 'summer' && !G.Weather.precip() && h >= 12 && h < 21 && ((k === 'bushwick' && seed < 0.5) || (k === 'uptown' && seed >= 0.5))) {
      const sp = k === 'bushwick' ? M.npcSpots.curb : M.npcSpots.dogSpot;
      const t = new G.Ent(sp.x * 16 + 8, sp.y * 16 + 14); t.spr = new R.Sprite(Art.softee(), 44, 26); t.solid = true; t.bw = 24; t.bh = 10; t.h = 26; t.label = 'Order';
      t.interact = async () => { S.flags.softeeHere = 1; await G.Life.shop('icecream'); S.flags.softeeHere = 0; }; t.sync(); G.addEnt(t);
      setTimeout(() => { if (game.map === M) G.Audio.sfx('jingle'); }, 1200);
    }
    // open hydrant on heat days
    if (w === 'heat' && k === 'bushwick' && h >= 11 && h < 20) {
      const sp = M.npcSpots.stoop, hx = sp.x * 16 + 40, hy = sp.y * 16 + 20;
      const e = new G.Ent(hx, hy); e.label = 'Run through'; e.h = 10; e.t = 0;
      e.update = function (dt) { this.t += dt; if (Math.random() < dt * 30) W.spark(hx + 6, hy - 4, G.pick(['#a8d8ff', '#ffffff', '#7dc0f0']), 2); };
      e.interact = async () => { G.Audio.sfx('splash'); await G.narr('Somebody cracked the hydrant with a wrench. A fan of cold water arcs across the whole street. Kids are shrieking. You hesitate for one second — and then you run straight through it, fully clothed, like everybody else.'); G.energy(18); E.moment('hydrant'); S.cred += 1; };
      G.addEnt(e);
      extra(M, { x: sp.x + 4, y: sp.y + 1 }, Object.assign(rp(null), { summerShorts: true }), ['WOOOOO!', 'My mom\'s gonna kill me. Worth it!'], { name: 'Kid', wander: 24 });
    }
    // stooping: free stuff on the curb
    const free = ['couch', 'lamp', 'records', 'rug'].filter((f) => !S.furniture[f]);
    if (k === 'bushwick' && S.home && free.length && G.hash(S.day, 9, 2) < 0.3 && !G.Weather.precip() && S.flags.stooped !== S.day && season !== 'winter') {
      const item = free[Math.floor(G.hash(S.day, 5, 5) * free.length)], f = D.FURNITURE[item], sp = M.npcSpots.curb;
      const e = new G.Ent((sp.x + 3) * 16 + 8, sp.y * 16 + 12); const ic = Art.icon(f.icon); e.spr = new R.Sprite(ic, 16, 16, { oy: 1 }); e.solid = true; e.bw = 9; e.bh = 6; e.h = 16; e.label = 'Look'; e.sync();
      e.interact = async () => {
        const c = await G.ask(null, 'On the curb: a ' + f.name.toLowerCase() + ', with a sign taped to it. "FREE. WORKS. NO BEDBUGS (PROBABLY)." This is called stooping. It is how this city is furnished.', ['Carry it home', 'Inspect it first', 'Leave it'], { cancel: 2 });
        if (c === 2 || c === undefined) return;
        if (c === 1) { await G.narr('You check the seams with your phone flashlight like Mika taught you. Clean. A passerby says, "If you don\'t take that, I will."'); }
        await G.narr('You haul it up three flights. Dev holds the door and offers encouragement instead of help.');
        S.furniture[item] = true; S.flags.stooped = S.day; G.energy(-14); G.passTime(25); e.remove(); E.moment('stoop'); UI.toast(f.name + ' — free!', f.icon);
      };
      G.addEnt(e);
    }
    // film shoot
    if ((k === 'union' || k === 'bushwick') && G.hash(S.day, 13, 8) < 0.12 && h >= 8 && h < 19 && S.day > 3) {
      const sp = k === 'union' ? M.npcSpots.bookOut : M.npcSpots.grindOut;
      extra(M, { x: sp.x + 1, y: sp.y + 1 }, { skin: '#f6d3b0', hair: '#d8a85a', hairStyle: 'pony', top: '#2a2238', bottom: '#2a2238', headphones: '#d8473d' }, [], { name: 'Production Assistant', interact: async () => { await G.say({ name: 'Production Assistant' }, 'Sorry, we\'re rolling! Can you just — wait here — or go around? It\'s for "Law & Order: Parking Division." ...No, I can\'t tell you who\'s in it. ...Yes, it\'s him.'); E.moment('film'); } });
    }
    // celebrity
    if ((k === 'union' || k === 'midtown' || k === 'uptown') && Math.random() < 0.05 && S.day > 2 && !S.moments.celeb) {
      const f = W.findWalk((tx, ty) => Math.hypot(tx * 16 - game.player.x, ty * 16 - game.player.y) > 80);
      if (f) extra(M, f, { skin: '#e8b890', hair: '#2a2238', hairStyle: 'short', top: '#2a2238', bottom: '#2a2238', hat: '#2a2238', hatType: 'cap', glasses: true }, [], { name: '???', wander: 30, interact: async () => { await G.narr('Baseball cap, sunglasses, walking fast. It\'s — is that — it IS. From the movie. From ALL the movies. Getting a juice like a person.'); const c = await G.choose(['Play it cool', 'Say "big fan"']); await G.narr(c === 0 ? 'You look at a parking sign with tremendous focus. They pass. You text everyone you know.' : 'They say "thanks, man" without slowing down. It was fine. It was totally fine. You will think about it for six years.'); E.moment('celeb'); } });
    }
    if (k === 'uptown' && season === 'fall' && !G.Weather.precip() && T.monthIdx(S.day) >= 5) setTimeout(() => { if (game.map === M) E.moment('leaves'); }, 6000);
  }

  // ---------- festivals ----------
  E.whereOverride = function (id) {
    const S = G.S, f = E.fest(), h = hNow();
    const friend = (S.hearts[id] || 0) >= 3 || id === 'dev' || id === 'mika';
    if (f === 'thanks' && h >= 16.5 && h < 22 && friend && ['dev', 'mika', 'june', 'nico', 'zoe', 'marcus', 'priya'].includes(id)) return { map: 'apt_bushwick', spot: { dev: 'kitchen', mika: 'living', june: 'couch', nico: 'drums', zoe: 'easel', marcus: { x: 5, y: 7 }, priya: { x: 6, y: 5 } }[id], dir: 'down' };
    if (f === 'nye' && h >= 21 && friend && ['dev', 'mika', 'june', 'zoe', 'marcus', 'priya'].includes(id)) return { map: 'luckys', spot: { dev: 'stand', mika: 'booth', june: 'stool1', zoe: 'stool2', marcus: 'pool', priya: 'stand2' }[id], dir: 'up' };
    if (f === 'nye' && id === 'nico' && h >= 17) return { map: 'luckys', spot: 'bartender', dir: 'down' };
    if (f === 'mermaid' && h >= 12 && h < 17 && id === 'june') return { map: 'coney', spot: 'boardwalk', dir: 'down' };
    if (f === 'halloween' && h >= 19 && id === 'zoe') return { map: 'union', spot: 'parade', dir: 'down' };
    if (f === 'marathon' && id === 'priya') return null;
    return undefined;
  };
  // spots given as {x,y} objects need translating for spawnNPCs: handled there via w.x; normalize
  const _where = G.People.where;
  G.People.where = function (id) { const w = _where(id); if (w && w.spot && typeof w.spot === 'object') return Object.assign({}, w, { x: w.spot.x, y: w.spot.y, spot: null }); return w; };
  E.riderSpec = function (spec) {
    const f = E.fest();
    if (f === 'nopants') return Object.assign({}, spec, { pantsless: true });
    if (f === 'santacon' && Math.random() < 0.7) return Object.assign({}, spec, { costume: 'santa', top: '#d8473d', bottom: '#d8473d' });
    if (f === 'halloween' && Math.random() < 0.6) return Object.assign({}, spec, { costume: G.pick(['witch', 'ears']) });
    if (f === 'mermaid' && Math.random() < 0.5) return Object.assign({}, spec, { hair: G.pick(['#ee7fb0', '#2fa7a0', '#8e5bc4']), hairStyle: 'long', top: G.pick(['#2fa7a0', '#ee7fb0']) });
    if (f === 'stpat' && Math.random() < 0.6) return Object.assign({}, spec, { top: '#3fa652', hat: '#3fa652', hatType: 'cap' });
    return spec;
  };
  E.festLine = function (id) {
    const f = E.fest();
    const L = {
      henge: 'It\'s Manhattanhenge tonight. Sun sets dead center down the cross streets. The whole city stops and holds up a phone.',
      july4: 'Fireworks tonight! Best view\'s from a roof. Or Coney, if you can stand the train back.',
      halloween: 'Halloween in the Village. Last year I saw a guy dressed as the G train. Nobody could find him. Perfect costume.',
      thanks: 'Friendsgiving at the Bushwick place at five. Nobody\'s allowed to be alone today. That\'s the rule.',
      santacon: 'SantaCon. Thousands of Santas, all of them drunk by noon. Stay out of Midtown. Guard your joy.',
      nye: 'New Year\'s Eve! Whatever you do, do NOT go to Times Square. Lucky\'s. Midnight. Be there.',
      plunge: 'People are jumping in the ocean at Coney today. In January. I respect it. I will not be joining it.',
      nopants: 'It\'s the No Pants Subway Ride. Nobody knows why. Don\'t make eye contact. Or do. It\'s chaos.',
      tree: 'They light the big tree tonight. It\'s corny. Go anyway. Everyone should see it once.',
      mermaid: 'Mermaid Parade today! Coney Island. Wear glitter. You\'ll be finding it in your apartment until March.',
    }[f];
    return L || null;
  };
  E.talkOverride = async function (id, ent) {
    const S = G.S, f = E.fest();
    if (f === 'thanks' && game.map.key === 'apt_bushwick' && hNow() >= 16.5 && S.flags.thanksDone !== S.day) { await thanksgiving(); return true; }
    return false;
  };
  async function thanksgiving() {
    const S = G.S; S.flags.thanksDone = S.day;
    const food = Object.keys(S.inv).find((k) => D.ITEMS[k] && (D.ITEMS[k].eat || (D.ITEMS[k].tags || []).includes('produce')));
    await G.say('dev', 'YOU MADE IT. Okay everybody, {name}\'s here, we can eat! The turkey is — don\'t look at the turkey. Look at the sides.');
    if (food) { G.give(food, -1); await G.say('mika', 'You brought ' + D.ITEMS[food].name.toLowerCase() + '? Put it on the table. Honestly it\'s the most competent dish here.'); ['dev', 'mika'].forEach((n) => G.People.heart(n, 0.5)); }
    await UI.fade(true, 500);
    await G.narr('The table is a door on two sawhorses. There are eleven chairs and four of them are amps. Everybody brought something; nobody brought enough forks.');
    await G.narr('Mika says you each have to say one thing you\'re grateful for. Dev says "cymbals." Someone says "rent stabilization." When it gets to you, you look around the room and it takes you a second to talk.');
    game.ents.forEach((e) => { if (e.npc && e.npc !== 'hassan') G.People.heart(e.npc, 0.6, true); });
    G.energy(50); S.meals += 2; G.passTime(150);
    await UI.fade(false, 500);
    E.moment('thanks');
    G.sms('mom', 'Happy Thanksgiving, sweetheart. We miss you. Your father made the stuffing and it\'s terrible. I\'m glad you have people there.');
  }
  // full-screen pixel fireworks over a skyline (shown above the fade)
  E.fireShow = function (secs) {
    return new Promise((resolve) => {
      const host = document.getElementById('game') || document.body;
      const cv = document.createElement('canvas'); const W2 = 120, H2 = Math.round(120 * innerHeight / innerWidth);
      cv.width = W2; cv.height = H2; cv.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;image-rendering:pixelated;z-index:36;';
      host.appendChild(cv);
      const c = cv.getContext('2d'); const parts = [], rockets = []; let t = 0, last = performance.now(), nextR = 0.2, done = false;
      const cols = ['#ffd060', '#ff6b6b', '#7fd6ff', '#b58cff', '#7dffa8', '#fff3c4', '#ff9fd0'];
      const sky = []; let x = 0, i = 0; while (x < W2) { const bw = 5 + ((G.hash(i, 3, 1) * 9) | 0); sky.push([x, bw, 10 + ((G.hash(i, 3, 2) * 34) | 0)]); x += bw; i++; }
      const end = () => { if (done) return; done = true; cv.remove(); resolve(); };
      const tap = () => { if (t > 2.5) end(); };
      cv.addEventListener('touchstart', tap, { passive: true }); cv.addEventListener('mousedown', tap);
      const frame = (now) => {
        if (done) return;
        const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
        c.fillStyle = 'rgba(10,8,24,0.28)'; c.fillRect(0, 0, W2, H2);
        nextR -= dt;
        if (nextR <= 0 && t < secs - 1.5) { nextR = 0.18 + Math.random() * 0.5; rockets.push({ x: 12 + Math.random() * (W2 - 24), y: H2 * 0.72, vy: -(70 + Math.random() * 50), ty: H2 * (0.12 + Math.random() * 0.3), col: G.pick(cols) }); }
        for (let k = rockets.length - 1; k >= 0; k--) {
          const r = rockets[k]; r.y += r.vy * dt; c.fillStyle = '#fff3c4'; c.fillRect(r.x | 0, r.y | 0, 1, 2);
          if (r.y <= r.ty) { rockets.splice(k, 1); const n = 26 + ((Math.random() * 22) | 0), ring = Math.random() < 0.35, sp = 22 + Math.random() * 22; for (let j = 0; j < n; j++) { const a = (j / n) * 6.283, v = ring ? sp : sp * (0.3 + Math.random() * 0.8); parts.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.9 + Math.random() * 0.8, col: Math.random() < 0.15 ? '#ffffff' : r.col }); } if (G.Audio) G.Audio.sfx('boom'); }
        }
        for (let k = parts.length - 1; k >= 0; k--) {
          const q = parts[k]; q.life -= dt; if (q.life <= 0) { parts.splice(k, 1); continue; }
          q.vy += 26 * dt; q.vx *= 0.985; q.vy *= 0.985; q.x += q.vx * dt; q.y += q.vy * dt;
          if (q.life < 0.3 && ((t * 30) | 0) % 2) continue;
          c.fillStyle = q.col; c.fillRect(q.x | 0, q.y | 0, 1, 1);
        }
        // skyline + crowd silhouette
        const base = H2 * 0.8;
        c.fillStyle = '#120f24'; sky.forEach((b) => c.fillRect(b[0], base - b[2], b[1], b[2] + 2));
        sky.forEach((b, bi) => { for (let yy = base - b[2] + 2; yy < base - 1; yy += 3) for (let xx = b[0] + 1; xx < b[0] + b[1] - 1; xx += 2) if (G.hash(xx, yy | 0, bi) > 0.72) { c.fillStyle = '#ffd97a'; c.fillRect(xx, yy | 0, 1, 1); } });
        c.fillStyle = '#07060f'; c.fillRect(0, base, W2, H2 - base);
        for (let xx = 0; xx < W2; xx += 3) { const hh = 2 + ((G.hash(xx, 9, 9) * 3) | 0); c.fillRect(xx, H2 * 0.9 - hh, 2, hh + 2); }
        c.fillStyle = '#0c0a18'; c.fillRect(0, H2 * 0.9, W2, H2);
        if (t >= secs) return end();
        requestAnimationFrame(frame);
      };
      c.fillStyle = '#0a0818'; c.fillRect(0, 0, W2, H2);
      requestAnimationFrame(frame);
    });
  };
  E.fireworks = async function (where) {
    const S = G.S;
    await UI.fade(true, 400);
    G.Audio.sfx('boom');
    await G.narr(where === 'roof' ? 'You climb out the window and up the fire escape to the roof. Half the building is already up there with folding chairs and a cooler.' : 'The whole beach is a crowd, faces turned up.');
    await G.narr('The first one goes up from the river — a thud you feel in your chest, then gold, falling. Then they come in waves. Every roof in Brooklyn is cheering at once.');
    await E.fireShow(9);
    G.Audio.sfx('cheer');
    G.passTime(40); G.energy(8); E.moment('fireworks');
    await UI.fade(false, 400);
  };
  function festivalEnter(M) {
    const S = G.S, f = E.fest(), k = M.key, h = hNow();
    W.crowdMul = 1; W.pedSpec = null; W.noCars = false; W.fireworks = 0; W.extraLights = null;
    if (!f) return;
    if (f === 'mermaid' && k === 'coney' && h >= 11.5 && h < 17.5) {
      W.crowdMul = 2.2; W.pedSpec = (s) => Object.assign(s, { hair: G.pick(['#ee7fb0', '#2fa7a0', '#8e5bc4', '#f0c43c', '#3d6fd8']), hairStyle: G.pick(['long', 'curly', 'afro']), top: G.pick(['#2fa7a0', '#ee7fb0', '#8e5bc4', '#f0c43c']), summerShorts: true });
      E.musicOverride = 'coney';
      setTimeout(() => { if (game.map !== M) return; G.runSoon(async () => { await G.narr('The Mermaid Parade. Brass bands, a float shaped like a lobster, a man in a clamshell bikini on stilts. Everybody is covered in glitter. Within thirty seconds, so are you.'); E.moment('mermaid'); }); }, 1500);
    }
    if (f === 'streetfair' && k === 'union' && h >= 10 && h < 19) {
      W.crowdMul = 1.8;
      extra(M, 'parade', { skin: '#c98e62', hair: '#2a2238', top: '#f4f1e8', bottom: '#2a2238', apron: '#d8473d' }, [], { name: 'Fair Vendor', label: 'Shop', interact: () => G.Life.shop('fair') });
      extra(M, 'market', rp(null), ['Tube socks! Six pair, five dollars! Bedsheets! Thousand thread count! Don\'t count \'em!'], { name: 'Sheet Guy' });
    }
    if (f === 'halloween' && k === 'union' && h >= 18.5) {
      W.crowdMul = 2; W.noCars = true; W.pedSpec = (s) => (Math.random() < 0.75 ? Object.assign(s, { costume: G.pick(['witch', 'ears', 'witch']) }) : s);
      setTimeout(() => { if (game.map !== M) return; G.runSoon(async () => { await G.narr('The Village Halloween Parade pours through the square: giant skeleton puppets on poles, a marching band dressed as bees, forty people doing the same zombie dance. A man dressed as a MetroCard says "swipe me" to everyone. Nobody does.'); E.moment('halloween'); }); }, 1500);
    }
    if (f === 'marathon' && k === 'uptown' && h >= 8.5 && h < 14.5) {
      W.crowdMul = 1.6; W.pedSpec = (s) => (Math.random() < 0.6 ? Object.assign(s, { summerShorts: true, shorts: true, top: G.pick(['#f0c43c', '#ee8a2e', '#2fa7a0', '#ee7fb0']), hat: null }) : s);
      extra(M, 'metSteps', rp(null), [], { name: 'Spectator', label: 'Cheer', emote: 'note', interact: async () => {
        await G.narr('You wedge in at the barricade. Runners pour past — mile 24 — and everyone is screaming for strangers. Somebody hands you a cowbell. You don\'t ask why. You ring the cowbell.');
        if (S.met.priya && (S.hearts.priya || 0) >= 2) { await G.narr('And then — orange singlet, glasses fogged, running like the spreadsheet depends on it — PRIYA. She sees you. She points. She screams something that is either your name or "KILL ME."'); G.People.heart('priya', 1); }
        G.energy(6); G.passTime(30); E.moment('marathon'); G.Audio.sfx('cheer');
      } });
    }
    if (f === 'tree' && k === 'midtown') {
      const sp = M.npcSpots.tree;
      if (h >= 18.5) { W.crowdMul = 1.8; W.extraLights = [{ x: sp.x * 16 + 8, y: sp.y * 16, r: 80, col: [1, 0.9, 0.5], i: 1 }]; setTimeout(() => { if (game.map !== M) return; G.run(async () => { await G.narr('A countdown from the crowd — three, two, one — and fifty thousand lights come on at once. Everyone goes "ohhhh" even though they knew. Even the cops. Even you.'); if (G.Weather.current() === 'snow') await G.narr('And it\'s snowing. Of course it\'s snowing. The city is showing off.'); E.moment('tree'); }); }, 1500); }
    }
    if (f === 'santacon') { if (k === 'midtown') { W.crowdMul = 1.8; W.pedSpec = (s) => (Math.random() < 0.75 ? Object.assign(s, { costume: 'santa', top: '#d8473d', bottom: '#d8473d' }) : s); setTimeout(() => { if (game.map === M) { UI.toast('A Santa is asleep in a planter. Another Santa is arguing with a mailbox. It is 2 PM.'); E.moment('santacon'); } }, 2500); } }
    if (f === 'stpat' && k === 'midtown') { W.crowdMul = 1.7; W.pedSpec = (s) => (Math.random() < 0.7 ? Object.assign(s, { top: '#3fa652', hat: '#3fa652', hatType: 'cap' }) : s); }
    if (f === 'plunge' && k === 'coney' && h >= 11 && h < 16) {
      W.crowdMul = 6;
      extra(M, 'plunge', { skin: '#f6d3b0', hair: '#f4f1e8', hairStyle: 'bald', top: '#d8473d', bottom: '#3d6fd8', beard: '#f4f1e8', shorts: true, indoor: true }, [], { name: 'Polar Bear Club', label: 'Plunge', interact: async () => {
        const c = await G.ask({ name: 'Polar Bear Club President' }, 'HAPPY NEW YEAR! Water\'s thirty-nine degrees! Air\'s thirty-one! Best day of the year! You going in or you just gonna stand there with a coat on like a tourist?', ['Run into the ocean', 'Stand there like a tourist'], { cancel: 1 });
        if (c !== 0) return;
        await UI.fade(true, 300); G.Audio.sfx('splash');
        await G.narr('You strip down to your shorts with five hundred strangers. Somebody blows a horn. Everyone runs. You run. The water hits your shins and your brain turns off.');
        await G.narr('You dunk your whole head. You come up screaming. A man next to you — eighty years old, built like a mailbox — slaps you on the back and yells "NOW it\'s a new year!"');
        G.energy(-25); S.cred += 6; G.passTime(30); E.moment('plunge');
        await UI.fade(false, 300);
      } });
    }
  }
  // time-window festival effects
  let hengeDone = false;
  function festTick(dt) {
    const S = G.S, f = E.fest(), M = game.map, k = M.key;
    R.fx.henge = 0;
    if (f === 'henge' && k === 'midtown') {
      const t = S.t, a = 1110, b = 1175;
      if (t > a - 20 && t < b + 15) {
        R.fx.henge = G.clamp(Math.min((t - (a - 20)) / 30, (b + 15 - t) / 20), 0, 1);
        W.noCars = true;
        if (t > a && S.flags.henge !== S.day && !game.busy && !UI.modal) { S.flags.henge = S.day; G.run(async () => { await G.narr('The sun drops into the slot at the end of the street — exactly centered, enormous, orange — and the whole canyon lights up like a fuse.'); await G.narr('Traffic stops. People walk right out into the avenue with their phones up. A cabbie gets out and takes a picture too. For two minutes, nobody in Midtown is in a hurry.'); E.moment('henge'); }); }
      } else if (S.flags.henge === S.day) W.noCars = false;
    }
    if (f === 'july4') {
      const on = S.t >= 21 * 60 && S.t < 22 * 60 && M.outdoor;
      W.fireworks = on ? (k === 'coney' ? 1.4 : k === 'bushwick' ? 0.9 : 0.5) : 0;
      if (on && k === 'coney' && S.flags.fw !== S.day && !game.busy && !UI.modal) { S.flags.fw = S.day; G.run(() => E.fireworks('beach')); }
    }
    if (f === 'nye' && S.t >= 1436 && S.flags.nye !== S.day && !game.busy && !UI.modal) {
      S.flags.nye = S.day;
      G.run(async () => {
        if (k === 'luckys') {
          await G.say('nico', 'OKAY EVERYBODY SHUT UP — ten! Nine! Eight!');
          await G.narr('Seven. Six. Five. Somebody hands you a plastic cup of something fizzy. Four. Three. Two—');
          G.Audio.sfx('cheer'); G.Audio.sfx('boom'); R.fx.flash = 0.6; game.ents.forEach((e) => e.emote && e !== game.player && e.emote(G.pick(['heart', 'note', 'star']), 3));
          await G.narr('HAPPY NEW YEAR. The whole bar is hugging. People you\'ve known for months and people you met at 11:40.');
          if (S.partner && game.ents.some((e) => e.npc === S.partner)) await G.narr(G.People.defs[S.partner].name + ' finds you in the crowd, and kisses you, and the jukebox is playing that song, and you think: okay. Okay. This is a life.');
          game.ents.forEach((e) => { if (e.npc) G.People.heart(e.npc, 0.5, true); });
          E.moment('nye');
        } else { await G.narr('Midnight. From somewhere — everywhere — a roar goes up. Pots banging out of windows. A ship horn on the river. Happy New Year, New York.'); await E.fireShow(7); if (M.outdoor) { W.fireworks = 1; setTimeout(() => (W.fireworks = 0), 20000); } E.moment('nye'); }
      });
    }
  }

  // ---------- heart events ----------
  const HE = {
    june: [[3, async () => { await G.say('june', 'Hey — hold out your hands. No, both. ...It\'s a mug. I made it. It\'s a little lopsided. The handle\'s for a left-handed giant.'); await G.say('june', 'I make one for everybody who survives their first month. Most people don\'t know they\'re being counted.'); G.S.furniture.mug = true; }], [6, async () => { const c = await G.ask('june', 'Can I tell you something? I almost moved back to Ohio in March. Had the U-Haul quote and everything. I don\'t really know why I didn\'t.', ['"I\'m really glad you didn\'t."', '"Ohio\'s loss."', '"What changed?"']); await G.say('june', c === 2 ? 'I don\'t know. Spring, I guess. The garden. New faces at the counter. ...One face.' : 'Yeah. ...Yeah. Me too. Okay! I have to go restock the oat milk before I say something else.'); }]],
    priya: [[3, async () => { await G.say('priya', 'Okay, I\'m sharing something with you and you can\'t laugh. It\'s my restaurant spreadsheet. 214 entries. Color-coded by borough. There\'s a column for "would cry here."'); await G.say('priya', 'I\'ve never shared edit access with anyone. Don\'t touch the formulas.'); }], [6, async () => { const c = await G.ask('priya', 'My mom asked if I\'d "met someone" and I said no, and then I thought about it for the whole train ride home. Which is forty minutes. To Queens.', ['"And what did you conclude?"', '"Forty minutes is a lot of thinking."']); await G.say('priya', c === 0 ? 'That the data is — inconclusive. But trending. Strongly trending.' : 'It\'s a LOT of thinking. I made a pros and cons list. The cons column is just "what if it\'s great and then it isn\'t." That\'s the whole column.'); }]],
    zoe: [[3, async () => { await G.say('zoe', 'Here. No — take it, it\'s a receipt. Turn it over.'); await G.narr('On the back, in tiny handwriting: "New in town: walks like the sidewalk might be taken away / buys the sad books / comes back." '); await G.say('zoe', 'It\'s a draft. Don\'t make it weird.'); }], [6, async () => { const c = await G.ask('zoe', 'What\'s the last thing that made you cry? Not sad-cry. The other kind.', ['"The whale at the museum."', '"A stranger handing me a napkin on the train."', '"...This conversation, potentially."']); await G.say('zoe', c === 2 ? 'Smooth. Terrible. I\'m keeping it.' : 'Yeah. See, that\'s the right answer. You\'d be amazed how many people say "I don\'t really cry."'); }]],
    dev: [[3, async () => { await G.say('dev', 'Okay sit, sit. Headphones. This is the new Sublet demo. Nobody\'s heard it. Not even the band. Especially not the band.'); await G.narr('It\'s rough. The vocals are recorded in what is clearly the bathroom. But the drums — the drums sound like someone running downstairs toward something good.'); await G.say('dev', '...You\'re nodding. Is that a good nod? That\'s a good nod. OKAY.'); }], [6, async () => { const c = await G.ask('dev', 'Real question. If the band got a tour — like a real one, van, six weeks, the whole thing — would that be, like... would you...', ['"I\'d miss you. A lot."', '"You should go. Obviously."', '"Who would bang the pipe when the hot water goes out?"']); await G.say('dev', c === 0 ? 'Yeah? ...Yeah. Okay. That\'s — I was hoping you\'d — cool. Cool cool cool.' : c === 1 ? 'Right. Yeah. Obviously. ...I kind of wanted you to say you\'d miss me though.' : 'Ha! That\'s my whole legacy. The pipe guy. ...I\'d come back for the pipe.'); }]],
    marcus: [[3, async () => { await G.say('marcus', 'Check your texts. I sent you a link. It\'s a playlist. It\'s called "{name}\'s Commute." Forty-one songs.'); await G.say('marcus', 'Track order matters. First song is for the L platform. Track nine should hit right when you come up the stairs at 34th. If it doesn\'t, walk slower.'); }], [6, async () => { const c = await G.ask('marcus', 'You ever think about how many people you pass in a day here? Thousands. And you never see \'em again. And then one of \'em sits at the desk next to yours.', ['"Lucky seating chart."', '"Is this about the new intern?"']); await G.say('marcus', c === 0 ? 'Luckiest one I ever got.' : 'It is NOT about the — you know what it\'s about. Don\'t play.'); }]],
    nico: [[3, async () => { await G.say('nico', 'This one\'s on the house. Don\'t tell the owner. I am the owner\'s least favorite employee and also his nephew.'); await G.say('nico', 'I\'m working on five new minutes. Can I try a joke on you? ...No, you know what, your face is too honest. You\'d ruin it.'); G.S.flags.drinks = (G.S.flags.drinks || 0) + 1; }], [6, async () => { const c = await G.ask('nico', 'I had a set last night where I just... told the truth. No bits. Talked about my dad, the drawer I live in, all of it. And they LAUGHED. Harder than ever. What is that?', ['"That\'s the good stuff."', '"Maybe you\'re funnier when you mean it."']); await G.say('nico', 'Yeah. Annoying. I\'ve been hiding behind jokes for ten years and it turns out the real thing was the act. ...I only figured that out because of somebody. Anyway. What are you drinking.'); }]],
    walt: [[5, async () => { await G.say('walt', 'Here. Take this. It\'s my old opening book. 1962. Got it off a Russian in Washington Square who beat me nine games straight.'); await G.say('walt', 'Dolores always said I should pass it to somebody. I said nobody sits still long enough. Well.'); G.S.flags.chess = (G.S.flags.chess || 0) + 4; G.S.cred += 2; }]],
    rosa: [[4, async () => { await G.say('rosa', 'Open your hand. These are my tomatoes. Not from the store — from MY plants, from my mother\'s plants, from Ponce. Forty years of seeds.'); await G.say('rosa', 'You plant them, you save the seeds, you give them to somebody. That\'s how a thing lives forever.'); G.give('seeds_tomato', 3); }]],
    mika: [[5, async () => { await G.say('mika', 'Don\'t look yet. Okay. Look.'); await G.narr('It\'s a painting. Small. A figure on a subway platform, seen from behind, with a tote bag and a little too much hope in the shoulders. It\'s you. It\'s unmistakably you.'); await G.say('mika', 'It\'s called "Transplant." It\'s for your wall. If you sell it when I\'m famous, I\'ll haunt you.'); G.S.furniture.poster = true; }]],
    hassan: [[3, async () => { await G.say('hassan', 'My friend. Today, coffee is free. Why? Because you say good morning. You know how many people say good morning? I count. It\'s not many.'); G.energy(10); }]],
    eleanor: [[5, async () => { await G.say('eleanor', 'I have two tickets to the ballet tonight and one working hip. You\'ll take them. Don\'t argue. Wear something that isn\'t a tote bag.'); await UI.fade(true, 400); await G.narr('You go. Fourth Ring, the cheap seats, so high you can see the dancers\' formations like a kaleidoscope. At the end, the whole house stands. You think about Eleanor up there on that stage, sixty years ago.'); G.passTime(170); G.energy(12); G.S.cred += 3; await UI.fade(false, 400); }]],
    tomas: [[3, async () => { await G.say('tomas', 'Take this home. Beans. The good ones — I don\'t sell these, I roast them for me. Don\'t put oat milk in it or I\'ll know.'); G.give('coldbrew', 2); }]],
  };
  E.heartEvent = async function (id, ent) {
    const S = G.S, list = HE[id]; if (!list) return false;
    for (let i = 0; i < list.length; i++) {
      const key = 'he_' + id + i;
      if ((S.hearts[id] || 0) >= list[i][0] && !S.flags[key]) { S.flags[key] = 1; if (ent) ent.emote('!', 1.2); await list[i][1](ent); G.People.heart(id, 0.6); return true; }
    }
    return false;
  };

  // ---------- small hooks from world/subway ----------
  E.pedTalk = async function (ped) {
    const S = G.S;
    if (ped.flavor === 'tourist' && Math.random() < 0.5 && !S.flags.dirToday) {
      S.flags.dirToday = 1;
      const q = G.pick([['the Empire State Building', 'Midtown — 34th Street. Walk toward the tall one. The REALLY tall one.'], ['the big dinosaur', 'Natural History. C train to 81st. The station has little animal mosaics.'], ['Coney Island', 'Q or F all the way to the end. Budget an hour and bring sunscreen.']]);
      const c = await G.ask({ name: 'Tourist', spec: ped.spec }, 'Sorry — one more thing — do you know how to get to ' + q[0] + '?', ['Give directions', '"Sorry, I\'m not from here."'], { cancel: 1 });
      if (c === 0) { if (G.Subway.skill() > 0.2) { await G.narr('"' + q[1] + '" It comes out of your mouth before you think. They thank you like you\'re a local. You stand there, slightly stunned. Are you a local?'); E.moment('tourist'); } else await G.narr('You point confidently in a direction. It is the wrong direction. You will think about them every day for the rest of your life.'); }
      else await G.narr('"Oh! Us neither!" They seem relieved. You are not relieved. You live here now. Allegedly.');
    }
  };
  E.honked = function () { const S = G.S; if (!S.moments.honk) { G.run(async () => { await G.say({ name: 'Driver' }, 'HEY! I\'M DRIVIN\' HERE!'); const c = await G.choose(['"I\'M WALKIN\' HERE!"', 'Scurry out of the way']); if (c === 0) { await G.narr('It comes out of you like you were born to say it. The driver actually laughs. "There you go!"'); S.cred += 2; } E.moment('honk'); }); } };
  E.pigeon = function () { const S = G.S; S.flags.pigeons = (S.flags.pigeons || 0) + 1; if (S.flags.pigeons === 50) E.moment('pigeons'); };
  E.sawRat = function () { const S = G.S; if (!S.flags.rat) { S.flags.rat = 1; UI.toast('A rat crosses the sidewalk like it has a meeting. Nobody else even glances.'); } };
  const HOOD = { midtown: 'Midtown. Everyone here is late for something.', union: 'Union Square. Chess hustlers, skaters, a farmers market, and four different protests.', bushwick: 'Bushwick. Murals, warehouses, and a coffee shop every forty feet.', uptown: 'Uptown. The park, the museums, and dogs with better healthcare than you.', coney: 'Coney Island. The end of the line. The edge of the continent.' };
  E.arrived = function (id, ride) {
    const S = G.S;
    if (S.quest === 'q_train' || S.quest === 'arrive') { if (id === 'union') { G.setQuest('l_train'); UI.toast('Union Sq! The <b>L</b> is on its own platform: take the stairs up, then follow the signs down to the L. You want <b>Brooklyn</b>-bound.', 'pin'); } else if (id === 'eighth' || id === 'sixth') { G.setQuest('l_train'); UI.toast('14 St. Not the way Dev said, but the <b>L</b> stops here too: stairs up, then down to the L platform. <b>Brooklyn</b>-bound.', 'pin'); } else if (id === 'bushwick') G.setQuest('find_apt'); }
    else if (S.quest === 'l_train' && id === 'bushwick') { G.setQuest('find_apt'); UI.toast('Jefferson St. Go up the stairs — the apartment is the brick building with the green door.', 'pin'); }
    if (E.fest() === 'nopants') E.moment('nopants');
  };

  // ---------- quest markers ----------
  let marker = null;
  function questMarker(M) {
    if (marker) { marker.remove(); marker = null; }
    const S = G.S, q = S.quest;
    let sp = null;
    if ((q === 'arrive') && M.key === 'midtown') sp = M.spots.subway_herald;
    if (q === 'arrive' && M.key === 'penn') sp = M.spots.entry;
    if (q === 'find_apt' && M.key === 'bushwick') sp = M.spots.door_apt_bushwick;
    if (q === 'job' && M.key === 'bushwick') sp = M.spots.door_grind;
    if (q === 'interview' && M.key === 'midtown') sp = M.spots.door_office;
    if (!sp) return;
    marker = new R.Sprite(Art.marker('#f0c43c'), 12, 14, { zb: 0.3 }); marker.x = sp.x * 16 + 8; marker.y = sp.y * 16 + 4;
  }

  // ---------- enter / hour / tick ----------
  game.hooks.enter.push((M, prev) => {
    const S = G.S;
    E.musicOverride = null;
    populateExtras(M);
    E.music();
    questMarker(M);
    hengeDone = false;
    if (M.outdoor && HOOD[M.key] && !S.seen['hood_' + M.key]) { S.seen['hood_' + M.key] = 1; S.cred += 1; UI.banner(M.name, HOOD[M.key]); }
    // first arrival at the apartment
    if (M.key === 'apt_bushwick' && !S.home) setTimeout(() => G.runSoon(meetRoommates), 600);
    if (later.length) { const ids = later.splice(0); setTimeout(() => ids.forEach((id) => E.moment(id)), 1500); }
  });
  let umb = null;
  game.hooks.tick.push((dt) => {
    const S = G.S, M = game.map, p = game.player;
    if (marker) marker.lift = 20 + Math.sin(performance.now() / 220) * 3;
    festTick(dt);
    // player's umbrella
    const want = M.outdoor && ['rain', 'storm'].includes(G.Weather.current()) && S.inv.umbrella;
    if (want && !umb) umb = new R.Sprite(W.umbrellaSprite('#d8473d'), 18, 9, { oy: -23, zb: 0.04 });
    if (!want && umb) { umb.remove(); umb = null; }
    if (umb) { if (!R.sprites.has(umb)) { umb = null; } else { umb.x = p.x; umb.y = p.y; } }
  });
  game.hooks.hour.push((h, jump) => {
    const S = G.S, M = game.map; if (!M) return;
    const w = G.Weather.current();
    if (!jump) E.music();
    if (M.outdoor && !jump) {
      if (w === 'snow') E.moment('snow');
      if (w === 'blizzard') E.moment('blizzard');
      if (w === 'storm') { E.moment('storm'); if (S.inv.umbrella && Math.random() < 0.45) { delete S.inv.umbrella; UI.toast('A gust turns your umbrella inside out and takes it. You add it to a trash can that is already full of dead umbrellas.', 'umbrella', 'bad'); E.moment('umbrella'); } }
      if (w === 'heat' && h >= 14) E.moment('heatwave');
      if ((w === 'rain' || w === 'storm') && !S.inv.umbrella && S.flags.wet !== S.day) { S.flags.wet = S.day; UI.toast('You\'re getting soaked. There\'s always an umbrella guy by the subway when it rains.', 'umbrella'); }
      if (T.season(S.day) === 'winter' && !S.inv.coat && S.flags.cold !== S.day) { S.flags.cold = S.day; UI.toast('It is COLD. Your hoodie is not a coat. The thrift store in Bushwick has real ones.', 'coat', 'bad'); }
    }
  });

  // ---------- intro ----------
  E.intro = async function () {
    const S = G.S;
    await G.narr('Penn Station. Monday, May 1st, 2:20 in the afternoon.');
    await G.narr('Two bags. $1,400. A diploma still in its cardboard tube. And an address in Brooklyn from a guy named Dev you have never met.');
    G.sms('dev', 'yo! dev from the listing. from penn walk a block east to herald sq, take the Q downtown to union sq, switch to the brooklyn L, get off at jefferson st. 1280 jefferson, green door. buzzer\'s broken just yell');
    await G.wait(900);
    G.sms('mom', D.MOM[0]);
    S.flags.momIdx = 1;
    E.moment('arrive');
    G.setQuest('arrive');
    questMarker(game.map);
    await G.wait(600);
    UI.toast(G.I.touch ? '<b>Tap</b> a spot to walk there — tap a person, door or thing to use it. Or drag to steer. <b>PHONE</b> = map, texts, to-do.' : 'Arrows/WASD to walk. <b>Z</b> or Space = talk / use. <b>M</b> = phone. Hold <b>X</b> to hustle.');
  };
  async function meetRoommates() {
    const S = G.S, p = game.player;
    const dev = game.ents.find((e) => e.npc === 'dev'), mika = game.ents.find((e) => e.npc === 'mika');
    if (dev) { dev.sitting = false; dev.emote('!', 1); await dev.goto(p.x + 14, p.y - 18, 60); dev.faceTo(p.x, p.y); }
    p.face('up');
    const d = G.People.defs.dev;
    S.met.dev = S.day + 1; S.hearts.dev = 0.5;
    for (const l of d.intro) await G.say('dev', l);
    if (mika) { mika.emote('dots', 1); mika.faceTo(p.x, p.y); }
    S.met.mika = S.day + 1; S.hearts.mika = 0.3;
    for (const l of G.People.defs.mika.intro) await G.say('mika', l);
    await G.say('dev', 'Your room\'s through there, on the right. Rent\'s $850, due on the first — so you\'ve got till June. Bodega downstairs has the best bacon-egg-and-cheese in Brooklyn, tell Hassan I sent you.');
    await G.say('dev', 'Oh, and — welcome to New York. It\'s the worst. You\'re gonna love it.');
    S.home = 'apt_bushwick'; S.cred += 2;
    G.setQuest('sleep1'); questMarker(game.map);
    if (dev) dev.goto(dev.home.x, dev.home.y, 40);
    G.save();
  }
  E.morning = async function () {
    const S = G.S, y = yd(), f = D.FEST[y];
    // anniversary
    if (S.day > 0 && S.day % 84 === 0 && S.flags.anniv !== S.day) { S.flags.anniv = S.day; await anniversary(); }
    const seasonStart = { 7: ['SUMMER', 'The city turns into a warm, wet sock. Hydrants open. Everyone who can leave, leaves. You stay.'], 28: ['FALL', 'The air snaps cold overnight. Everyone looks better in a jacket. The best six weeks of the year begin.'], 49: ['WINTER', 'The radiators start clanking. The sun sets at 4:30. The city gets smaller, and warmer inside.'], 70: ['SPRING', 'One warm day and everyone loses their minds. The whole city is outside, blinking, pale, in love.'] }[y];
    if (seasonStart) { UI.banner(seasonStart[0], T.monthName(S.day)); await G.narr(seasonStart[1]); }
    if (S.flags.rentDue) await G.Life.rentCheck();
    if (S.weather.type === 'blizzard') { await G.narr('You wake up to silence. Total, impossible silence. Outside the window everything is white — cars are just soft shapes. Your phone says: SNOW EMERGENCY. Subways suspended. Offices closed.'); G.sms('brenda', 'Office is CLOSED today due to the blizzard. Please be safe! (Check email periodically.) (Just kidding.) (Unless?)', true); }
    if (S.weather.type === 'heat' && S.flags.heatMsg !== S.day) { S.flags.heatMsg = S.day; UI.toast('HEAT ADVISORY. It is already 88° and it\'s 7 AM. Everything outside costs more energy today.', null, 'bad'); }
    if (f) { UI.toast('<b>Today: ' + f.name + '</b><br><small>' + f.text + '</small>', 'star'); }
    if (S.flags.momText) { S.flags.momText = 0; const i = S.flags.momIdx || 1; if (i < D.MOM.length) { G.sms('mom', D.MOM[i]); S.flags.momIdx = i + 1; } }
    S.flags.dirToday = 0;
    if (S.day === 1) { await G.narr('Your first morning. Somewhere below, a garbage truck is having an argument with a dumpster. Sunlight comes through the window at an angle that suggests it paid extra.'); UI.toast('You need income before the 1st. Check your PHONE → Today for leads.', 'phone'); }
    if (S.day === 2 && S.weather.type === 'rain') G.sms('dev', 'supposed to pour this afternoon. if you don\'t own an umbrella a guy will sell you one outside the subway. it will be bad. buy it anyway');
    if (y === 66) { if (S.partner) G.sms(S.partner, 'Happy Valentine\'s Day. I don\'t do prix fixe. I do dumplings and a long walk. Find me later?'); else G.sms('mom', 'Happy Valentine\'s Day sweetie!! Your father got me a card with a cat on it. Any news?? I\'m not prying. (I\'m prying.)'); }
    questMarker(game.map);
  };
  async function anniversary() {
    const S = G.S;
    await UI.fade(true, 800);
    G.Audio.music('title');
    await G.narr('May 1st. A year ago today you got off a train at Penn Station with two bags and an address.');
    const friends = Object.keys(S.hearts).filter((k) => S.hearts[k] >= 4).length, moments = Object.keys(S.moments).length;
    await G.narr('Since then: ' + S.sub.rides + ' subway rides. ' + S.stats.becs + ' bacon-egg-and-cheeses. ' + S.stats.slices + ' slices. ' + S.sub.lost + ' times completely lost. ' + moments + ' moments you\'ll tell people about.');
    await G.narr((S.jobs.office.hired ? 'You\'re a ' + D.OFFICE_LEVELS[S.jobs.office.level].title + ' at Loopr, whatever that means. ' : S.jobs.barista.hired ? 'You pull shots at Grind and know forty regulars by their order. ' : 'You\'ve been getting by — gigs, luck, stubbornness. ') + 'You live in ' + (D.APTS[S.home] || D.APTS.apt_bushwick).hood + '. ' + (friends >= 5 ? 'You have people here — real ones.' : friends >= 2 ? 'You have a couple of real friends, which in this city is a fortune.' : 'You\'re still finding your people. They\'re out there. Eight million tries.'));
    if (S.partner) await G.narr('And there\'s ' + G.People.defs[S.partner].name + '. Who would have guessed.');
    G.sms('mom', 'One year!! Your father and I are so proud. He says you can come home any time. I told him: I think they are home.', true);
    await G.say('mom', 'One year! Your father and I are so proud. He says to tell you that you can come home any time. ...I told him, I think you ARE home.');
    const score = S.cred + friends * 5 + moments * 1.5 + (S.partner ? 10 : 0) + (S.home === 'apt_uws' ? 15 : S.home === 'apt_ev' ? 8 : 0);
    const title = score > 190 ? 'A REAL NEW YORKER' : score > 130 ? 'BASICALLY A LOCAL' : score > 80 ? 'GETTING THERE' : 'TOURIST WITH A LEASE';
    await G.narr('They say it takes ten years to become a New Yorker. After one, the city\'s verdict on you is: ' + title + '.');
    await G.narr('(Nine more to go. The trains are still running — mostly. Keep playing as long as you like.)');
    E.moment('year');
    await UI.fade(false, 800);
    E.music();
  }
})();
