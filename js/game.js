// Core: state, time, entities, player control, interaction, map loading, save/load, main loop.
(function () {
  'use strict';
  const R = G.R, I = G.I, UI = G.UI, Art = G.Art;
  const DIRS = { down: 0, left: 1, right: 2, up: 3 };
  const DV = { down: [0, 1], left: [-1, 0], right: [1, 0], up: [0, -1] };
  G.DIRS = DIRS; G.DV = DV;
  const SAVE_KEY = 'transplant-save-v1';

  // ---------- time ----------
  const T = (G.Time = {});
  T.MONTHS = ['May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr'];
  T.DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  T.dow = (d) => ((d % 7) + 7) % 7;
  T.dom = (d) => T.dow(d) + 1;
  T.monthIdx = (d) => Math.floor(d / 7) % 12;
  T.monthName = (d) => T.MONTHS[T.monthIdx(d)];
  T.dowName = (d) => T.DOW[T.dow(d)];
  T.year = (d) => Math.floor(d / 84);
  T.season = function (d) { const m = T.monthIdx(d); return m === 0 ? 'spring' : m <= 3 ? 'summer' : m <= 6 ? 'fall' : m <= 9 ? 'winter' : 'spring'; };
  T.weekend = (d) => T.dow(d) >= 5;
  T.clock = function (t) { t = Math.floor(t) % 1440; let h = Math.floor(t / 60), m = Math.floor((t % 60) / 5) * 5; const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return h + ':' + String(m).padStart(2, '0') + ' ' + ap; };
  T.sun = function (season) { return { summer: [330, 1230], spring: [390, 1150], fall: [400, 1110], winter: [435, 1010] }[season]; };
  // returns {amb:[r,g,b], night:0..1}
  T.light = function (t, season) {
    const [rise, set] = T.sun(season);
    const tt = t % 1440;
    const day = [1, 1, 1], gold = [1.0, 0.8, 0.62], dusk = [0.62, 0.5, 0.72], night = [0.3, 0.34, 0.6], dawn = [0.85, 0.72, 0.78];
    const mix = (a, b, k) => [G.lerp(a[0], b[0], k), G.lerp(a[1], b[1], k), G.lerp(a[2], b[2], k)];
    const seg = (x, a, b) => G.clamp((x - a) / (b - a), 0, 1);
    let amb, n;
    if (tt < rise - 60) { amb = night; n = 1; }
    else if (tt < rise) { const k = seg(tt, rise - 60, rise); amb = mix(night, dawn, k); n = 1 - k * 0.6; }
    else if (tt < rise + 70) { const k = seg(tt, rise, rise + 70); amb = mix(dawn, day, k); n = 0.4 * (1 - k); }
    else if (tt < set - 100) { amb = day; n = 0; }
    else if (tt < set - 20) { const k = seg(tt, set - 100, set - 20); amb = mix(day, gold, k); n = 0; }
    else if (tt < set + 40) { const k = seg(tt, set - 20, set + 40); amb = mix(gold, dusk, k); n = k * 0.6; }
    else if (tt < set + 100) { const k = seg(tt, set + 40, set + 100); amb = mix(dusk, night, k); n = 0.6 + k * 0.4; }
    else { amb = night; n = 1; }
    return { amb, night: n };
  };
  T.isNight = (S) => T.light(S.t, T.season(S.day)).night > 0.6;

  // ---------- state ----------
  G.newState = function (o) {
    return Object.assign({
      v: 1, subv: 2, name: 'Alex', gender: 'f', look: {}, day: 0, t: 14 * 60 + 20, money: 1400, energy: 85,
      map: 'penn', x: 0, y: 0, dir: 'down', spot: 'arrive',
      home: null, lease: null, flags: {}, hearts: {}, met: {}, talked: {}, gifted: {}, inv: {}, moments: {}, sms: [], quest: null,
      jobs: { barista: { hired: false, shifts: 0, level: 0, today: false }, office: { hired: false, level: 0, days: 0, late: 0, missed: 0, today: false, applied: false, interview: null }, courier: { runs: 0 }, dogs: { hired: false, walks: 0, today: false, love: 0 } },
      sub: { rides: 0, skill: 0, paid: false, week: 0, lost: 0, known: { midtown: true } },
      garden: { unlocked: false, waitlist: null, plots: {} }, furniture: {}, houseplant: { stage: 0, watered: false, dry: 0, has: false },
      weather: { type: 'clear', from: 0, to: 0 }, forecast: { type: 'clear', from: 0, to: 0 }, snow: 0,
      partner: null, dates: 0, cred: 0, stats: { steps: 0, earned: 0, spent: 0, slices: 0, coffees: 0, becs: 0 }, laundry: 0, caffeine: 0, meals: 0,
      seen: {}, museum: {}, mail: [], rentLate: 0, groceries: 0, endSeen: false,
    }, o || {});
  };
  G.S = null;
  G.save = function () {
    const S = G.S; if (!S || G.game.noSave) return;
    const p = G.game.player;
    if (p && G.game.map && !G.game.map.noSaveHere) { S.map = G.game.map.id; S.x = p.x; S.y = p.y; S.dir = p.dir; S.spot = null; }
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* storage unavailable */ }
  };
  G.loadSave = function () { try { const s = localStorage.getItem(SAVE_KEY); if (!s) return null; const o = JSON.parse(s); return o && o.v === 1 ? o : null; } catch (e) { return null; } };
  G.clearSave = function () { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ } };

  const game = (G.game = { map: null, ents: [], player: null, busy: 0, mode: 'world', rate: 2.1, timeStop: 0, hooks: { enter: [], hour: [], day: [], tick: [] }, noSave: false });
  G.objHandlers = {}; G.actions = {}; G.objLabels = { sign: 'Read', look: 'Look', prop: 'Look', door: 'Knock', shop: 'Shop', bed: 'Sleep', exhibit: 'Look', bar: 'Order', seat: 'Sit', bench: 'Sit' };

  G.env = function () { const S = G.S; return { season: T.season(S.day), snow: S.snow | 0, wet: G.Weather && G.Weather.precip() && (G.Weather.current() === 'rain' || G.Weather.current() === 'storm') ? 1 : 0 }; };
  G.ctx = function () {
    const S = G.S, dow = T.dow(S.day), m = T.monthIdx(S.day);
    return { market: (dow === 2 || dow === 5) && T.season(S.day) !== 'winter' && !(G.Weather && ['blizzard', 'storm'].includes(S.weather.type)), holidayMarket: m === 7, home: S.home, garden: S.garden, furniture: S.furniture, houseplant: S.houseplant, S };
  };

  // ---------- entities ----------
  class Ent {
    constructor(x, y) { this.x = x; this.y = y; this.dead = false; this.solid = false; this.r = 5; }
    update() {}
    remove() { this.dead = true; if (this.spr) this.spr.remove(); if (this.shadow) this.shadow.remove(); if (this.emo) this.emo.remove(); }
    sync() { if (this.spr) { this.spr.x = this.x; this.spr.y = this.y; } if (this.shadow) { this.shadow.x = this.x; this.shadow.y = this.y + 2; } if (this.emo) { this.emo.x = this.x; this.emo.y = this.y; } }
    emote(kind, secs) {
      if (this.emo) { this.emo.remove(); this.emo = null; }
      if (!kind) return;
      this.emo = new R.Sprite(Art.emote(kind), 14, 14, { oy: -(this.h || 24) - 1, zb: 0.05 });
      this.emoT = secs === undefined ? 1.6 : secs;
    }
    tickEmote(dt) { if (this.emo && this.emoT > 0) { this.emoT -= dt; this.emo.lift = Math.min(3, (1.6 - this.emoT) * 20) | 0; if (this.emoT <= 0) { this.emo.remove(); this.emo = null; } } }
  }
  G.Ent = Ent;

  class Person extends Ent {
    constructor(spec, x, y, o) {
      super(x, y); o = o || {};
      this.spec = spec; this.h = 24;
      this.sheet = Art.charSheet(spec, G.sheetSeason());
      this.spr = new R.Sprite(this.sheet, 16, 24);
      this.shadow = new R.Sprite(Art.shadowSprite(), 12, 5, { alpha: 0.28, flat: true });
      this.dir = o.dir || 'down'; this.speed = o.speed || 30; this.moving = false; this.animT = Math.random(); this.sitting = false;
      this.solid = o.solid !== false; this.target = null; this.wander = o.wander || 0; this.home = { x, y }; this.idleT = 1 + Math.random() * 3;
      this.sync(); this.pose();
    }
    refreshSheet() { this.sheet = Art.charSheet(this.spec, G.sheetSeason()); this.spr.setCanvas(this.sheet); }
    face(d) { this.dir = d; this.pose(); }
    faceTo(x, y) { const dx = x - this.x, dy = y - this.y; this.face(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down'); }
    pose() {
      const row = DIRS[this.dir];
      let col = 0;
      if (this.sitting) col = 3; else if (this.moving) col = [1, 0, 2, 0][Math.floor(this.animT * 7) % 4];
      this.spr.frame(col, row);
    }
    // straight-line move; resolves when arrived
    goto(x, y, speed) { return new Promise((res) => { this.target = { x, y, res, speed: speed || this.speed, t: 0 }; }); }
    gotoTile(tx, ty, speed) { return this.goto(tx * 16 + 8, ty * 16 + 12, speed); }
    stepTarget(dt) {
      const tg = this.target; if (!tg) return false;
      const dx = tg.x - this.x, dy = tg.y - this.y, d = Math.hypot(dx, dy), st = tg.speed * dt;
      tg.t += dt;
      if (d <= st || tg.t > 12) { this.x = tg.x; this.y = tg.y; this.target = null; this.moving = false; this.pose(); tg.res(); return false; }
      this.x += (dx / d) * st; this.y += (dy / d) * st; this.moving = true;
      this.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
      return true;
    }
    update(dt) {
      this.tickEmote(dt);
      if (this.target) { this.stepTarget(dt); }
      else if (this.wander && !game.busy && !this.frozen) {
        this.idleT -= dt;
        if (this.idleT <= 0) {
          this.idleT = 2 + Math.random() * 5;
          const a = Math.random() * 6.283, d = Math.random() * this.wander;
          const nx = this.home.x + Math.cos(a) * d, ny = this.home.y + Math.sin(a) * d;
          if (G.lineFree(this.x, this.y, nx, ny)) this.goto(nx, ny, this.speed * 0.7);
        }
      }
      if (this.moving) this.animT += dt;
      this.pose(); this.sync();
    }
  }
  G.Person = Person;

  G.sheetSeason = function () { const s = T.season(G.S.day); return game.map && !game.map.outdoor ? (s === 'winter' ? 'fall' : s) : s; };
  G.addEnt = function (e) { game.ents.push(e); return e; };
  G.tileSolid = function (px, py) { const m = game.map; return m.isSolid(Math.floor(px / 16), Math.floor(py / 16)); };
  G.lineFree = function (x0, y0, x1, y1) {
    const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 6);
    for (let i = 1; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n; if (G.tileSolid(x - 4, y - 5) || G.tileSolid(x + 4, y - 5) || G.tileSolid(x - 4, y) || G.tileSolid(x + 4, y)) return false; }
    return true;
  };
  function boxFree(x, y, self) {
    if (G.tileSolid(x - 5, y - 6) || G.tileSolid(x + 4, y - 6) || G.tileSolid(x - 5, y - 1) || G.tileSolid(x + 4, y - 1)) return false;
    for (const e of game.ents) {
      if (e === self || !e.solid || e.dead) continue;
      if (Math.abs(e.x - x) < (e.bw || 11) && Math.abs(e.y - y) < (e.bh || 8)) {
        // allow moving away if already overlapping
        if (Math.abs(e.x - self.x) < (e.bw || 11) && Math.abs(e.y - self.y) < (e.bh || 8)) { if (Math.hypot(e.x - x, e.y - y) > Math.hypot(e.x - self.x, e.y - self.y)) continue; }
        return false;
      }
    }
    return true;
  }
  G.boxFree = boxFree;

  // ---------- script helpers ----------
  G.run = async function (fn) {
    if (game.busy) return;
    game.busy++;
    try { await fn(); } catch (e) { console.error(e); } finally { game.busy--; I.flush(); }
  };
  // like G.run, but waits (up to ~8s) for the game to be idle instead of dropping the script
  G.runSoon = function (fn, tries) {
    tries = tries === undefined ? 40 : tries;
    if (!game.busy && !UI.modal) return G.run(fn);
    if (tries > 0) setTimeout(() => G.runSoon(fn, tries - 1), 200);
  };
  G.portraitOf = function (who) {
    if (!who) return null;
    if (who === 'me') return Art.portrait(G.S.look, G.sheetSeason());
    const n = G.People && G.People.defs[who];
    if (n) return n.portrait ? n.portrait() : Art.portrait(n.spec, G.sheetSeason());
    if (who.spec) return Art.portrait(who.spec, G.sheetSeason());
    return null;
  };
  G.nameOf = function (who) { if (!who) return ''; if (who === 'me') return G.S.name; const n = G.People && G.People.defs[who]; if (n) return (G.S.met[who] || n.known) ? n.name : n.unknown || '???'; return who.name || String(who); };
  G.fmt = function (s) { const S = G.S; return String(s).replace(/\{name\}/g, S.name).replace(/\{hood\}/g, (G.Data.APTS[S.home] || {}).hood || 'Bushwick'); };
  G.say = async function (who, text) {
    const arr = Array.isArray(text) ? text : [text];
    for (const t of arr) await UI.say(G.nameOf(who), G.fmt(t), G.portraitOf(who));
  };
  G.narr = (text) => G.say(null, text);
  G.choose = function (opts, o) { return UI.choose(opts, o); };
  G.ask = async function (who, text, opts, o) {
    await UI.say(G.nameOf(who), G.fmt(text), G.portraitOf(who), true);
    const c = await UI.choose(opts, o);
    UI.dialogHide();
    return c;
  };
  G.money = function (n, why) {
    const S = G.S; S.money = Math.round((S.money + n) * 100) / 100;
    if (n > 0) S.stats.earned += n; else S.stats.spent -= n;
    if (n !== 0 && why !== false) UI.toast((n > 0 ? '+' : '−') + G.fmtMoney(Math.abs(n)) + (why ? ' <small>' + why + '</small>' : ''), 'dollar', n < 0 ? '' : '');
    if (G.Audio && n !== 0) G.Audio.sfx(n > 0 ? 'coin' : 'pay');
  };
  G.canPay = (n) => G.S.money >= n;
  G.energy = function (n) { const S = G.S; S.energy = G.clamp(S.energy + n, 0, 100); };
  G.give = function (id, n, quiet) {
    const S = G.S; n = n === undefined ? 1 : n;
    S.inv[id] = (S.inv[id] || 0) + n; if (S.inv[id] <= 0) delete S.inv[id];
    if (n > 0 && !quiet) { const it = G.Data.ITEMS[id]; UI.toast('Got ' + (it ? it.name : id) + (n > 1 ? ' ×' + n : ''), it && it.icon); if (G.Audio) G.Audio.sfx('item'); }
  };
  G.has = (id, n) => (G.S.inv[id] || 0) >= (n || 1);
  G.flag = (k, v) => { if (v === undefined) return G.S.flags[k]; G.S.flags[k] = v; return v; };
  G.passTime = function (mins) { advance(mins, true); };
  G.sms = function (from, text, quiet) {
    const S = G.S;
    S.sms.unshift({ from, text: G.fmt(text), day: S.day, t: S.t }); if (S.sms.length > 40) S.sms.pop();
    S.flags.unread = (S.flags.unread || 0) + 1;
    if (!quiet) { UI.toast('<b>' + UI.esc(G.nameOf(from) || from) + ':</b> ' + UI.esc(G.fmt(text)), 'phone', 'sms'); if (G.Audio) G.Audio.sfx('sms'); const b = UI.$('btnMenu'); b.classList.remove('buzz'); void b.offsetWidth; b.classList.add('buzz'); }
  };
  G.setQuest = function (id) { G.S.quest = id; G.refreshQuest(); };
  G.refreshQuest = function () { const q = G.S.quest && G.Data.QUESTS[G.S.quest]; UI.quest(q ? (typeof q === 'function' ? q(G.S) : q) : null); };

  // ---------- map loading ----------
  G.loadMap = function (id, spot, o) {
    o = o || {};
    const S = G.S, prev = game.map;
    game.ents.forEach((e) => e.remove()); game.ents = [];
    R.clearSprites();
    const M = Maps_build(id);
    game.map = M;
    R.setMap(M);
    let sx, sy, dir = o.dir;
    if (spot && typeof spot === 'object') { sx = spot.x; sy = spot.y; }
    else { const sp = M.spots[spot] || M.spots.entry || { x: 2, y: 2 }; sx = sp.x * 16 + 8; sy = sp.y * 16 + 13; dir = dir || sp.dir; }
    const p = new Person(S.look, sx, sy, { dir: dir || 'down', speed: 60 });
    p.isPlayer = true; p.solid = false;
    game.player = p; game.ents.push(p);
    R.cam.x = p.x; R.cam.y = p.y - 8;
    game.lastTile = Math.floor(p.x / 16) + ',' + Math.floor(p.y / 16);
    S.map = id;
    game.hooks.enter.forEach((h) => h(M, prev));
    if (!o.quiet && (!prev || prev.name !== M.name)) UI.banner(M.name, o.sub || (M.outdoor ? T.dowName(S.day) + ' · ' + T.clock(S.t) : ''));
    lastHintKey = null;
    return M;
  };
  function Maps_build(id) { return G.Maps.build(id, G.env(), G.ctx()); }
  // rebuild current map art in place (season/weather change), keep entities
  G.rebuildMap = function () {
    const old = game.map; if (!old) return;
    const M = Maps_build(old.id);
    // keep dynamic fields set by modules
    ['train', 'rideState'].forEach((k) => { if (old[k] !== undefined) M[k] = old[k]; });
    game.map = M; R.setMap(M);
    if (G.World) G.World.afterRebuild(M, old);
  };
  G.warp = async function (id, spot, o) {
    o = o || {};
    game.busy++;
    if (G.Audio && !o.silent) G.Audio.sfx(o.sfx || 'door');
    await UI.fade(true, 220);
    G.loadMap(id, spot, o);
    if (!o.noSave) G.save();
    await UI.fade(false, 220);
    game.busy--;
  };

  // ---------- time advance ----------
  function advance(mins, jump) {
    const S = G.S;
    const before = Math.floor(S.t / 60);
    S.t += mins;
    S.energy = G.clamp(S.energy - (mins / 60) * (jump ? 0 : 2.3) * (G.World ? G.World.drainMul() : 1), 0, 100);
    const after = Math.floor(S.t / 60);
    for (let h = before + 1; h <= after; h++) game.hooks.hour.forEach((fn) => fn(h, !!jump));
  }
  G.advance = advance;

  // ---------- interaction ----------
  function frontPoint(p, d) { const v = DV[p.dir]; return { x: p.x + v[0] * (d || 12), y: p.y - 4 + v[1] * (d || 12) }; }
  function findTarget() {
    const p = game.player, f = frontPoint(p, 11);
    let best = null, bd = 18;
    for (const e of game.ents) {
      if (e === p || e.dead || !e.interact) continue;
      const d = Math.hypot(e.x - f.x, e.y - 4 - f.y);
      if (d < bd) { bd = d; best = e; }
    }
    if (best) return { ent: best };
    const M = game.map;
    for (const dist of [10, 18]) {
      const q = frontPoint(p, dist), tx = Math.floor(q.x / 16), ty = Math.floor(q.y / 16);
      const o = M.objs[tx + ',' + ty];
      if (o) return { obj: o, tx, ty };
    }
    return null;
  }
  let lastHintKey = null;
  function updateHint() {
    if (game.busy || UI.modal) { if (lastHintKey !== 'none') { UI.hint(null); lastHintKey = 'none'; } return; }
    const t = findTarget();
    let label = null;
    if (t && t.ent) label = t.ent.label || 'Talk';
    else if (t && t.obj) { const o = t.obj; if (o.type === 'prop' && !(G.Maps.PROP_TEXT[o.kind])) label = null; else label = typeof G.objLabels[o.type] === 'function' ? G.objLabels[o.type](o) : G.objLabels[o.type] || 'Check'; }
    if (game.aLabel) { const l2 = game.aLabel(); if (l2) label = l2; }
    if (label !== lastHintKey) { UI.hint(label); lastHintKey = label; }
  }
  async function interact() {
    if (game.aAction && game.aAction()) return;
    const t = findTarget();
    if (!t) return;
    if (t.ent) { const e = t.ent; G.run(async () => { if (e.faceTo && !e.noFace) e.faceTo(game.player.x, game.player.y); await e.interact(e); }); return; }
    const o = t.obj;
    const h = G.objHandlers[o.type];
    if (h) G.run(() => h(o, t.tx, t.ty));
  }
  G.objHandlers.sign = async (o) => { await G.narr(o.text); };
  G.objHandlers.look = async (o) => { await G.say({ name: o.title }, o.text); };
  G.objHandlers.door = async (o) => { await G.narr(o.text || 'Locked.'); };
  G.objHandlers.prop = async (o) => { const tx = G.Maps.PROP_TEXT[o.kind]; if (tx) await G.narr(G.pick(tx)); };

  function checkWarp() {
    const p = game.player, M = game.map;
    const tx = Math.floor(p.x / 16), ty = Math.floor((p.y - 2) / 16), key = tx + ',' + ty;
    if (key === game.lastTile) return;
    const prevTile = game.lastTile; game.lastTile = key;
    const w = M.warps[key];
    if (w) {
      if (w.action) {
        const [a, arg] = w.action.split(':');
        G.run(async () => {
          p.moving = false; p.pose();
          if (G.actions[a]) await G.actions[a](arg, w);
          // step back out
          if (game.map === M) { p.y = (ty + 1) * 16 + 12; p.x = tx * 16 + 8; p.face('down'); p.sync(); game.lastTile = tx + ',' + (ty + 1); }
        });
      } else if (w.tp) {
        // stairs within one map (station mezzanine <-> platforms)
        game.auto = null; game.busy++; p.moving = false; p.pose();
        if (G.Audio) G.Audio.sfx('stairs');
        UI.fade(true, 130).then(() => {
          if (game.map === M) { p.x = w.tp.x * 16 + 8; p.y = w.tp.y * 16 + 12; p.face(w.tp.dir || 'down'); p.sync(); game.lastTile = w.tp.x + ',' + w.tp.y; R.cam.x = p.x; R.cam.y = p.y - 8; }
          game.busy--; UI.fade(false, 130);
        });
        return;
      } else if (w.map) {
        if (G.warpGuard && G.warpGuard(w, M) === false) { return; }
        G.warp(w.map, w.spot, { sfx: w.exit || M.key === 'station' || w.map.indexOf('station') === 0 ? 'stairs' : 'door' });
      }
    }
    if (game.onTile) game.onTile(tx, ty, prevTile);
  }
  G.bounce = function (dir) { // push player back one tile in direction
    const p = game.player, v = DV[dir];
    p.x += v[0] * 12; p.y += v[1] * 12; p.sync(); game.lastTile = Math.floor(p.x / 16) + ',' + Math.floor((p.y - 2) / 16);
  };

  // ---------- tap to walk / tap to use ----------
  // Tap a spot to walk there; tap a person, counter, door or object to walk up and use it.
  function tilePath(sx, sy, goal) { // BFS over tiles; goal(x, y) -> true when reached
    const M = game.map, W = M.w, H = M.h, prev = new Int32Array(W * H).fill(-1), q = [sx + sy * W];
    prev[q[0]] = q[0];
    for (let qi = 0; qi < q.length; qi++) {
      const c = q[qi], x = c % W, y = (c / W) | 0;
      if (goal(x, y)) { const out = []; let k = c; while (k !== q[0]) { out.unshift([k % W, (k / W) | 0]); k = prev[k]; } return out; }
      for (const d of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const nx = x + d[0], ny = y + d[1]; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const n = nx + ny * W; if (prev[n] >= 0 || M.isSolid(nx, ny)) continue; prev[n] = c; q.push(n); }
    }
    return null;
  }
  G.tilePath = tilePath;
  G.autoWalk = function (path, then, face) { game.auto = { path: path || [], then, face, map: game.map, stuck: 0, lx: game.player.x, ly: game.player.y }; };
  function startAuto(tap) {
    const p = game.player, M = game.map, rect = R.canvas.getBoundingClientRect();
    const wx = (R.cam.rx !== undefined ? R.cam.rx : R.cam.x) - R.W / 2 + (tap.x - rect.left) / R.ps, wy = (R.cam.ry !== undefined ? R.cam.ry : R.cam.y) - R.H / 2 + (tap.y - rect.top) / R.ps;
    if (game.tapHook && game.tapHook(wx, wy)) return;
    const sx = Math.floor(p.x / 16), sy = Math.floor((p.y - 3) / 16);
    if (p.sitting) { if (game.onStand) game.onStand(); return; }
    // 1) a person / thing you can talk to
    let ent = null, bd = 15;
    for (const e of game.ents) { if (e === p || e.dead || !e.interact) continue; const d = Math.hypot(e.x - wx, e.y - 10 - wy); if (d < bd) { bd = d; ent = e; } }
    let tx = Math.floor(wx / 16), ty = Math.floor(wy / 16), use = false, fx, fy;
    if (ent) { tx = Math.floor(ent.x / 16); ty = Math.floor((ent.y - 3) / 16); use = true; fx = ent.x; fy = ent.y - 3; }
    else {
      // 2) an object: the tapped tile, or the one just below it (you tap the tall part of things)
      let ok = M.objs[tx + ',' + ty] ? ty : M.objs[tx + ',' + (ty + 1)] && M.isSolid(tx, ty) ? ty + 1 : null;
      if (ok !== null) { ty = ok; use = true; fx = tx * 16 + 8; fy = ty * 16 + 8; }
    }
    let path;
    if (use) {
      // counters: also allow reaching across one solid tile (customer side / staff side)
      path = tilePath(sx, sy, (x, y) => Math.abs(x - tx) + Math.abs(y - ty) === 1) || tilePath(sx, sy, (x, y) => (x === tx && Math.abs(y - ty) === 2 && M.isSolid(x, (y + ty) / 2)));
      if (Math.abs(sx - tx) + Math.abs(sy - ty) === 1) path = [];
    } else if (M.inb(tx, ty)) {
      if (M.isSolid(tx, ty) && !M.warps[tx + ',' + ty]) { // tapped a wall or building: a door right below?
        let found = false; for (let k = 1; k <= 3 && !found; k++) if (M.warps[tx + ',' + (ty + k)]) { ty += k; found = true; }
        if (!found) { // nearest walkable tile to the tap
          let best = null, bdist = 3.1; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const x = tx + i, y = ty + j; if (M.inb(x, y) && !M.isSolid(x, y)) { const d = Math.hypot(x * 16 + 8 - wx, y * 16 + 8 - wy) / 16; if (d < bdist) { bdist = d; best = [x, y]; } } }
          if (!best) return; tx = best[0]; ty = best[1];
        }
      }
      path = tilePath(sx, sy, (x, y) => x === tx && y === ty);
      if (path && M.warps[tx + ',' + ty]) path.final = 'warp';
    }
    if (!path) { if (G.Audio) G.Audio.sfx('nope'); return; }
    const obj = use && !ent ? M.objs[tx + ',' + ty] : null, otx = tx, oty = ty;
    const then = !use ? null : ent ? () => { if (ent.dead) return; G.run(async () => { if (ent.faceTo && !ent.noFace) ent.faceTo(p.x, p.y); await ent.interact(ent); }); } : () => { const h = G.objHandlers[obj.type]; if (h) G.run(() => h(obj, otx, oty)); };
    G.autoWalk(path, then, use ? { x: fx, y: fy } : null);
    if (G.World && G.World.spark) G.World.spark(use ? fx : tx * 16 + 8, use ? fy : ty * 16 + 10, use ? '#ffd060' : '#ffffff', 4);
  }
  function stepAuto(dt) {
    const a = game.auto, p = game.player;
    while (a.path.length) {
      const w = a.path[0], gx = w[0] * 16 + 8, gy = w[1] * 16 + 11, dx = gx - p.x, dy = gy - p.y, d = Math.hypot(dx, dy);
      const last = a.path.length === 1;
      if (d < (last && a.path.final !== 'warp' ? 2.2 : 4)) { a.path.shift(); continue; }
      // stuck detection (someone standing in the way, etc.)
      a.stuck += dt; if (a.stuck > 0.5) { if (Math.hypot(p.x - a.lx, p.y - a.ly) < 3) { a.tries = (a.tries || 0) + 1; if (a.tries > 3) { game.auto = null; return null; } } else a.tries = 0; a.stuck = 0; a.lx = p.x; a.ly = p.y; }
      return [dx / d, dy / d];
    }
    game.auto = null;
    if (a.face) { p.faceTo(a.face.x, a.face.y + 4); p.pose(); }
    if (a.then) a.then();
    return null;
  }

  // ---------- player update ----------
  G.walkSpeed = function () { const S = G.S; return 56 + Math.min(22, S.cred * 0.55) + (S.energy < 12 ? -16 : 0); };
  function updatePlayer(dt) {
    const p = game.player, S = G.S;
    p.tickEmote(dt);
    if (p.target) { p.stepTarget(dt); if (p.moving) p.animT += dt; p.pose(); p.sync(); return; }
    if (game.busy || UI.modal || p.frozen) { p.moving = false; p.pose(); p.sync(); I.cancelStick(); game.auto = null; return; }
    I.poll();
    let dx = I.dx, dy = I.dy;
    if (I.tap) { const tp = I.tap; I.tap = null; if (!p.sitting || true) startAuto(tp); }
    if (game.auto) {
      if (dx || dy || game.auto.map !== game.map) game.auto = null;
      else { const v = stepAuto(dt); if (v) { dx = v[0]; dy = v[1]; } }
    }
    if (p.sitting) { if (dx || dy) { if (game.onStand) game.onStand(); } else { p.pose(); p.sync(); return; } }
    const mv = Math.hypot(dx, dy);
    if (mv > 0.05) {
      let sp = G.walkSpeed() * (I.held.b ? 1.45 : 1) * (game.speedMul || 1);
      const nx = p.x + dx * sp * dt, ny = p.y + dy * sp * dt;
      let moved = false;
      if (boxFree(nx, p.y, p)) { p.x = nx; moved = true; }
      if (boxFree(p.x, ny, p)) { p.y = ny; moved = true; }
      // corner nudge: if blocked on main axis, slide toward open tile
      if (!moved) {
        if (Math.abs(dx) > Math.abs(dy)) { for (const s of [-1, 1]) if (boxFree(p.x + Math.sign(dx) * 2, p.y + s * 5, p)) { p.y += s * sp * dt * 0.7; break; } }
        else { for (const s of [-1, 1]) if (boxFree(p.x + s * 5, p.y + Math.sign(dy) * 2, p)) { p.x += s * sp * dt * 0.7; break; } }
      }
      p.dir = Math.abs(dx) > Math.abs(dy) * 1.05 ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
      p.moving = true; p.animT += dt * (I.held.b ? 1.4 : 1) * (sp / 60);
      if (moved) { S.stats.steps += dt; game.stepT = (game.stepT || 0) + dt; if (game.stepT > 0.32) { game.stepT = 0; if (G.Audio) G.Audio.sfx('step'); } }
      checkWarp();
    } else { p.moving = false; }
    p.pose(); p.sync();
    if (I.pressed('a')) interact();
    if (I.pressed('menu')) { if (G.Life) G.Life.phone(); }
    if (I.pressed('b')) { /* run is hold; tap does nothing */ }
  }

  // ---------- main loop ----------
  let last = 0, hudT = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    let dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    if (!G.S || !game.map || game.halt) { if (game.map) R.render(dt); return; }
    const S = G.S;
    if (!game.busy && !UI.modal && !game.timeStop) advance(dt * game.rate * (game.rateMul || 1));
    updatePlayer(dt);
    for (const e of game.ents) if (e !== game.player && !e.dead) { e.update(dt); if (!(e.x === e.x && e.y === e.y)) { if (e.home && e.home.x === e.home.x) { e.x = e.home.x; e.y = e.home.y; e.target = null; } else e.remove(); } }
    if (game.ents.some((e) => e.dead)) game.ents = game.ents.filter((e) => !e.dead);
    game.hooks.tick.forEach((fn) => fn(dt));
    const p = game.player;
    const bias = R.H > R.W ? R.H * 0.07 : 0;
    const tx = p.x + (game.camOff ? game.camOff.x : 0), ty = p.y - 10 + bias + (game.camOff ? game.camOff.y : 0);
    R.cam.x += (tx - R.cam.x) * Math.min(1, dt * 9); R.cam.y += (ty - R.cam.y) * Math.min(1, dt * 9);
    R.camBiasY = -bias;
    if (G.World) G.World.frame(dt);
    R.render(dt);
    hudT -= dt; if (hudT <= 0) { hudT = 0.2; UI.hud(S); updateHint(); }
  }
  G.start = function () { requestAnimationFrame((t) => { last = t; frame(t); }); };

  I.onPress = function (k) {
    if (G.Audio) G.Audio.unlock();
    if (UI.key(k)) { I.flush(); return; }
  };
})();
