// The subway: stations, service changes, arrivals, fare, riding, in-car events, cabs.
(function () {
  'use strict';
  const Sub = (G.Subway = {});
  const game = G.game, R = G.R, UI = G.UI, T = G.Time, Art = G.Art, I = G.I;
  const LINES = G.Maps.LINES;
  const FARE = 2.9;

  // Each station is drawn from `blocks` (top to bottom): 'P' platform, 'W' wall, 'Q-'/'Q+' a track
  // for that line and direction (- uptown / toward the first stop, + downtown). See interiors.js.
  const AC2 = ['C-', 'P', 'A-', 'A+', 'P', 'C+']; // two islands: locals outside, expresses inside
  const ST = (Sub.STATIONS = {
    midtown: { name: '34 St–Penn Station', short: '34 ST-PENN', tag: 'PENN', accent: '#3d6fd8', map: 'midtown', hood: 'Midtown', blocks: [['P', 'C-', 'A-', 'P', 'A+', 'C+', 'P']], signs: { 0: 'UPTOWN LOCAL', 1: 'EXPRESS', 2: 'DOWNTOWN LOCAL' } },
    herald: { name: '34 St–Herald Sq', short: 'HERALD SQ', accent: '#ee7a1e', map: 'midtown', hood: 'Midtown', blocks: [['P', 'Q-', 'Q+', 'P'], ['F-', 'P', 'W', 'P', 'F+']] },
    union: { name: '14 St–Union Sq', short: 'UNION SQ', accent: '#3fa652', map: 'union', hood: 'Union Sq / East Village', blocks: [['P', 'Q-', 'Q+', 'P'], ['L-', 'P', 'L+']] },
    sixth: { name: '14 St (6 Av)', short: '14 ST-6 AV', tag: '6 AV', accent: '#ee7a1e', map: 'union', hood: 'Union Sq / East Village', blocks: [['P', 'F-', 'F+', 'P'], ['L-', 'P', 'L+']] },
    eighth: { name: '14 St–8 Av', short: '14 ST-8 AV', tag: '8 AV', accent: '#3d6fd8', blocks: [AC2, ['L+', 'P', 'L+']], lab: { L: ['BROOKLYN', 'BROOKLYN'] }, noExit: true, exitText: 'The stairs to 8th Avenue are closed for "station enhancements." A sign promises they will reopen in the fall. It does not say which fall.' },
    bushwick: { name: 'Jefferson St', short: 'JEFFERSON', accent: '#8a8f9c', map: 'bushwick', hood: 'Bushwick', blocks: [['P', 'L-', 'L+', 'P']], lab: { L: ['MANHATTAN', 'CANARSIE'] } },
    uptownw: { name: '81 St–Museum of Natural History', short: '81 ST', accent: '#3d6fd8', map: 'uptown', hood: 'Upper West Side', blocks: [['P', 'C-'], ['P', 'C+']], lab: { C: ['UPTOWN', 'DOWNTOWN'] } },
    uptowne: { name: '86 St', short: '86 ST', accent: '#f0c43c', map: 'uptown', hood: 'Upper East Side / The Met', blocks: [['Q-', 'P', 'Q+']] },
    coney: { name: 'Coney Island–Stillwell Av', short: 'CONEY ISLAND', tag: 'CONEY IS', accent: '#ee8a2e', map: 'coney', hood: 'Coney Island', elevated: true, blocks: [['Q-', 'P', 'Q-'], ['F-', 'P', 'F-']], lab: { Q: ['MANHATTAN', ''], F: ['MANHATTAN', ''] } },
    rockaway: { name: 'Far Rockaway–Mott Av', short: 'FAR ROCKAWAY', accent: '#3d6fd8', blocks: [['A-', 'P', 'A-']], lab: { A: ['MANHATTAN', ''] }, limbo: true, exitText: 'The exit gate is chained. Through the bars you can smell the ocean. You are so, so far from home.' },
    jamaica: { name: 'Jamaica–179 St', short: 'JAMAICA 179', accent: '#ee8a2e', blocks: [['F+', 'P', 'F+']], lab: { F: ['', 'MANHATTAN & BKLYN'] }, limbo: true, exitText: 'Gated for the night. A sign points to buses with numbers you have never seen: Q17, Q43, N6. This is deep Queens.' },
    inwood: { name: 'Inwood–207 St', short: 'INWOOD 207', accent: '#3d6fd8', blocks: [['A+', 'P', 'A+']], lab: { A: ['', 'DOWNTOWN'] }, limbo: true, exitText: 'The top of Manhattan. Past the gate there are hills, actual hills. The exit is closed.' },
    wash168: { name: '168 St', short: '168 ST', accent: '#3d6fd8', blocks: [AC2], lab: { A: ['UPTOWN', 'DOWNTOWN'], C: ['UPTOWN', 'DOWNTOWN'] }, limbo: true, exitText: 'Washington Heights. The way out is an elevator, and the elevator is out. A sign apologizes in two languages.' },
    harlem: { name: '125 St', short: '125 ST', accent: '#3d6fd8', blocks: [AC2], lab: { A: ['UPTOWN', 'DOWNTOWN'], C: ['UPTOWN', 'DOWNTOWN'] }, limbo: true, exitText: 'This exit is closed for elevator repair. It has been closed for elevator repair since 2019.' },
    q96: { name: '96 St', short: '96 ST', accent: '#f0c43c', blocks: [['Q+', 'P', 'Q+']], lab: { Q: ['', 'DOWNTOWN & BKLYN'] }, limbo: true, exitText: 'Last stop on the Q. The exit is roped off — a man is power-washing the mosaic at midnight, for reasons.' },
    canarsie: { name: 'Canarsie–Rockaway Pkwy', short: 'CANARSIE', accent: '#8a8f9c', blocks: [['L-', 'P', 'L-']], lab: { L: ['MANHATTAN', ''] }, limbo: true, exitText: 'End of the L. The gate is locked. Beyond it: a bus loop, a bagel shop, and a sky much bigger than you expected.' },
    euclid: { name: 'Euclid Av', short: 'EUCLID AV', accent: '#3d6fd8', blocks: [['C-', 'P', 'C-']], lab: { C: ['MANHATTAN', ''] }, limbo: true, exitText: 'Last stop on the C, out in East New York. The gate is down. A conductor on her break looks at you with real sympathy.' },
    astoria: { name: 'Astoria–Ditmars Blvd', short: 'ASTORIA', accent: '#f0c43c', elevated: true, blocks: [['Q+', 'P', 'Q+']], lab: { Q: ['', 'MANHATTAN'] }, limbo: true, exitText: 'The stairs down are chained. Below, Astoria smells like grilled octopus and you cannot reach any of it.' },
  });
  Sub.stationName = (id) => (ST[id] ? ST[id].name : id);
  // The lines, trimmed to the stops that matter here. A is express (it skips 81 St); the F runs down 6 Av
  // and never touches Union Sq; the L runs crosstown under 14 St.
  const BASE = { A: ['inwood', 'wash168', 'harlem', 'midtown', 'eighth', 'rockaway'], C: ['wash168', 'harlem', 'uptownw', 'midtown', 'eighth', 'euclid'], F: ['jamaica', 'herald', 'sixth', 'coney'], Q: ['q96', 'uptowne', 'herald', 'union', 'coney'], L: ['eighth', 'sixth', 'union', 'bushwick', 'canarsie'] };
  Sub.BASE = BASE;
  const SEG = { 'herald|union': 5, 'herald|sixth': 4, 'eighth|sixth': 2, 'sixth|union': 2, 'union|bushwick': 14, 'bushwick|canarsie': 12, 'uptownw|midtown': 8, 'harlem|uptownw': 6, 'wash168|harlem': 6, 'inwood|wash168': 6, 'harlem|midtown': 9, 'midtown|eighth': 3, 'eighth|rockaway': 50, 'eighth|euclid': 30, 'uptowne|herald': 10, 'q96|uptowne': 3, 'jamaica|herald': 30, 'astoria|herald': 18, 'sixth|coney': 40, 'union|coney': 36, 'sixth|rockaway': 52, 'eighth|coney': 40 };
  const segMins = (a, b) => SEG[a + '|' + b] || SEG[b + '|' + a] || 12;

  // ---------- service changes ----------
  Sub.service = function () {
    const S = G.S, h = S.t / 60, dow = T.dow(S.day), cur = G.Weather.current(), ch = {};
    if (h >= 23) { ch.noC = 1; ch.Aloc = 1; }
    const r = G.hash(S.day, 11, 5);
    if (dow >= 5) { const k = S.day === 5 ? null : S.day === 6 ? 'Cexp' : G.pick(['Lbus', 'QviaN', 'Cexp', null, 'FasA'], r); if (k) ch[k] = 1; }
    else if (h >= 22) { const k = S.day < 3 ? null : S.day <= 4 ? 'FasA' : G.pick(['FasA', 'FasA', 'Cexp', null, 'QviaN'], r); if (k) ch[k] = 1; }
    if (cur === 'blizzard') ch.shutdown = 1;
    if (S.snow >= 2 || cur === 'snow') ch.coneyOut = 1;
    if (cur === 'storm') { ch.Lbus = 1; ch.flood = 1; }
    if (G.Events && G.Events.serviceHook) G.Events.serviceHook(ch);
    return ch;
  };
  Sub.notices = function (ch) {
    ch = ch || Sub.service(); const b = UI.bullet, out = [];
    if (ch.shutdown) out.push('<b>ALL LINES SUSPENDED</b> until the storm passes. We apologize for the inconvenience. (We do not.)');
    if (ch.FasA) out.push(b('F') + ' Downtown F trains run <b>via the ' + b('A') + ' line</b> after 14 St, to <b>Far Rockaway</b>. No F service to Coney Island — take the ' + b('Q') + '. Uptown F trains from Coney Island run via the ' + b('A') + ' to 168 St.');
    if (ch.QviaN) out.push(b('Q') + ' Uptown Q trains run <b>via the N line to Astoria</b>. For 86 St & the Met, take the ' + b('C') + ' from Penn Station to 81 St and walk across the park.');
    if (ch.Cexp) out.push(b('C') + ' Uptown C trains run <b>express</b> from 34 St to 125 St, skipping <b>81 St</b>. For 81 St, ride to 125 St and take a downtown ' + b('C') + ' back.');
    if (ch.Lbus) out.push(b('L') + ' <b>No trains</b> between 8 Av and Jefferson St' + (ch.flood ? ' due to flooding' : ' — weekend track work') + '. Free <b>shuttle buses</b> run between Union Sq and Jefferson St. Allow 40 extra minutes.');
    if (ch.noC) out.push(b('C') + ' No C trains late nights. Take the ' + b('A') + ', making all local stops.');
    if (ch.coneyOut) out.push(b('Q') + b('F') + ' No service to <b>Coney Island</b>: snow on the tracks.');
    if (!out.length) out.push('Good service on all lines. (Enjoy it. Take a photo.)');
    return out;
  };
  function lineRoute(line, dir, ch) {
    if (ch.shutdown) return null;
    let r = BASE[line].slice();
    if (line === 'C' && ch.noC) return null;
    if (line === 'A' && ch.Aloc) r = ['inwood', 'wash168', 'harlem', 'uptownw', 'midtown', 'eighth', 'rockaway'];
    if (line === 'L' && ch.Lbus) return null;
    if (line === 'F' && ch.FasA) r = dir > 0 ? ['jamaica', 'herald', 'sixth', 'rockaway'] : ['wash168', 'harlem', 'midtown', 'eighth', 'coney'];
    if (line === 'Q' && ch.QviaN && dir < 0) r = ['astoria', 'herald', 'union', 'coney'];
    if (line === 'C' && ch.Cexp && dir < 0) r = r.filter((s) => s !== 'uptownw');
    if (ch.coneyOut) r = r.filter((s) => s !== 'coney');
    return r;
  }
  function routeFrom(line, station, dir, ch) {
    const r = lineRoute(line, dir, ch); if (!r) return null;
    const i = r.indexOf(station); if (i < 0) return null;
    const stops = dir > 0 ? r.slice(i + 1) : r.slice(0, i).reverse();
    return stops.length ? stops : null;
  }
  function isReroute(line, dir, stops) { const b = BASE[line]; return stops.some((s) => !b.includes(s)); }
  function headway() {
    const S = G.S, h = S.t / 60;
    let hw = h >= 23 ? 20 : h >= 20 ? 11 : h < 7 ? 13 : 8;
    if (S.snow >= 1 || G.Weather.current() === 'snow') hw *= 1.5;
    if (G.Weather.current() === 'storm') hw *= 1.4;
    return hw;
  }
  Sub.skill = () => G.clamp(G.S.sub.skill, 0, 1);
  // A bad PA speaker, not a rendering bug: whole words drop out as static.
  const STATIC = ['kssh', 'mrrf', 'bzzt', 'hhhh', 'fzzt'];
  function garble(s, extra) {
    const p = G.clamp(0.42 - Sub.skill() * 0.7 + (extra || 0), 0, 0.6);
    if (p <= 0) return s;
    let run = false;
    const out = s.split(' ').map((w) => { if (w.length > 1 && Math.random() < p) { if (run) return null; run = true; return '*' + STATIC[(Math.random() * STATIC.length) | 0] + '*'; } run = false; return w; }).filter((w) => w !== null).join(' ');
    return out;
  }
  const known = (id) => !!G.S.sub.known[id];
  const destName = (id) => ({ rockaway: 'Far Rockaway', jamaica: 'Jamaica', inwood: 'Inwood', harlem: '125 St', q96: '96 St', canarsie: 'Canarsie', coney: 'Coney Island', midtown: '34 St–Penn', herald: 'Herald Sq', union: 'Union Sq', sixth: '14 St', eighth: '8 Av', uptownw: '81 St', uptowne: '86 St', bushwick: 'Jefferson St', wash168: '168 St', euclid: 'Euclid Av', astoria: 'Astoria' }[id] || id);

  // ---------- station scene ----------
  let st = null, ride = null;
  const DOCK_X = (8 * 16 + 38 * 16) / 2 + 4, TRAIN_LEN = 448;
  class Train extends G.Ent {
    constructor(arr, tk, quick) {
      super(0, 0);
      this.arr = arr; this.tk = tk; const side = tk.kind;
      const cv = Art.train(arr.line, LINES[arr.line], TRAIN_LEN);
      this.spr = new R.Sprite(cv, TRAIN_LEN, 44, { zb: side === 'top' ? -0.02 : 0.02 });
      this.yy = tk.y + 44; this.dirx = arr.dir < 0 ? -1 : 1; // uptown trains run right-to-left
      this.spr.flip = this.dirx < 0;
      this.state = quick ? 'dwell' : 'in'; this.t = 0; this.dwell = quick ? 2.2 : 11;
      this.x = quick ? DOCK_X : DOCK_X - this.dirx * 620; this.y = this.yy;
      if (!quick) G.Audio.sfx('train');
      this.sync();
    }
    get docked() { return this.state === 'dwell'; }
    update(dt) {
      this.t += dt;
      if (this.state === 'in') {
        const k = Math.min(1, this.t / 2.4), e = 1 - Math.pow(1 - k, 3);
        this.x = DOCK_X - this.dirx * 620 * (1 - e);
        if (k >= 1) { this.state = 'dwell'; this.t = 0; G.Audio.sfx('ding'); if (st) boardText(); }
      } else if (this.state === 'dwell') {
        if (this.t > this.dwell) { this.state = 'out'; this.t = 0; G.Audio.sfx('ding'); }
      } else {
        const k = this.t / 2.6; this.x = DOCK_X + this.dirx * 700 * k * k;
        if (this.t === dt) G.Audio.sfx('train');
        if (k >= 1) { if (st && st.train[this.tk.id] === this) st.train[this.tk.id] = null; this.remove(); return; }
      }
      this.sync();
      if (st && this.state !== 'out') R.lights.push({ x: this.x + this.dirx * (TRAIN_LEN / 2), y: this.y - 14, r: 40, col: [1, 0.95, 0.7], i: 0.5 });
    }
  }
  // which track a train uses here: its own line's, or the line it is running as (late-night A on the local, a rerouted F)
  function tracksFor(M, line, dir, via) {
    const T = M.tracks || []; let c = [];
    if (via) c = T.filter((t) => t.line === via && t.dir === dir);
    if (!c.length) c = T.filter((t) => t.line === line && t.dir === dir);
    if (!c.length) c = T.filter((t) => t.line === line);
    if (!c.length) c = T.filter((t) => t.dir === dir);
    return c.length ? c : T.slice(0, 1);
  }
  function viaLine(line, dir, ch) { return line === 'A' && ch.Aloc ? 'C' : line === 'F' && ch.FasA && dir < 0 ? 'A' : null; }
  function schedule(station, line, dir, after) {
    const ch = Sub.service(), stops = routeFrom(line, station, dir, ch);
    if (!stops) return null;
    const hw = headway();
    return { line, dir, stops, via: viaLine(line, dir, ch), t: after + hw * (0.75 + Math.random() * 0.5), dest: destName(stops[stops.length - 1]), re: isReroute(line, dir, stops) };
  }
  function buildArrivals() {
    const S = G.S; st.arr = [];
    const hw = headway();
    for (const dir of [-1, 1]) for (const line of 'ACFQL') {
      const a = schedule(st.id, line, dir, S.t);
      if (!a) continue;
      a.t = S.t + 1.6 + Math.random() * hw * 0.9;
      // first-ride kindness: make the right train come soon
      if (!S.sub.rides && line === 'Q' && dir > 0) a.t = S.t + 3.5;
      st.arr.push(a);
      const b = Object.assign({}, a, { t: a.t + hw * (0.8 + Math.random() * 0.5), stops: a.stops.slice() }); st.arr.push(b);
    }
    st.arr.sort((a, b) => a.t - b.t);
  }
  const trainOf = (a) => { if (!st) return null; for (const k in st.train) { const tr = st.train[k]; if (tr && tr.arr === a) return tr; } return null; };
  function boardText() {
    const el = UI.$('board'); if (!st) { el.classList.add('hidden'); return; }
    const S = G.S, ch = Sub.service(), M = game.map, p = game.player;
    const P = M.platAt ? M.platAt(Math.floor((p.y - 2) / 16)) : null;
    const row = (a) => { const tr = trainOf(a), m = Math.max(0, Math.round(a.t - S.t)); return '<div class="row">' + UI.bullet(a.line) + '<span style="flex:1">' + UI.esc(a.dest) + '</span><span>' + (tr ? (tr.docked ? 'BOARD' : 'ARR') : a.delay ? 'DELAY' : m + ' min') + '</span></div>'; };
    const onTrack = (a, t) => tracksFor(M, a.line, a.dir, a.via).some((x) => x.id === t.id);
    let h = '';
    if (P) {
      // on a platform: what stops at this platform's tracks
      const done = {};
      for (const id of P.tracks) {
        const t = M.tracks.find((x) => x.id === id), key = t.line + t.dir;
        if (done[key]) continue; done[key] = 1; // a terminal's two tracks share one list
        const list = st.arr.filter((a) => onTrack(a, t)).slice(0, 2);
        h += '<div class="hd">' + (t.dir < 0 ? '▲ ' : '▼ ') + (t.lab || 'TRAINS') + '</div>';
        if (!list.length) h += '<div class="row"><span>' + (ch.shutdown ? 'NO SERVICE' : 'NO TRAINS') + '</span></div>';
        list.forEach((a) => (h += row(a)));
      }
    } else { el.classList.add('hidden'); return; } // on the mezzanine the hanging signs do the talking; countdown clocks are on the platforms
    if (h !== st.boardHTML) { el.innerHTML = h; st.boardHTML = h; }
    el.classList.remove('hidden');
  }
  const WAIT_LINES = ['*staring down the tunnel, as if that helps*', 'If you see the train lights, do NOT tell me. I\'ve been hurt before.', 'Seven minutes, it says. It\'s said seven minutes for ten minutes.', '...', '*is reading over your shoulder, a little*', 'Is this the uptown side? I can never — never mind.', 'I\'ve seen that rat before. That\'s Gerald.'];
  function enterStation(M) {
    const S = G.S;
    st = { id: M.param, M, arr: [], train: {}, boardHTML: '', t: 0 };
    S.sub.known[M.param] = true;
    buildArrivals(); boardText();
    // people waiting
    const h = S.t / 60, n = ST[M.param].limbo ? G.irand(0, 1) : h >= 23 ? G.irand(0, 2) : G.irand(2, 4);
    const spots = G.shuffle(['w1', 'w2', 'w3', 'w4']);
    for (let i = 0; i < n; i++) {
      const sp = M.npcSpots[spots[i]];
      let spec = Art.randomPerson(Math.random, G.pick([null, null, 'suit', 'hip']));
      if (G.Events && G.Events.riderSpec) spec = G.Events.riderSpec(spec);
      const e = new G.Person(spec, sp.x * 16 + 8, sp.y * 16 + 12, { dir: G.pick(['up', 'down', 'left']), solid: true });
      e.label = 'Talk'; e.interact = async () => { await G.say({ name: 'Straphanger', spec }, G.pick(WAIT_LINES)); };
      G.addEnt(e);
    }
    if (!ST[M.param].limbo && Math.random() < 0.35 && h < 23) {
      const sp = M.npcSpots.busker, spec = Art.randomPerson(Math.random, 'hip');
      const e = new G.Person(spec, sp.x * 16 + 8, sp.y * 16 + 12, { dir: 'down' });
      e.emote('note', 9999); e.label = 'Listen';
      const act = G.pick([['a saxophone', 'a slow, smoky version of a pop song you can\'t quite place'], ['plastic buckets', 'a drum solo so tight the whole platform is nodding'], ['an erhu', 'something so beautiful that a man in a suit has stopped mid-stride'], ['an accordion', 'a tango. In a subway station. At full commitment']]);
      e.interact = async () => {
        const c = await G.ask(null, 'A busker with ' + act[0] + ' is playing ' + act[1] + '.', ['Tip $1', 'Just listen'], { cancel: 1 });
        if (c === 0 && G.canPay(1)) { G.money(-1, 'busker'); e.emote('heart'); G.S.cred += 0.5; G.energy(3); await G.narr('They nod at you without missing a note.'); e.emote('note', 9999); }
      };
      G.addEnt(e);
    }
    // track rats / the legend
    if (Math.random() < 0.5) { const tr = M.npcSpots.rat; G.addEnt(new G.World.Scurry(tr.x * 16, tr.y * 16 + 10, Math.random() < 0.5 ? -1 : 1, 'rat')); }
    if (!S.moments.pizzarat && S.day >= 2 && Math.random() < 0.12 && !ST[M.param].limbo) {
      const e = new G.World.Scurry(M.npcSpots.pizza.x * 16, M.npcSpots.pizza.y * 16 + 8, -1, 'pizzarat'); G.addEnt(e);
      setTimeout(() => { if (st && !e.dead) { G.Events.moment('pizzarat'); } }, 2500);
    }
    if (ST[M.param].limbo) {
      S.sub.lost++;
      setTimeout(() => G.runSoon(async () => {
        if (!st) return;
        await G.narr(G.pick(['The train pulls out and the platform goes quiet. A sign says ' + ST[M.param].name.toUpperCase() + '. You have never heard of it.', 'This is not your stop. This is not anyone\'s stop. ' + ST[M.param].name + '. A fluorescent light buzzes.']));
        await G.narr('Okay. Don\'t panic. Check the board, find the platform going back the other way, and take it. (Or call a car from your phone, if you can stomach the price.)');
        G.Events.moment('wrongtrain');
      }), 900);
    }
  }
  game.hooks.enter.push((M) => {
    if (M.key === 'station') enterStation(M); else { st = null; UI.$('board').classList.add('hidden'); }
    if (M.key === 'car') enterCar(M); else if (ride) { ride = null; rideHud(); }
  });
  game.hooks.hour.push(() => { if (st) { const keep = st.arr.filter((a) => a.spawned); buildArrivals(); st.arr = keep.concat(st.arr.filter((a) => !keep.some((k) => k.line === a.line && k.dir === a.dir && Math.abs(k.t - a.t) < 4))); st.arr.sort((a, b) => a.t - b.t); } });

  function stationTick(dt) {
    const S = G.S, M = game.map, p = game.player;
    st.t += dt;
    for (const a of st.arr) {
      if (a.spawned) continue;
      if (a.t - S.t <= 1.3) {
        const tk = tracksFor(M, a.line, a.dir, a.via).find((t) => !st.train[t.id]);
        if (!tk) { a.t += 1.5; continue; }
        if (!a.delayed && Math.random() < (S.snow ? 0.3 : 0.1) && S.sub.rides > 0) { a.delayed = true; a.delay = true; a.t += 4 + Math.random() * 8; continue; }
        a.spawned = true; a.delay = false;
        const tr = new Train(a, tk); st.train[tk.id] = tr; G.addEnt(tr);
        const nx = schedule(st.id, a.line, a.dir, Math.max(a.t, ...st.arr.filter((b) => b.line === a.line && b.dir === a.dir).map((b) => b.t)));
        if (nx) { st.arr.push(nx); }
      }
    }
    // drop departed
    st.arr = st.arr.filter((a) => !a.spawned || trainOf(a));
    st.arr.sort((a, b) => a.t - b.t);
    if (((st.t * 2) | 0) !== (((st.t - dt) * 2) | 0)) boardText();
    // boarding by walking into a docked train
    // boarding is deliberate: press A ("Board") at the platform edge, or tap the train.
    if (!game.busy && !UI.modal && !G.S.flags.boardTip && boardable()) { G.S.flags.boardTip = 1; UI.toast(G.I.touch ? 'Doors open! <b>Tap the train</b> (or press A) to board.' : 'Doors open! Press <b>Z</b> to board.', 'metrocard'); }
  }
  function boardable() {
    if (!st) return null;
    const p = game.player, ty = Math.floor((p.y - 2) / 16);
    for (const k in st.train) {
      const tr = st.train[k]; if (!tr || !tr.docked || tr.noBoard) continue;
      if (ty === tr.tk.edge && Math.abs(p.x - tr.x) < TRAIN_LEN / 2 - 6) return tr;
    }
    return null;
  }
  // tap a docked train: walk to the platform edge by the tap and board it
  game.tapHook = function (wx, wy) {
    if (!st || ride) return false;
    const M = game.map, p = game.player;
    for (const k in st.train) {
      const tr = st.train[k]; if (!tr || !tr.docked || tr.noBoard) continue;
      const tk = tr.tk;
      if (wy < tk.y - 4 || wy > tk.y + 52 || Math.abs(wx - tr.x) > TRAIN_LEN / 2) continue;
      const lo = Math.ceil((tr.x - TRAIN_LEN / 2 + 8) / 16), hi = Math.floor((tr.x + TRAIN_LEN / 2 - 8) / 16) - 1;
      let tx = G.clamp(Math.floor(wx / 16), Math.max(lo, 9), Math.min(hi, M.w - 2));
      for (let j = 0; j < 6 && M.isSolid(tx, tk.edge); j++) tx += tx < p.x / 16 ? 1 : -1;
      const path = G.tilePath(Math.floor(p.x / 16), Math.floor((p.y - 3) / 16), (x, y) => x === tx && y === tk.edge);
      if (!path) { UI.toast(p.y < 10 * 16 && p.x < 8 * 16 ? 'Tap in at the turnstile first.' : 'That train is at another platform — take the stairs.'); return true; }
      G.autoWalk(path, () => { const t2 = boardable(); if (t2) Sub.board(t2); else UI.toast('Missed it. Stand clear of the closing doors.'); });
      return true;
    }
    return false;
  };
  game.aLabel = function () { if (st && boardable()) return 'Board'; if (ride && ride.state === 'doors' && nearDoor()) return 'Exit'; return null; };
  game.aAction = function () { const tr = boardable(); if (tr) { Sub.board(tr); return true; } if (ride && ride.state === 'doors' && nearDoor()) { exitCar(); return true; } return false; };

  // fare
  G.objLabels.turnstile = () => (game.player.x < 7 * 16 ? 'Tap' : 'Exit');
  G.objLabels.omny = 'Check'; G.objLabels.subwaymap = 'Map'; G.objLabels.servicenotice = 'Read'; G.objLabels.seat = 'Sit';
  G.objHandlers.turnstile = async (o, tx, ty) => {
    const S = G.S, p = game.player;
    const through = (dir) => { p.x = (dir > 0 ? 8 : 6) * 16 + 8; p.y = ty * 16 + 12; p.face(dir > 0 ? 'right' : 'left'); p.sync(); };
    if (p.x > 7 * 16) { through(-1); G.Audio.sfx('door'); return; }
    const ch = Sub.service();
    if (ch.shutdown) { await G.narr('A hand-written sign is taped to the turnstile: "NO TRAINS. BLIZZARD. GO HOME." Under it someone wrote, "how??"'); return; }
    if (ch.Lbus && st && st.id === 'bushwick') { if (await shuttle('union')) return; }
    const free = S.sub.week >= 12;
    if (!S.flags.omny) { S.flags.omny = 1; await G.narr('You hold your phone to the reader like you\'ve seen people do. ' + G.fmtMoney(FARE) + '. It beeps. GO.'); }
    if (free) { through(1); G.Audio.sfx('swipe'); UI.toast('Fare cap! This ride is free.', 'metrocard'); return; }
    if (!G.canPay(FARE)) {
      const c = await G.ask(null, 'INSUFFICIENT FARE. You are ' + G.fmtMoney(FARE - S.money) + ' short.', ['Hop the turnstile', 'Ask a stranger for a swipe', 'Never mind'], { cancel: 2 });
      if (c === 0) return hop(through);
      if (c === 1) { if (Math.random() < 0.6) { await G.narr('A woman sighs, swipes you through without breaking stride, and is gone before you can say thanks. New York in one gesture.'); through(1); } else await G.narr('Nobody makes eye contact. You understand. You have also not made eye contact.'); }
      return;
    }
    G.money(-FARE, false); S.sub.week++; G.Audio.sfx('swipe'); through(1);
    if (!S.flags.mezzTip && game.map.plats && game.map.plats.length > 1) { S.flags.mezzTip = 1; UI.toast('Each platform has its own stairs. <b>Read the signs</b> over them — line and direction — before you head down.', 'metrocard'); }
    if (S.sub.week === 12) { UI.toast('OMNY fare cap reached — free rides until Monday!', 'metrocard'); G.Events.moment('farecap'); }
  };
  async function hop(through) {
    const S = G.S;
    G.Audio.sfx('whoosh'); through(1);
    if (Math.random() < 0.18) {
      await G.say({ name: 'Officer' }, 'Evening. That\'ll be a hundred-dollar summons. Have a safe night.');
      G.money(-Math.min(100, Math.max(0, S.money)), 'fare evasion fine');
    } else { await G.narr('You vault it. Your bag catches, then doesn\'t. Nobody even looks up.'); S.cred += 0.5; }
    G.Events.moment('hop');
  }
  async function shuttle(dest) {
    const c = await G.ask(null, 'NO L TRAINS. A paper sign with an arrow: "FREE SHUTTLE BUS →". A crowd waits upstairs, radiating despair.', ['Take the shuttle bus to ' + ST[dest].name, 'Never mind'], { cancel: 1 });
    if (c !== 0) return false;
    await UI.fade(true, 400);
    await G.narr('The bus comes after twenty minutes. It is full. The next one is also full. You board the third and stand pressed against a window as it crawls over the bridge, stopping at corners no train has ever heard of.');
    G.passTime(55); G.energy(-6);
    G.loadMap(ST[dest].map, 'subway_' + dest);
    await UI.fade(false, 400);
    G.Events.moment('shuttle');
    return true;
  }
  G.objHandlers.servicenotice = async () => {
    const ch = Sub.service(), ns = Sub.notices(ch);
    const pn = UI.panel('PLANNED SERVICE CHANGES', { tabs: [{ label: 'Tonight', render(b) { b.innerHTML = ns.map((n) => '<div class="alert">' + n + '</div>').join('') + '<div class="muted" style="font-size:12px;margin-top:8px">Reading these is how you stop ending up in Far Rockaway.</div>'; } }] });
    await pn.promise;
    G.S.sub.skill = Math.min(1, G.S.sub.skill + 0.01);
    if (ch.Lbus && st && (st.id === 'union' || st.id === 'bushwick')) await shuttle(st.id === 'union' ? 'bushwick' : 'union');
  };
  G.objHandlers.omny = async () => { const S = G.S; await G.narr('OMNY reader. Fare: ' + G.fmtMoney(FARE) + '. Rides this week: ' + S.sub.week + '/12' + (S.sub.week >= 12 ? ' — you ride free until Monday.' : '. After 12, the rest of the week is free.')); };
  G.objHandlers.subwaymap = async () => { await G.Life.phone('map'); };
  G.objHandlers.bench = async () => {
    const p = game.player;
    await G.narr(G.pick(['You sit. The bench has a divider in the middle so nobody can lie down. The city thinks of everything.', 'You sit and stare at the ad across the tracks. It is for a mattress. Or a bank. Or a mattress bank.']));
    G.energy(3); G.passTime(4);
  };

  // ---------- riding ----------
  Sub.board = async function (tr) {
    if (game.busy) return;
    game.busy++;
    const S = G.S, a = tr.arr;
    G.Audio.sfx('stairs');
    await UI.fade(true, 200);
    ride = { line: a.line, dir: a.dir, from: st.id, stops: a.stops.slice(), idx: 0, state: 'closing', t: 0, seg: null, re: a.re, origin: st.id, events: 0, scroll: 0, winT: 0 };
    if (S.quest === 'arrive' || S.quest === 'q_train') G.setQuest(a.stops.includes('union') ? 'q_train' : S.quest);
    G.loadMap('car:' + a.line, 'board', { quiet: true });
    game.busy--;
    await UI.fade(false, 200);
    startSegment(true);
    if (!S.moments.firstride) G.Events.moment('firstride');
    if (ride && ride.empty) G.run(async () => { await G.narr('The car is empty. On a packed train. You have about one second to wonder why — and then the smell arrives. It has a shape. It has a history.'); G.energy(-8); G.Events.moment('emptycar'); });
  };
  const RIDER_LINES = ['...', '*turns up headphones*', '*is asleep with perfect posture*', '*moves bag off the seat with visible reluctance*', 'Is this the express? Please say it\'s not the express.', '*is eating a full rotisserie chicken, undeterred*', '*crossword, in pen, no mistakes*', '*is doing a full face of makeup at 40 miles an hour*', 'Don\'t lean on the doors, hon.', '*has an IKEA bag. The bag has a dog in it. The dog is unbothered.*'];
  function enterCar(M) {
    if (!ride) return;
    M.noSaveHere = true;
    const S = G.S, h = S.t / 60;
    const rush = T.weekend(S.day) ? 0.5 : (h >= 7.5 && h < 10) || (h >= 17 && h < 19.5) ? 1 : h >= 23 ? 0.2 : 0.55;
    ride.empty = T.season(S.day) === 'summer' && !S.moments.emptycar && S.sub.rides > 3 && Math.random() < 0.12;
    ride.riders = [];
    if (ride.empty) return;
    const seats = G.shuffle(M.seats.slice());
    const nSeat = Math.round(seats.length * G.clamp(rush * 0.9 + 0.05, 0, 0.92));
    for (let i = 0; i < nSeat; i++) addRider(M, seats[i], true);
    const nStand = Math.round(rush * rush * 7);
    for (let i = 0; i < nStand; i++) addRider(M, { x: G.irand(1, 20), y: G.irand(3, 4) }, false);
    ride.freeSeats = seats.slice(nSeat);
  }
  function addRider(M, at, sit) {
    let spec = Art.randomPerson(Math.random, G.pick([null, null, 'suit', 'hip', 'tourist']));
    if (G.Events && G.Events.riderSpec) spec = G.Events.riderSpec(spec);
    const e = new G.Person(spec, at.x * 16 + 8, at.y * 16 + (sit ? 12 : 10), { dir: sit ? 'down' : G.pick(['down', 'left', 'right', 'up']), solid: false });
    if (sit) { e.sitting = true; e.seat = at; e.pose(); }
    e.rider = true; e.label = 'Talk';
    e.interact = async () => { await G.say({ name: 'Rider', spec }, G.pick(RIDER_LINES)); };
    e.noFace = true;
    G.addEnt(e); ride.riders.push(e);
    return e;
  }
  G.objHandlers.seat = async (o, tx, ty) => {
    const p = game.player;
    if (!ride) return;
    if (ride.riders.some((r) => !r.dead && r.seat && r.seat.x === tx)) { await G.narr('Taken. The occupant does not look up.'); return; }
    p.x = tx * 16 + 8; p.y = ty * 16 + 12; p.sitting = true; p.face('down'); p.sync();
    game.onStand = () => { p.sitting = false; p.y = 3 * 16 + 6; p.sync(); game.onStand = null; };
    if (!G.S.flags.sat) { G.S.flags.sat = 1; UI.toast('A seat! You rest your legs. (Move to stand up.)', 'bolt'); }
  };
  function nextStop() { return ride.stops[ride.idx]; }
  function announce(text, clear) {
    ride.ann = clear ? text : garble(text);
    if (!clear && ride.ann !== text && !G.S.flags.paTip) { G.S.flags.paTip = 1; UI.toast('The speaker crackles — you only catch half of it. <small>Your subway sense improves the more you ride.</small>', 'metrocard'); }
    rideHud();
  }
  function rideHud() {
    const el = UI.$('ride');
    if (!ride) { el.classList.add('hidden'); UI.$('quest').style.display = ''; return; }
    el.classList.remove('hidden');
    const all = [ride.origin].concat(ride.stops), cur = ride.idx; // index into all of "next stop" = idx+1
    let h = '<div class="top">' + UI.bullet(ride.line) + '<span>' + UI.esc(ride.ann || '') + '</span></div><div class="strip" style="--lc:' + LINES[ride.line] + '">';
    const show = all.length > 6 ? all.slice(Math.max(0, cur - 1), Math.max(0, cur - 1) + 6) : all;
    show.forEach((s) => {
      const i = all.indexOf(s);
      const cls = i <= cur ? (ride.state === 'doors' && i === cur ? 'cur' : 'done') : i === cur + 1 && ride.state !== 'doors' ? 'next' : '';
      h += '<div class="stop ' + cls + '" style="--lc:' + LINES[ride.line] + '">' + (known(s) || Sub.skill() > 0.5 ? UI.esc(ST[s].short) : '???') + '</div>';
    });
    el.innerHTML = h + '</div>';
  }
  function startSegment(first) {
    const S = G.S, M = game.map;
    if (!ride) return;
    const from = ride.idx === 0 ? ride.origin : ride.stops[ride.idx - 1], to = nextStop();
    if (!to) return;
    const mins = segMins(from, to) * (S.snow ? 1.3 : 1);
    ride.seg = { from, to, mins, dur: G.clamp(5 + mins * 0.3, 7, 15), t: 0, ev: null, elevated: to === 'coney' || from === 'coney' };
    ride.state = 'closing'; ride.t = 0;
    if (M.doorsOpen) { G.Maps.paintCarDoors(M, false); R.touch(M.base); }
    const stn = ST[to], last = ride.stops[ride.stops.length - 1];
    let msg = 'This is a ' + destName(last) + '-bound ' + ride.line + ' train. Next stop: ' + stn.name + '.';
    if (first && ride.re) msg = 'ATTENTION: this ' + ride.line + ' is running on a different line. ' + msg;
    announce(msg);
    if (first) G.Audio.sfx('ding');
    G.Audio.sfx('train');
    if (from === 'midtown' && to === 'harlem') { UI.toast('This ' + ride.line + ' is running EXPRESS. 81 St is going to slide right past the window. Next stop: 125 St.', null, 'bad'); G.Events.moment('express'); }
    // pick an event for this segment
    ride.seg.ev = pickEvent(mins);
  }
  function pickEvent(mins) {
    const S = G.S, h = S.t / 60;
    if (ride.empty) return null;
    if (!S.moments.showtime && S.sub.rides === 0 && ride.idx === 0) return 'showtime';
    if (S.sub.rides < 1) return null;
    const pool = [];
    const add = (id, w) => pool.push([id, w]);
    if (h >= 10 && h < 22) add('showtime', S.moments.showtime ? 0.07 : 0.2);
    add('candy', 0.08); add('mariachi', 0.07); add('preacher', 0.05); add('delay', S.snow || G.Weather.current() === 'storm' ? 0.3 : 0.1); add('seat', 0.06); add('flavor', 0.3);
    if (S.energy < 22 && !S.moments.cry && h >= 20) add('cry', 0.5);
    if ((S.energy < 28 || h >= 24.5) && game.player.sitting && ride.stops.length - ride.idx > 1) add('sleep', 0.45);
    if (ride.events >= 2) return Math.random() < 0.3 ? 'flavor' : null;
    let r = Math.random();
    for (const [id, w] of pool) { if ((r -= w) <= 0) return id; }
    return null;
  }
  const FLAVOR = ['A man enters with a full-size ladder. Nobody reacts.', 'Two strangers are having an entire relationship through eye contact.', 'A toddler is staring at you with the calm authority of a judge.', 'Someone\'s phone is playing a video at full volume. Fourteen people decide, silently, to allow it.', 'A woman is reading a novel standing up, one-handed, turning pages with her thumb. A master.', 'The lights flicker. Nobody looks up. The lights always flicker.', 'A pigeon gets on at the open door, rides one stop, and gets off. It knew where it was going.', '"Stand clear of the closing doors, please." A man does not stand clear of the closing doors.', 'Somebody has left a single, perfect, untouched slice of pizza on a seat. Everyone gives it a wide berth.', 'A guy sells churros from a cooler. They are, against all logic, still warm.'];
  async function runEvent(ev) {
    const S = G.S, M = game.map;
    ride.events++;
    if (ev === 'flavor') { UI.toast(G.pick(FLAVOR)); return; }
    if (ev === 'showtime') return showtime();
    if (ev === 'delay') {
      announce('We are being held momentarily by the train\'s dispatcher. Please be patient.', Sub.skill() > 0.3);
      await G.narr(G.pick(['The train sighs to a stop in the tunnel. "We are being held momentarily by the train\'s dispatcher." Nobody knows who the dispatcher is. Nobody has ever seen the dispatcher.', 'The train stops between stations. The AC cuts out. Somewhere, a "sick passenger" is having a worse day than you.', '"We are delayed because of train traffic ahead of us." The whole car exhales through its nose at once.']));
      G.passTime(G.irand(6, 16)); return;
    }
    if (ev === 'candy') {
      const kid = spawnWalker({ skin: '#6e4428', hair: '#2a2238', hairStyle: 'buzz', top: '#f0c43c', bottom: '#3a4a68', bag: '#d8473d' });
      await kid.gotoTile(G.clamp(Math.round(game.player.x / 16) - 1, 2, 19), 4, 50);
      const c = await G.ask({ name: 'Kid', spec: kid.spec }, 'Excuse me ladies and gentlemen. I\'m not selling candy for no basketball team. I\'m just trying to stay out of trouble and make some money. Fruit snacks, two dollars.', ['Buy some ($2)', 'No thanks'], { cancel: 1 });
      if (c === 0 && G.canPay(2)) { G.money(-2, 'candy'); G.give('candy'); await G.say({ name: 'Kid', spec: kid.spec }, 'Thank you. God bless. Have a blessed day.'); S.cred += 0.3; }
      kid.goto(21 * 16, 4 * 16, 60).then(() => kid.remove()); return;
    }
    if (ev === 'mariachi') {
      const a = spawnWalker({ skin: '#c98e62', hair: '#2a2238', top: '#2a2238', bottom: '#2a2238', hat: '#2a2238', hatType: 'cap', stache: '#2a2238' }), b = spawnWalker({ skin: '#c98e62', hair: '#2a2238', top: '#f4f1e8', bottom: '#2a2238', beard: '#2a2238' });
      a.gotoTile(8, 4, 50); await b.gotoTile(10, 4, 50);
      a.emote('note', 9999); b.emote('note', 9999); a.face('down'); b.face('down');
      G.Audio.music('coney');
      const c = await G.ask(null, 'Two men with a guitar and an accordion play a norteño song, loud and tight and fast. For ninety seconds the car is a party nobody planned.', ['Tip $1', 'Tip $5', 'Smile and look at the floor'], { cancel: 2 });
      if (c === 0 && G.canPay(1)) { G.money(-1, 'tip'); S.cred += 0.3; } if (c === 1 && G.canPay(5)) { G.money(-5, 'tip'); S.cred += 1; G.energy(4); }
      G.Audio.music('subway');
      a.emote(null); b.emote(null); a.goto(21 * 16, 64, 60).then(() => a.remove()); b.goto(21 * 16, 64, 60).then(() => b.remove()); return;
    }
    if (ev === 'preacher') {
      await G.say({ name: 'Man with a Sign' }, G.pick(['LADIES AND GENTLEMEN. I am sorry to interrupt your commute. The END is NEAR. Also the 6 train is delayed. These are RELATED.', 'Good evening. I am not homeless, I am not hungry. I am just here to tell you that you are all BEAUTIFUL and you should CALL YOUR MOTHER.', 'Attention passengers! I have been riding this train since 1994 and I have ONE piece of wisdom: never, ever get in the empty car.']));
      return;
    }
    if (ev === 'seat') {
      if (!game.player.sitting) { UI.toast(G.pick(FLAVOR)); return; }
      const c = await G.ask(null, 'A very pregnant woman gets on and holds the pole in front of you. Every seated person becomes deeply interested in their phone.', ['Offer your seat', 'Become deeply interested in your phone'], { cancel: 1 });
      if (c === 0) { if (game.onStand) game.onStand(); await G.narr('"Oh — thank you, sweetheart." She sits. An older man across the aisle gives you a single approving nod. This is the highest honor the subway can bestow.'); S.cred += 2; }
      else { await G.narr('You read the same notification four times. You can feel it. Everybody can feel it.'); S.cred -= 0.5; }
      return;
    }
    if (ev === 'cry') {
      await G.narr('It hits you somewhere under the river. The rent, the noise, how far away everybody is. You cry a little, quietly, facing the door.');
      await G.narr('Nobody looks. That\'s the deal here — everyone gets to fall apart in public, and everyone agrees not to see it. A stranger wordlessly hands you a napkin and goes back to their book.');
      G.energy(12); G.Events.moment('cry'); return;
    }
    if (ev === 'sleep') {
      await G.narr('You close your eyes. Just for one stop. Just to rest them.');
      game.player.emote('zzz', 3);
      await UI.fade(true, 700);
      let mins = 0; let from = ride.idx === 0 ? ride.origin : ride.stops[ride.idx - 1];
      for (let i = ride.idx; i < ride.stops.length; i++) { mins += segMins(from, ride.stops[i]); from = ride.stops[i]; }
      G.passTime(mins + 12); G.energy(10);
      ride.idx = ride.stops.length - 1; ride.seg.t = ride.seg.dur; ride.asleep = true;
      await UI.fade(false, 700);
      await G.say({ name: 'Conductor' }, 'LAST STOP. Last stop, this train is going out of service. Let\'s go, sleeping beauty.');
      G.Events.moment('asleep');
    }
  }
  function spawnWalker(spec) { const e = new G.Person(spec, 1 * 16 + 8, 4 * 16 + 8, { dir: 'right', solid: false, speed: 45 }); e.rider = true; G.addEnt(e); return e; }
  async function showtime() {
    const S = G.S, cols = ['#d8473d', '#3d6fd8', '#f0c43c'];
    const ds = cols.map((c, i) => spawnWalker({ skin: G.pick(['#6e4428', '#9a6642', '#c98e62']), hair: '#2a2238', hairStyle: i === 1 ? 'afro' : 'buzz', top: c, bottom: '#2a2238', shoes: '#f4f1e8', hat: i === 0 ? '#2a2238' : null, hatType: 'cap' }));
    ds.forEach((d, i) => d.gotoTile(7 + i * 2, 4, 70));
    await G.wait(900);
    await G.say({ name: 'Dancer', spec: ds[0].spec }, 'WHAT TIME IS IT?!');
    await G.say({ name: 'All Three', spec: ds[1].spec }, 'SHOWTIME!!');
    G.Audio.music('showtime');
    ride.riders.forEach((r) => { if (Math.random() < 0.5) r.emote(G.pick(['dots', '!', 'note']), 3); });
    // choreography
    const moves = ds.map(() => ({ mode: 'bounce', t: 0 }));
    ds.forEach((d, i) => { d.update = function (dt) { const m = moves[i]; m.t += dt; this.tickEmote(dt); if (m.mode === 'bounce') { this.spr.lift = Math.abs(Math.sin(m.t * 7)) * 4; this.dir = 'down'; } else if (m.mode === 'spin') { this.dir = ['down', 'left', 'up', 'right'][Math.floor(m.t * 14) % 4]; this.spr.lift = 2; } else if (m.mode === 'flip') { const k = (m.t % 1.1) / 1.1; this.spr.lift = Math.sin(k * Math.PI) * 26; this.dir = ['down', 'left', 'up', 'right'][Math.floor(m.t * 18) % 4]; } else if (m.mode === 'pole') { this.spr.lift = 14 + Math.sin(m.t * 5) * 6; this.dir = ['left', 'up', 'right', 'down'][Math.floor(m.t * 9) % 4]; } this.moving = false; this.pose(); this.sync(); }; });
    const seq = [[0, 'spin'], [1, 'flip'], [2, 'pole'], [0, 'flip'], [1, 'spin'], [2, 'flip']];
    for (const [i, mode] of seq) { moves[i].mode = mode; moves[i].t = 0; G.Audio.sfx('clap'); G.World.spark(ds[i].x, ds[i].y - 20, G.pick(['#ffd060', '#ff6a8a', '#7dd0ff']), 10); await G.wait(1150); if (mode === 'flip' && i === 1) UI.toast('His sneaker passes one inch from a commuter\'s nose. The commuter does not look up from her phone.'); moves[i].mode = 'bounce'; }
    await G.wait(300);
    moves.forEach((m) => (m.mode = 'bounce'));
    G.Audio.sfx('cheer');
    const c = await G.ask({ name: 'Dancer', spec: ds[0].spec }, 'Ladies and gentlemen! If you enjoyed the show, anything helps. A smile is free — but a dollar is a dollar.', ['Tip $1', 'Tip $5', 'Stare at your phone'], { cancel: 2 });
    if (c === 0 && G.canPay(1)) { G.money(-1, 'showtime'); S.cred += 0.5; ds[0].emote('heart'); }
    else if (c === 1 && G.canPay(5)) { G.money(-5, 'showtime'); S.cred += 1.5; ds.forEach((d) => d.emote('heart')); await G.say({ name: 'Dancer', spec: ds[0].spec }, 'FIVE? Okay, I see you! Welcome to New York!'); }
    else await G.narr('You study your phone with total commitment. You have no service down here. You are staring at your own reflection.');
    G.Events.moment('showtime');
    G.Audio.music('subway');
    ds.forEach((d) => { d.update = G.Person.prototype.update; d.spr.lift = 0; d.goto(21 * 16, 4 * 16 + 8, 80).then(() => d.remove()); });
  }

  function nearDoor() { const p = game.player; const tx = Math.floor(p.x / 16), ty = Math.floor((p.y - 2) / 16); return ty === 5 && G.Maps.CAR_DOORS.includes(tx); }
  function arrive() {
    const S = G.S, M = game.map, id = nextStop();
    ride.state = 'doors'; ride.t = 0; ride.cur = id;
    S.sub.known[id] = true;
    G.Maps.paintCarDoors(M, true); paintWindows(true); R.touch(M.base);
    G.Audio.sfx('ding');
    const last = ride.idx >= ride.stops.length - 1;
    announce('This is ' + ST[id].name + '.' + (last ? ' This is the last stop on this train.' : ''), true);
    UI.banner(ST[id].name, last ? 'Last stop' : 'Doors open — walk out to exit');
    ride.dwell = last ? 14 : 6.5;
    // riders shuffle
    ride.riders = ride.riders.filter((r) => !r.dead);
    ride.riders.forEach((r) => { if (Math.random() < (last ? 1 : 0.3)) { const d = G.pick(G.Maps.CAR_DOORS); r.sitting = false; r.goto(d * 16 + 8, 6 * 16 + 14, 70).then(() => r.remove()); } });
    if (!last && !ride.empty) { const n = G.irand(0, 3); for (let i = 0; i < n; i++) { const d = G.pick(G.Maps.CAR_DOORS); const e = addRider(M, { x: d, y: 6 }, false); e.goto(G.irand(2, 19) * 16 + 8, G.irand(3, 4) * 16 + 10, 50); } }
    // express skip notice
    if (G.S.quest === 'q_train' && !['union', 'sixth', 'eighth'].includes(id) && !ride.stops.some((s) => ['union', 'sixth', 'eighth'].includes(s))) UI.toast('This train is not going to 14 St. Get off and take one back.', null, 'bad');
  }
  function exitCar() {
    if (!ride || game.busy) return;
    const S = G.S, id = ride.cur, r = ride;
    game.busy++;
    S.sub.rides++; S.sub.skill = Math.min(1, S.sub.skill + 0.045); S.cred += 0.4;
    const px = G.clamp(DOCK_X - TRAIN_LEN / 2 + 30 + (game.player.x / (22 * 16)) * (TRAIN_LEN - 60), 9 * 16, 36 * 16);
    UI.fade(true, 160).then(() => {
      const wasRe = r.re, asleep = r.asleep, missed = r.missed;
      ride = null; rideHud(); game.camOff = null; game.timeStop = 0; game.onStand = null; game.onTile = null;
      G.Audio.amb(null);
      G.loadMap('station:' + id, 'stairs');
      const t2 = tracksFor(game.map, r.line, r.dir, viaLine(r.line, r.dir, Sub.service()))[0], pl = game.player;
      pl.x = px; pl.y = t2.edge * 16 + 12; pl.face(t2.kind === 'top' ? 'down' : 'up'); pl.sync(); game.lastTile = Math.floor(pl.x / 16) + ',' + t2.edge; R.cam.x = pl.x; R.cam.y = pl.y - 8;
      if (st) { const more = r.stops.slice(r.idx + 1); const tr = new Train({ line: r.line, dir: r.dir, stops: more, dest: more.length ? destName(more[more.length - 1]) : '' }, t2, true); if (!more.length) tr.dwell = 5; st.train[t2.id] = tr; G.addEnt(tr); tr.noBoard = true; }
      game.busy--;
      UI.fade(false, 160);
      G.save();
      if (wasRe && ST[id].limbo) G.Events.moment('reroute');
      if (G.Events) G.Events.arrived(id, r);
    });
  }
  function paintWindows(station) {
    const M = game.map, p = M.L.base, S = G.S, seg = ride.seg;
    const elevated = seg && seg.elevated && (seg.to === 'coney' ? seg.t / seg.dur > 0.55 : seg.t / seg.dur < 0.45) || (station && ST[ride.cur] && ST[ride.cur].elevated);
    const L = T.light(S.t, T.season(S.day));
    for (const w of M.windows) {
      const [x, y, ww, hh] = w;
      if (station && !elevated) {
        const acc = ST[ride.cur].accent;
        p.r(x, y, ww, hh, '#e4e0d4'); p.r(x, y + 7, ww, 3, acc); for (let j = 3; j < hh; j += 4) p.r(x, y + j, ww, 1, '#c8c4b8');
      } else if (elevated) {
        const night = L.night > 0.6, sky = night ? '#1a1c3a' : L.night > 0.2 ? '#e88a5a' : '#8fc8f0';
        p.r(x, y, ww, hh, sky);
        if (!night && L.night > 0.2) p.r(x, y + hh - 5, ww, 2, '#f8c060');
        for (let i = 0; i < ww; i++) { const wx = Math.floor((x + i + ride.scroll * 0.25) / 7); const bh = 2 + Math.floor(G.hash(wx, 5, 77) * 7); p.r(x + i, y + hh - bh, 1, bh, night ? '#0e0c20' : '#5a6a8a'); if (night && G.hash(wx, i % 3, 31) > 0.6 && bh > 3) p.px(x + i, y + hh - bh + 1 + ((wx * 3) % 3), '#ffe9a8'); }
        if (seg && seg.to === 'coney' && seg.t / seg.dur > 0.85 || (station && ride.cur === 'coney')) p.r(x, y + hh - 2, ww, 2, night ? '#14204a' : '#3a8ac0');
      } else {
        p.r(x, y, ww, hh, '#120f18');
        for (let i = 0; i < ww; i++) { const wx = x + i + Math.floor(ride.scroll); const m = ((wx % 90) + 90) % 90; if (m < 2) p.r(x + i, y + 3, 1, 3, '#ffe9a8'); else if (m > 40 && m < 43) p.r(x + i, y, 1, hh, '#1e1a26'); }
        p.r(x, y + hh - 3, ww, 1, '#2a2530');
      }
    }
  }
  function carTick(dt) {
    const S = G.S, M = game.map, p = game.player;
    if (!ride || !ride.seg) return;
    game.timeStop = 1;
    const paused = game.busy || UI.modal;
    G.Audio.amb(ride.state === 'moving' ? 'rumble' : null, 0.5);
    if (p.sitting && !paused) S.energy = Math.min(100, S.energy + dt * 0.5);
    if (ride.state === 'closing') { if (!paused) ride.t += dt; if (ride.t > 1.2) { ride.state = 'moving'; rideHud(); } }
    else if (ride.state === 'moving') {
      const seg = ride.seg;
      if (!paused) {
        seg.t += dt; G.advance((seg.mins * dt) / seg.dur);
        const k = seg.t / seg.dur, sp = Math.min(1, k * 5, (1 - k) * 5 + 0.05);
        ride.scroll += dt * 260 * sp;
        game.camOff = { x: 0, y: Math.sin(performance.now() / 45) * 0.6 * sp };
        ride.winT -= dt; if (ride.winT <= 0) { ride.winT = 0.05; paintWindows(false); R.touch(M.base); }
        if (seg.ev && k > 0.28) { const ev = seg.ev; seg.ev = null; G.run(() => runEvent(ev)); }
        if (seg.elevated && !ride.sawSky && (seg.to === 'coney' ? k > 0.55 : false)) { ride.sawSky = true; if (W().night < 0.5) { R.fx.flash = 0.35; UI.toast('The train climbs out of the tunnel. Light floods the car. Brooklyn rolls by below — rooftops, water towers, laundry lines.'); } }
        if (k >= 1) arrive();
      }
    } else if (ride.state === 'doors') {
      game.camOff = null;
      if (!paused) ride.t += dt;
      const last = ride.idx >= ride.stops.length - 1;
      if (ride.t > ride.dwell) {
        if (last) { if (!game.busy) { G.run(async () => { await G.say({ name: 'Conductor' }, 'Last stop! Everybody off. That means you, pal.'); }).then(() => exitCar()); ride.t = -999; } }
        else {
          // missed-stop tracking for the first quest
          ride.idx++; G.Audio.sfx('ding');
          if (S.quest === 'q_train' && ride.cur === 'union') UI.toast('That was Union Sq! Get off at the next stop and double back.', null, 'bad');
          if (S.quest === 'l_train' && ride.cur === 'bushwick') UI.toast('That was Jefferson St! Get off and take the L back toward Manhattan.', null, 'bad');
          startSegment(false);
        }
      }
    }
    // light
    if (W().lightHook === undefined) { /* noop */ }
  }
  const W = () => G.World;
  game.hooks.tick.push((dt) => {
    if (st && game.map.key === 'station') stationTick(dt);
    if (ride && game.map.key === 'car') {
      carTick(dt);
      // walk out through open doors
      if (ride && ride.state === 'doors' && !game.busy) { const p = game.player; if (Math.floor((p.y - 2) / 16) >= 6) exitCar(); }
    }
  });
  Sub.abort = function () { if (ride) { ride = null; rideHud(); game.camOff = null; game.timeStop = 0; game.onStand = null; G.Audio.amb(null); } st = null; UI.$('board').classList.add('hidden'); };
  Sub.debug = () => ({ st: st && st.id, trains: st ? Object.keys(st.train).filter((k) => st.train[k]).map((k) => ({ id: k, line: st.train[k].arr.line, dir: st.train[k].arr.dir, dest: st.train[k].arr.dest, docked: st.train[k].docked, edge: st.train[k].tk.edge, x: st.train[k].x })) : [], ride: ride && { state: ride.state, at: ride.stops[ride.idx], idx: ride.idx, stops: ride.stops, line: ride.line } });
  Sub.debugTrack = (line, dir) => { const M = game.map, t = M.tracks && M.tracks.find((t) => t.line === line && t.dir === dir && st && st.train[t.id] && st.train[t.id].docked && !st.train[t.id].noBoard) || (M.tracks && M.tracks.find((t) => t.line === line && t.dir === dir)); if (!t) return null; const tr = st && st.train[t.id]; return { id: t.id, edge: t.edge, y: t.y, plat: t.plat, docked: !!(tr && tr.docked && !tr.noBoard), line: tr ? tr.arr.line : null, dest: tr ? tr.arr.dest : null }; };
  Sub.riding = () => !!ride;
  Sub.inStation = () => (st ? st.id : null);

  // ---------- cabs ----------
  Sub.cabOptions = function () {
    const S = G.S, cur = game.map.key === 'station' ? (ST[game.map.param].map || 'limbo') : game.map.outdoor ? game.map.key : (G.Data.APTS[game.map.key] ? G.Data.APTS[game.map.key].outdoor : null);
    const w = G.Weather.current(), h = S.t / 60;
    const surge = (w === 'blizzard' ? 2.4 : w === 'storm' ? 1.9 : w === 'rain' || w === 'snow' ? 1.5 : 1) * (h >= 23 ? 1.3 : 1) * (cur === 'limbo' ? 1.8 : 1);
    const base = { midtown: 26, union: 24, bushwick: 30, uptown: 30, coney: 55 };
    const names = { midtown: 'Midtown', union: 'Union Sq', bushwick: 'Bushwick', uptown: 'Uptown', coney: 'Coney Island' };
    const out = [];
    for (const k in base) { if (k === cur) continue; out.push({ map: k, label: names[k], cost: Math.round(base[k] * surge + (cur === 'coney' ? 25 : 0)), spot: 'subway_' + { midtown: 'midtown', union: 'union', bushwick: 'bushwick', uptown: 'uptownw', coney: 'coney' }[k] }); }
    if (S.home) { const a = G.Data.APTS[S.home]; const o = a && out.find((x) => x.map === a.outdoor); if (o) { o.label = 'Home (' + o.label + ')'; o.spot = 'door_' + S.home; } }
    return { list: out, surge };
  };
  Sub.cab = async function (opt) {
    const S = G.S;
    if (!G.canPay(opt.cost)) { await G.narr('Your card is declined. The app suggests "adding a payment method," as though that were the problem.'); return false; }
    Sub.abort();
    await UI.fade(true, 400);
    G.money(-opt.cost, 'car');
    await G.narr(G.pick(['A gray Camry appears. The driver has the radio on 1010 WINS and one opinion about every bridge.', 'A yellow cab swerves across three lanes to get you. The partition TV plays the same four ads the whole way.', 'Your driver, Oleg (4.97 stars), says nothing for the entire ride. It is the most restful thing that has happened to you all week.']));
    G.passTime(G.irand(22, 38) * (G.Weather.precip() ? 1.5 : 1)); G.energy(4);
    G.loadMap(opt.map, opt.spot);
    await UI.fade(false, 400);
    G.Events.moment('cab');
    return true;
  };

  // ---------- schematic map ----------
  const POS = { inwood: [22, 8], wash168: [30, 22], harlem: [36, 38], uptownw: [36, 62], midtown: [36, 98], eighth: [36, 126], herald: [66, 98], sixth: [66, 126], union: [92, 126], q96: [96, 36], uptowne: [96, 58], jamaica: [154, 66], astoria: [132, 46], bushwick: [126, 138], canarsie: [156, 160], euclid: [128, 174], coney: [66, 198], rockaway: [156, 198] };
  // label placement: [dx, dy, align]
  const LBL = { inwood: [6, 2, 'left'], wash168: [6, 2, 'left'], harlem: [6, 2, 'left'], uptownw: [6, 2, 'left'], midtown: [-5, -4, 'right'], herald: [6, -3, 'left'], eighth: [-1, 12, 'center'], sixth: [0, 12, 'center'], union: [5, -5, 'left'], q96: [6, -1, 'left'], uptowne: [6, 5, 'left'], jamaica: [0, -6, 'center'], astoria: [0, -6, 'center'], bushwick: [5, -4, 'left'], canarsie: [0, 12, 'center'], euclid: [-6, 2, 'right'], coney: [-6, 2, 'right'], rockaway: [0, -6, 'center'] };
  Sub.drawMap = function (cv) {
    const S = G.S, c = cv.getContext('2d'), sc = cv.width / 176;
    c.setTransform(sc, 0, 0, sc, 0, 0); c.imageSmoothingEnabled = false;
    c.fillStyle = '#e8e4d4'; c.fillRect(0, 0, 176, 212);
    c.fillStyle = '#a8d0e8'; c.fillRect(0, 0, 12, 212); c.fillRect(102, 104, 12, 60); c.fillRect(0, 188, 176, 24); c.fillRect(112, 60, 10, 54);
    c.fillStyle = '#e8e4d4'; c.fillRect(44, 188, 44, 14); c.fillRect(138, 188, 34, 14);
    c.fillStyle = '#a8cf8a'; c.fillRect(48, 40, 36, 44);
    c.font = '5px monospace'; c.fillStyle = '#7a9a6a'; c.fillText('PARK', 60, 76);
    const ch = Sub.service();
    const off = { A: [-2, 0], C: [1, 0], F: [1, 1], Q: [-1, -1], L: [0, 2] };
    if (known('astoria')) { c.strokeStyle = '#b8b4a8'; c.lineWidth = 2; c.setLineDash([3, 2]); c.beginPath(); c.moveTo(POS.herald[0], POS.herald[1]); c.lineTo(POS.astoria[0], POS.astoria[1]); c.stroke(); c.setLineDash([]); }
    for (const l in BASE) {
      const r = BASE[l]; c.strokeStyle = LINES[l]; c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath();
      r.forEach((s, i) => { const [x, y] = POS[s]; if (i) c.lineTo(x + off[l][0], y + off[l][1]); else c.moveTo(x + off[l][0], y + off[l][1]); });
      c.globalAlpha = (l === 'C' && ch.noC) || (l === 'L' && ch.Lbus) || ch.shutdown ? 0.25 : 1; c.stroke(); c.globalAlpha = 1;
    }
    const here = game.map.key === 'station' ? game.map.param : null;
    const hereMap = game.map.outdoor ? game.map.key : G.Data.APTS[game.map.key] ? G.Data.APTS[game.map.key].outdoor : null;
    for (const s in POS) {
      if (s === 'astoria' && !known(s)) continue;
      const [x, y] = POS[s], k = known(s);
      c.fillStyle = '#1b1726'; c.fillRect(x - 3, y - 3, 7, 7); c.fillStyle = ST[s].limbo ? '#b8b4a8' : '#fff'; c.fillRect(x - 2, y - 2, 5, 5);
      if (here === s || (!here && ST[s].map && ST[s].map === hereMap) || (!here && !hereMap && ST[s].map === G.S.map)) { c.fillStyle = '#d8473d'; c.fillRect(x - 1, y - 1, 3, 3); }
      c.fillStyle = '#1b1726'; c.font = 'bold 6px monospace';
      const nm = k ? ST[s].tag || ST[s].short : '???', lb = LBL[s] || [6, 2, 'left'];
      c.textAlign = lb[2]; c.fillText(nm, x + lb[0], y + lb[1]);
    }
    c.textAlign = 'left';
  };
})();
