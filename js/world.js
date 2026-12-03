// World simulation: weather, lighting, fx overlay, pedestrians, traffic, critters, NPC presence.
(function () {
  'use strict';
  const R = G.R, T = G.Time, Art = G.Art, game = G.game, UI = G.UI;
  const W = (G.World = {});
  const Wx = (G.Weather = {});

  // ---------- weather ----------
  const TABLE = {
    spring: [['clear', 0.46], ['cloudy', 0.2], ['rain', 0.27], ['storm', 0.04], ['fog', 0.03]],
    summer: [['clear', 0.46], ['cloudy', 0.12], ['rain', 0.12], ['storm', 0.12], ['heat', 0.18]],
    fall: [['clear', 0.46], ['cloudy', 0.24], ['rain', 0.22], ['storm', 0.03], ['fog', 0.05]],
    winter: [['clear', 0.36], ['cloudy', 0.26], ['snow', 0.24], ['blizzard', 0.05], ['rain', 0.09]],
  };
  // scripted days (absolute day within year)
  const SCRIPT = { 0: 'clear', 1: 'clear', 2: 'rain', 5: 'clear', 6: 'clear', 12: 'clear', 13: 'clear', 45: 'cloudy', 62: 'cloudy', 14: 'heat', 15: 'heat', 17: 'clear', 16: 'storm', 23: 'heat', 41: 'clear', 48: 'clear', 51: 'snow', 54: 'clear', 55: 'clear', 56: 'clear', 58: 'blizzard', 59: 'clear', 66: 'snow', 77: 'rain', 83: 'clear' };
  Wx.roll = function (day) {
    const season = T.season(day), yd = day % 84;
    let type = SCRIPT[yd];
    if (!type) { let r = Math.random(); for (const [k, p] of TABLE[season]) { if ((r -= p) <= 0) { type = k; break; } } type = type || 'clear'; }
    let from = 0, to = 1560;
    if (type === 'rain' || type === 'storm' || type === 'snow') {
      const pat = yd === 2 ? 1 : Math.floor(Math.random() * 4);
      if (pat === 0) { from = 0; to = 1560; } else if (pat === 1) { from = 13 * 60 + G.irand(0, 120); to = from + G.irand(180, 420); } else if (pat === 2) { from = 0; to = 11 * 60 + G.irand(0, 180); } else { from = 17 * 60 + G.irand(0, 120); to = 1560; }
      if (type === 'storm') { from = Math.max(from, 14 * 60); to = Math.min(to, from + 300); }
    }
    return { type, from, to };
  };
  Wx.precipType = (t) => t === 'rain' || t === 'storm' || t === 'snow' || t === 'blizzard';
  Wx.current = function () {
    const S = G.S, w = S.weather;
    if (!w) return 'clear';
    if (Wx.precipType(w.type)) return S.t >= w.from && S.t <= w.to ? w.type : 'cloudy';
    return w.type;
  };
  Wx.precip = () => Wx.precipType(Wx.current());
  Wx.desc = function (w) {
    const names = { clear: 'Clear', cloudy: 'Cloudy', rain: 'Rain', storm: 'Thunderstorms', heat: 'Heat advisory', snow: 'Snow', blizzard: 'BLIZZARD WARNING', fog: 'Fog' };
    let s = names[w.type] || w.type;
    if (Wx.precipType(w.type) && !(w.from <= 360 && w.to >= 1500)) s += w.from <= 360 ? ' until ' + T.clock(w.to) : ' from ' + T.clock(w.from);
    return s;
  };
  Wx.temp = function (S) {
    const base = { spring: 62, summer: 84, fall: 58, winter: 31 }[T.season(S.day)];
    const w = S.weather.type;
    return base + (w === 'heat' ? 14 : w === 'blizzard' ? -12 : w === 'snow' ? -5 : w === 'rain' ? -4 : 0) + ((S.day * 7) % 5) - 2;
  };
  W.drainMul = function () {
    const S = G.S, M = game.map; if (!M || !M.outdoor) return 1;
    const c = Wx.current();
    let m = 1;
    if (c === 'heat') m += 0.7;
    if (T.season(S.day) === 'winter' && !S.inv.coat) m += 0.8;
    if ((c === 'rain' || c === 'storm') && !S.inv.umbrella) m += 0.5;
    if (c === 'blizzard') m += 0.6;
    return m;
  };

  // ---------- fx overlay (weather particles etc.) ----------
  const drops = [], flakes = [], drift = [], puffs = [], sparks = [];
  let lightning = 0, lightningT = 6;
  W.fireworks = 0; // intensity
  function fxFrame(dt) {
    const c = R.fxCtx, w = R.W, h = R.H;
    c.clearRect(0, 0, w, h);
    const M = game.map; if (!M) return;
    const S = G.S, cur = Wx.current(), out = M.outdoor;
    const camx = R.cam.rx - w / 2, camy = R.cam.ry - h / 2;
    // steam puffs (world space)
    if (out && M.steam) {
      M.steam.forEach(([tx, ty], i) => { if (Math.random() < dt * 5) puffs.push({ x: tx * 16 + 8 + (Math.random() - 0.5) * 6, y: ty * 16 + 8, vx: (Math.random() - 0.3) * 6, vy: -14 - Math.random() * 10, life: 1.6 + Math.random(), r: 2 + Math.random() * 2 }); });
    }
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i]; p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += dt * 2.5;
      if (p.life <= 0) { puffs.splice(i, 1); continue; }
      c.fillStyle = 'rgba(240,240,248,' + Math.min(0.5, p.life * 0.35).toFixed(2) + ')';
      const r = p.r | 0; c.fillRect(Math.round(p.x - camx) - r, Math.round(p.y - camy) - r, r * 2, r * 2);
    }
    if (out) {
      if (cur === 'rain' || cur === 'storm') {
        const n = cur === 'storm' ? 150 : 80;
        while (drops.length < n) drops.push({ x: Math.random() * (w + 60), y: Math.random() * h, s: 260 + Math.random() * 120 });
        if (drops.length > n) drops.length = n;
        c.fillStyle = 'rgba(190,210,245,0.55)';
        for (const d of drops) {
          d.y += d.s * dt; d.x -= d.s * 0.28 * dt;
          if (d.y > h) { d.y = -8; d.x = Math.random() * (w + 60); if (Math.random() < 0.25) sparks.push({ x: d.x - h * 0.2, y: h * Math.random(), life: 0.15, col: 'rgba(200,220,255,0.6)', splash: 1 }); }
          const x = d.x | 0, y = d.y | 0; c.fillRect(x, y, 1, 3); c.fillRect(x - 1, y + 3, 1, 3);
        }
        if (cur === 'storm') { lightningT -= dt; if (lightningT <= 0) { lightningT = 4 + Math.random() * 9; lightning = 1; if (G.Audio) G.Audio.sfx('thunder'); } }
      } else drops.length = 0;
      if (cur === 'snow' || cur === 'blizzard') {
        const n = cur === 'blizzard' ? 260 : 90;
        while (flakes.length < n) flakes.push({ x: Math.random() * w, y: Math.random() * h, s: 18 + Math.random() * 26, ph: Math.random() * 6 });
        if (flakes.length > n) flakes.length = n;
        const wind = cur === 'blizzard' ? -70 : -6;
        c.fillStyle = '#ffffff';
        for (const f of flakes) {
          f.y += f.s * dt * (cur === 'blizzard' ? 1.8 : 1); f.ph += dt * 2; f.x += (Math.sin(f.ph) * 8 + wind) * dt;
          if (f.y > h) { f.y = -2; f.x = Math.random() * w; } if (f.x < -2) f.x += w + 2;
          c.fillRect(f.x | 0, f.y | 0, f.s > 34 ? 2 : 1, f.s > 34 ? 2 : 1);
        }
        if (cur === 'blizzard') { c.fillStyle = 'rgba(235,240,250,0.28)'; c.fillRect(0, 0, w, h); }
      } else flakes.length = 0;
      if (cur === 'fog') { c.fillStyle = 'rgba(215,220,230,0.3)'; c.fillRect(0, 0, w, h); for (let i = 0; i < 5; i++) { const fx = ((performance.now() / 90 + i * 97) % (w + 120)) - 60; c.fillStyle = 'rgba(235,238,245,0.12)'; c.fillRect(fx | 0, (i * 83) % h, 90, 22); } }
      // seasonal drifters: leaves / petals
      const season = T.season(S.day);
      const want = !Wx.precip() && (season === 'fall' ? 10 : season === 'spring' ? 7 : 0);
      while (drift.length < want) drift.push({ x: Math.random() * w, y: Math.random() * h, vx: -10 - Math.random() * 14, vy: 8 + Math.random() * 10, ph: Math.random() * 6, col: season === 'fall' ? G.pick(['#e08a2c', '#d6552a', '#f0c040']) : G.pick(['#f6b7d2', '#fbd3e4', '#ffffff']) });
      if (drift.length > want) drift.length = want;
      for (const l of drift) { l.ph += dt * 3; l.x += (l.vx + Math.sin(l.ph) * 12) * dt; l.y += l.vy * dt; if (l.y > h || l.x < -3) { l.y = Math.random() < 0.5 ? -2 : Math.random() * h; l.x = l.y < 0 ? Math.random() * w : w + 2; } c.fillStyle = l.col; c.fillRect(l.x | 0, l.y | 0, 2, 1); c.fillRect((l.x | 0) + (Math.sin(l.ph) > 0 ? 1 : 0), (l.y | 0) + 1, 1, 1); }
      // fireflies on summer nights in parks
      if (season === 'summer' && T.isNight(S) && (M.key === 'uptown' || M.key === 'union')) {
        for (let i = 0; i < 10; i++) { const t = performance.now() / 1000 + i * 1.7; if (Math.sin(t * 1.3 + i) > 0.2) { c.fillStyle = 'rgba(220,255,120,0.9)'; c.fillRect(((Math.sin(t * 0.31 + i * 2.1) * 0.5 + 0.5) * w) | 0, ((Math.cos(t * 0.23 + i * 1.3) * 0.5 + 0.5) * h) | 0, 1, 1); } }
      }
    } else { drops.length = 0; flakes.length = 0; drift.length = 0; }
    // fireworks
    if (W.fireworks > 0 && out) {
      if (Math.random() < dt * 1.6 * W.fireworks) {
        const fx = w * (0.15 + Math.random() * 0.7), fy = h * (0.12 + Math.random() * 0.3), col = G.pick(['#ff6a8a', '#ffd060', '#7dd0ff', '#9aff9a', '#ffffff', '#d09aff']);
        const n = 26 + (Math.random() * 20 | 0);
        for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, sp = 26 + Math.random() * 22; sparks.push({ x: fx, y: fy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1.1 + Math.random() * 0.5, col, grav: 14 }); }
        R.fx.flash = Math.max(R.fx.flash, 0.1); if (G.Audio) G.Audio.sfx('boom');
      }
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]; s.life -= dt;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      if (s.splash) { c.fillStyle = s.col; c.fillRect(s.x | 0, s.y | 0, 3, 1); continue; }
      s.x += s.vx * dt; s.y += s.vy * dt; s.vy += (s.grav || 0) * dt; s.vx *= 0.985;
      c.fillStyle = s.col; c.globalAlpha = Math.min(1, s.life * 1.5); c.fillRect(s.x | 0, s.y | 0, s.big ? 2 : 1, s.big ? 2 : 1); c.globalAlpha = 1;
    }
    if (W.overlay) W.overlay(c, w, h, dt);
  }
  W.spark = function (wx, wy, col, n) {
    const sx = wx - (R.cam.rx - R.W / 2), sy = wy - (R.cam.ry - R.H / 2);
    for (let i = 0; i < (n || 8); i++) { const a = Math.random() * 6.283, sp = 10 + Math.random() * 25; sparks.push({ x: sx, y: sy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 10, life: 0.5 + Math.random() * 0.4, col: col || '#ffd060', grav: 40, big: Math.random() < 0.4 }); }
  };

  // ---------- lighting ----------
  function lightFrame(dt) {
    const S = G.S, M = game.map, season = T.season(S.day);
    const L = T.light(S.t, season);
    let amb = L.amb.slice(), night = L.night;
    const cur = Wx.current();
    R.fx.heat = 0; R.fx.cloud = 0; R.fx.sat = 1; R.fx.tint = [1, 1, 1];
    R.lights.length = 0;
    if (M.outdoor) {
      const mul = { cloudy: [0.9, 0.92, 0.97], rain: [0.76, 0.8, 0.9], storm: [0.6, 0.64, 0.78], fog: [0.88, 0.9, 0.94], snow: [0.9, 0.93, 1.0], blizzard: [0.82, 0.86, 0.96], heat: [1.04, 1.0, 0.9], clear: [1, 1, 1] }[cur];
      amb = [amb[0] * mul[0], amb[1] * mul[1], amb[2] * mul[2]];
      if (cur === 'rain' || cur === 'storm' || cur === 'fog') { night = Math.max(night, cur === 'storm' ? 0.5 : 0.25); R.fx.sat = 0.85; }
      if (cur === 'heat' && night < 0.5) R.fx.heat = 1.3;
      if (cur === 'clear' && night < 0.3) R.fx.cloud = 1;
      if (S.snow >= 2 && night > 0.5) amb = [amb[0] + 0.06, amb[1] + 0.07, amb[2] + 0.08];
      R.fx.glow = G.clamp((night - 0.15) * 1.3, 0, 1);
      for (const l of M.lights) if (!l.night || night > 0.3) R.lights.push(l.night ? { x: l.x, y: l.y, r: l.r, col: l.col, i: l.i * G.clamp((night - 0.3) * 1.6, 0, 1) } : l);
      if (night > 0.4) { const p = game.player; R.lights.push({ x: p.x, y: p.y - 10, r: 34, col: [0.5, 0.5, 0.42], i: (night - 0.4) }); }
    } else {
      const d = M.dim === undefined ? 1 : M.dim;
      const k = 1 - night * 0.1;
      amb = [d * k, d * k * 0.99, d * (0.97 + night * 0.03)];
      R.fx.glow = 0.55;
      for (const l of M.lights) R.lights.push(l);
    }
    if (W.lightHook) amb = W.lightHook(amb, night) || amb;
    if (lightning > 0) { lightning -= dt * 2.2; R.fx.flash = Math.max(R.fx.flash, lightning > 0.7 ? 0.55 : lightning > 0.4 ? 0.1 : lightning > 0.25 ? 0.4 : 0); }
    R.fx.flash = Math.max(0, R.fx.flash - dt * 1.8);
    R.ambient = amb; W.night = night;
    if (W.extraLights) for (const l of W.extraLights) R.lights.push(l);
  }

  // ---------- pedestrians ----------
  const PED_LINES = {
    generic: ['...', 'Excuse me. EXCUSE me.', "Sorry, I don't have any cash.", "You're doing great, sweetie.", 'Walk faster or walk right.', 'Is this the line? What is this the line for?', "I've lived here eleven years and I still can't afford it.", '*on the phone* No. NO. Tell him the offer is the offer.', 'Have you seen a gray pigeon? He has my bagel.', "It's not the heat, it's the humidity.", 'My therapist says I should say hi to strangers. Hi. Okay. Bye.'],
    suit: ["Can't talk. Synergy.", 'I have a hard stop in four minutes.', "Let's circle back. Not you. I'm on a call.", 'I bill by the minute. This was a minute.'],
    tourist: ['Excuse me, which way is the Empire State Building?', 'We walked from Times Square! Everything is so TALL.', "Is this the subway to the Statue of Liberty?", 'We paid $28 for a pretzel. Is that normal?', 'Do people really live here? Like, on purpose?'],
    hip: ["My band's playing tonight. It's sort of a noise-folk thing.", 'I knew this neighborhood before the oat milk.', "I'm between apartments. And jobs. And haircuts.", "This used to be a mayonnaise store. I miss it.", "Have you been to that new place? It's a bar inside a laundromat inside a bar."],
    rain: ["I had an umbrella. Had.", 'My socks. My SOCKS.', 'Corner puddle is deeper than it looks. Ask me how I know.'],
    snow: ['First snow is magic. Third day is gray soup.', "Don't step off that curb. That's not a curb. That's a lake.", 'Snow day! Nobody tell my boss I have wifi.'],
    heat: ["It's a hundred degrees and the platform is a hundred and twenty.", 'I am one with the sidewalk. I am melting into the sidewalk.', 'My AC broke. I live at the movie theater now.'],
    night: ['Is the L running? Tell me the L is running.', 'One more drink. Then pizza. Then regret.', "It's 1 AM, do you know where your train is?"],
    coney: ['The ocean! In New York! Who knew!', "Don't feed the gulls. They've had enough. They've had MINE.", 'Nothing beats a hot dog you can taste the boardwalk in.'],
    uptown: ['I only come to this side of the park for the bagels.', "My dog has a therapist. She's very good.", 'Did you know the museum is pay-what-you-wish for residents?'],
  };
  class Ped extends G.Person {
    constructor(spec, tx, ty, flavor) {
      super(spec, tx * 16 + 8, ty * 16 + 12, { speed: 26 + Math.random() * 18, solid: false });
      this.flavor = flavor; this.tx = tx; this.ty = ty; this.pdir = G.pick(['up', 'down', 'left', 'right']); this.wait = 0; this.ped = true;
      this.label = 'Talk';
      this.interact = async () => {
        const cur = Wx.current(), S = G.S;
        let pool = PED_LINES.generic.concat(PED_LINES[flavor] || []);
        if (cur === 'rain' || cur === 'storm') pool = pool.concat(PED_LINES.rain, PED_LINES.rain);
        if (cur === 'snow' || cur === 'blizzard') pool = pool.concat(PED_LINES.snow, PED_LINES.snow);
        if (cur === 'heat') pool = pool.concat(PED_LINES.heat, PED_LINES.heat);
        if (T.isNight(S)) pool = pool.concat(PED_LINES.night);
        if (game.map.key === 'coney') pool = pool.concat(PED_LINES.coney); if (game.map.key === 'uptown') pool = pool.concat(PED_LINES.uptown);
        this.frozen = true;
        await G.say({ name: flavor === 'tourist' ? 'Tourist' : flavor === 'suit' ? 'Commuter' : 'New Yorker', spec: this.spec }, G.pick(pool));
        this.frozen = false;
        if (G.Events) G.Events.pedTalk(this);
      };
      if (Wx.precip() && Math.random() < 0.6) this.umb = new R.Sprite(umbrellaSprite(G.pick(['#2a2238', '#3a3a48', '#d8473d', '#3d6fd8', '#f0c43c'])), 18, 9, { oy: -22, zb: 0.04 });
    }
    remove() { super.remove(); if (this.umb) this.umb.remove(); }
    update(dt) {
      this.tickEmote(dt);
      const M = game.map, p = game.player;
      if (this.frozen || game.busy) { this.moving = false; this.pose(); this.sync(); this.syncUmb(); return; }
      if (this.wait > 0) { this.wait -= dt; this.moving = false; this.pose(); this.sync(); this.syncUmb(); return; }
      // target = center of next tile
      if (!this.goal) {
        const opts = [];
        const rev = { up: 'down', down: 'up', left: 'right', right: 'left' }[this.pdir];
        for (const d of ['up', 'down', 'left', 'right']) { const v = G.DV[d]; if (M.isWalk(this.tx + v[0], this.ty + v[1])) opts.push(d); }
        const fwd = opts.includes(this.pdir);
        let nd;
        if (fwd && Math.random() < 0.9) nd = this.pdir;
        else { const o2 = opts.filter((d) => d !== rev); nd = o2.length ? G.pick(o2) : opts.length ? opts[0] : null; }
        if (!nd) { // leaving the map edge or stuck
          const v = G.DV[this.pdir];
          if (!M.inb(this.tx + v[0], this.ty + v[1])) { this.remove(); return; }
          this.pdir = rev; this.wait = 0.5; return;
        }
        this.pdir = nd; const v = G.DV[nd];
        this.goal = { tx: this.tx + v[0], ty: this.ty + v[1] };
      }
      const gx = this.goal.tx * 16 + 8, gy = this.goal.ty * 16 + 12;
      // yield to player
      if (Math.hypot(p.x - gx, p.y - gy) < 10 && Math.hypot(p.x - this.x, p.y - this.y) < 20) { this.wait = 0.4 + Math.random() * 0.4; this.goal = null; if (Math.random() < 0.3) this.pdir = G.pick(['up', 'down', 'left', 'right']); return; }
      const dx = gx - this.x, dy = gy - this.y, d = Math.hypot(dx, dy), st = this.speed * dt;
      if (d <= st) { this.x = gx; this.y = gy; this.tx = this.goal.tx; this.ty = this.goal.ty; this.goal = null; if (Math.random() < 0.01) this.wait = 1 + Math.random() * 3; }
      else { this.x += (dx / d) * st; this.y += (dy / d) * st; }
      this.dir = this.pdir; this.moving = true; this.animT += dt * (this.speed / 34);
      this.pose(); this.sync(); this.syncUmb();
    }
    syncUmb() { if (this.umb) { this.umb.x = this.x; this.umb.y = this.y; } }
  }
  const umbCache = {};
  function umbrellaSprite(col) {
    if (umbCache[col]) return umbCache[col];
    const cv = G.makeCanvas(18, 9), p = Art.painter(cv);
    for (let i = 0; i < 5; i++) p.r(8 - 2 - i * 1.6 | 0, 1 + i, (5 + i * 3.2) | 0, 1, i === 0 ? G.shade(col, 0.3) : col);
    p.r(1, 6, 16, 1, G.shade(col, -0.3)); p.r(9, 6, 1, 3, '#8a8a92');
    Art.outline(cv.getContext('2d'), 18, 9);
    return (umbCache[col] = cv);
  }
  W.umbrellaSprite = umbrellaSprite;

  function pedTarget() {
    const M = game.map, S = G.S, a = M.amb || {};
    if (!a.peds) return 0;
    const h = (S.t / 60) % 24;
    let f = h < 6 ? 0.15 : h < 8 ? 0.5 : h < 10 ? 1.2 : h < 17 ? 1 : h < 19.5 ? 1.3 : h < 23 ? 0.7 : 0.3;
    if (M.key === 'bushwick' && h >= 19) f += 0.4;
    if (M.key === 'midtown' && h >= 21) f *= 0.6;
    const c = Wx.current();
    if (c === 'rain') f *= 0.6; if (c === 'storm' || c === 'blizzard') f *= 0.25; if (c === 'snow') f *= 0.7; if (c === 'heat') f *= 0.75;
    if (T.weekend(S.day) && M.key === 'midtown') f *= 0.7;
    return Math.round(a.peds * f * (W.crowdMul || 1));
  }
  function spawnPed(edge) {
    const M = game.map, a = M.amb;
    for (let tries = 0; tries < 30; tries++) {
      let tx, ty;
      if (edge) { const side = Math.floor(Math.random() * 4); tx = side === 0 ? 0 : side === 1 ? M.w - 1 : G.irand(0, M.w - 1); ty = side === 2 ? 0 : side === 3 ? M.h - 1 : G.irand(0, M.h - 1); }
      else { tx = G.irand(0, M.w - 1); ty = G.irand(0, M.h - 1); }
      if (!M.isWalk(tx, ty)) continue;
      if (Math.hypot(tx * 16 - game.player.x, ty * 16 - game.player.y) < 40) continue;
      const fl = G.pick(a.flavors || [null]);
      let spec = Art.randomPerson(Math.random, fl);
      if (W.pedSpec) spec = W.pedSpec(spec) || spec;
      const e = new Ped(spec, tx, ty, fl);
      if (edge) e.pdir = tx === 0 ? 'right' : tx === M.w - 1 ? 'left' : ty === 0 ? 'down' : 'up';
      G.addEnt(e);
      return e;
    }
    return null;
  }

  // ---------- traffic ----------
  const flipV = {};
  function vehUp(cv) { if (flipV[cv.width + '_' + cv.id]) return flipV[cv.width + '_' + cv.id]; const c = G.makeCanvas(cv.width, cv.height), x = c.getContext('2d'); x.translate(0, cv.height); x.scale(1, -1); x.drawImage(cv, 0, 0); return c; }
  const upCache = new Map();
  class Car extends G.Ent {
    constructor(lane, pos) {
      super(0, 0);
      const a = game.map.amb || {};
      const r = Math.random();
      let kind = r < (a.taxi || 0.3) ? 'taxi' : r < 0.9 ? G.pick(['car', 'car', 'suv', 'van']) : lane.horiz ? G.pick(['bus', 'truck']) : 'car';
      const col = kind === 'taxi' ? undefined : G.pick(['#d8473d', '#3d6fd8', '#f4f1e8', '#2a2238', '#5a5d6a', '#3fa652', '#8a8f9c', '#7d4a3a']);
      this.lane = lane; this.kind = kind;
      let cv;
      if (lane.horiz) { cv = Art.vehicle(kind, col); this.spr = new R.Sprite(cv, cv.width, cv.height, { oy: 5 }); this.spr.flip = lane.dir < 0; this.bw = cv.width / 2 + 5; this.bh = 9; this.len = cv.width; }
      else { cv = Art.vehicleV(kind === 'taxi' ? 'taxi' : 'car', col); if (lane.dir < 0) { let u = upCache.get(cv); if (!u) { u = vehUp(cv); upCache.set(cv, u); } cv = u; } this.spr = new R.Sprite(cv, cv.width, cv.height, { oy: 12 }); this.bw = 13; this.bh = 17; this.len = cv.height; }
      this.speed = 62 + Math.random() * 30; this.v = this.speed; this.solid = true; this.pos = pos; this.honkT = 0; this.stopT = 0;
      this.place();
    }
    place() { if (this.lane.horiz) { this.x = this.pos; this.y = this.lane.pos + 8; } else { this.x = this.lane.pos; this.y = this.pos; } this.sync(); }
    update(dt) {
      const ln = this.lane, p = game.player;
      // obstacle ahead?
      let blocked = false;
      const ahead = this.len / 2 + 20;
      const px = ln.horiz ? p.x : p.y, py = ln.horiz ? p.y : p.x, mypos = this.pos, lat = ln.horiz ? this.y - 6 : this.x;
      const dAhead = (px - mypos) * ln.dir;
      if (dAhead > -4 && dAhead < ahead && Math.abs(py - lat) < 13) blocked = 'player';
      if (!blocked) for (const e of game.ents) { if (e === this || e.lane !== ln || e.dead) continue; const d2 = (e.pos - mypos) * ln.dir; if (d2 > 0 && d2 < this.len / 2 + e.len / 2 + 10) { blocked = 'car'; break; } }
      if (!blocked && W.carStop && W.carStop(this)) blocked = 'event';
      if (blocked) {
        this.v = Math.max(0, this.v - 400 * dt); this.stopT += dt;
        if (blocked === 'player' && this.stopT > 0.9 && this.honkT <= 0) { this.honkT = 3.5; if (G.Audio) G.Audio.sfx('honk'); this.emote('anger', 1.2); if (G.Events) G.Events.honked(this); }
      } else { this.v = Math.min(this.speed, this.v + 120 * dt); this.stopT = 0; }
      this.honkT -= dt; this.tickEmote(dt);
      this.pos += this.v * ln.dir * dt;
      if (this.pos < -40 || this.pos > ln.len + 40) { this.remove(); return; }
      this.place();
      if (W.night > 0.5) { const hx = ln.horiz ? this.x + ln.dir * (this.len / 2 + 8) : this.x, hy = ln.horiz ? this.y - 4 : this.y - 12 + ln.dir * (this.len / 2 + 6); R.lights.push({ x: hx, y: hy, r: 26, col: [1, 0.95, 0.7], i: 0.55 }); }
    }
  }
  let carT = 0;
  function trafficFrame(dt) {
    const M = game.map, a = M.amb || {};
    if (!M.lanes.length || !a.cars) return;
    carT -= dt;
    if (carT > 0) return;
    const S = G.S, h = (S.t / 60) % 24;
    let rate = a.cars * (h < 6 ? 0.25 : h < 10 ? 1.1 : h < 20 ? 1 : 0.55);
    const c = Wx.current(); if (c === 'blizzard') rate *= 0.08; if (c === 'snow') rate *= 0.5;
    if (W.noCars) rate = 0;
    carT = (1.3 + Math.random() * 2.2) / Math.max(0.05, rate) / Math.max(1, M.lanes.length / 4);
    if (rate <= 0) return;
    const ln = G.pick(M.lanes);
    const start = ln.dir > 0 ? -30 : ln.len + 30;
    for (const e of game.ents) if (e.lane === ln && Math.abs(e.pos - start) < 70) return;
    G.addEnt(new Car(ln, start));
  }
  function seedTraffic() {
    const M = game.map, a = M.amb || {};
    if (!M.lanes.length || !a.cars || W.noCars) return;
    M.lanes.forEach((ln) => { const n = Math.random() < a.cars * 0.8 ? 1 + (Math.random() < 0.3 ? 1 : 0) : 0; for (let i = 0; i < n; i++) { const pos = (0.15 + 0.7 * Math.random()) * ln.len; let ok = true; for (const e of game.ents) if (e.lane === ln && Math.abs(e.pos - pos) < 80) ok = false; if (Math.abs((ln.horiz ? game.player.x : game.player.y) - pos) < 60) ok = false; if (ok) G.addEnt(new Car(ln, pos)); } });
  }

  // ---------- critters ----------
  class Pigeon extends G.Ent {
    constructor(x, y) { super(x, y); this.spr = new R.Sprite(Art.pigeonSheet(), 12, 10, { oy: 1 }); this.t = Math.random() * 3; this.state = 'idle'; this.h = 10; this.spr.flip = Math.random() < 0.5; this.home = { x, y }; }
    update(dt) {
      const p = game.player; this.t -= dt;
      if (this.state === 'idle') {
        if (this.t <= 0) { this.t = 0.3 + Math.random() * 2; this.peck = !this.peck && Math.random() < 0.6; if (!this.peck && Math.random() < 0.3) { this.x += (Math.random() - 0.5) * 6; this.spr.flip = Math.random() < 0.5; } }
        this.spr.frame(this.peck ? 1 : 0, 0);
        if (Math.hypot(p.x - this.x, p.y - this.y) < 24 || (W.scare && Math.hypot(W.scare.x - this.x, W.scare.y - this.y) < 60)) { this.state = 'fly'; this.t = 2.2; this.vx = (this.x - p.x) * 1.4 + (Math.random() - 0.5) * 50; this.vy = -50 - Math.random() * 30; if (G.Audio && Math.random() < 0.5) G.Audio.sfx('flap'); if (G.Events) G.Events.pigeon(); }
      } else if (this.state === 'fly') {
        this.x += this.vx * dt; this.spr.lift += 60 * dt; this.y += this.vy * dt * 0.4;
        this.spr.frame(2 + (Math.floor(this.t * 12) % 2), 0); this.spr.flip = this.vx > 0; this.spr.zb = 0.5;
        if (this.t <= 0) { this.state = 'away'; this.t = 12 + Math.random() * 20; this.spr.visible = false; }
      } else if (this.t <= 0) { this.state = 'idle'; this.x = this.home.x; this.y = this.home.y; this.spr.lift = 0; this.spr.zb = 0; this.spr.visible = true; if (Math.hypot(p.x - this.x, p.y - this.y) < 60) { this.state = 'away'; this.t = 6; this.spr.visible = false; } }
      this.sync();
    }
  }
  class Scurry extends G.Ent { // rat / squirrel running across
    constructor(x, y, dir, kind) { super(x, y); const pr = kind === 'pizzarat'; this.kind = kind; this.spr = kind === 'squirrel' ? new R.Sprite(Art.squirrelSheet(), 12, 12) : pr ? new R.Sprite(Art.pizzaRatSheet(), 20, 10) : new R.Sprite(Art.ratSheet(), 12, 8); this.vx = dir * (pr ? 22 : kind === 'squirrel' ? 50 : 70); this.spr.flip = dir > 0; this.t = 0; this.life = pr ? 14 : 5; this.h = 10; if (pr) { this.interact = async () => { await G.narr('The rat stops. It looks at you. It looks at the slice. It makes a decision, and the decision is: mine.'); }; this.label = 'Behold'; } }
    update(dt) { this.t += dt; this.pauseT = (this.pauseT || 0) - dt; if (this.kind === 'squirrel' && Math.random() < dt * 0.8) this.pauseT = 0.5; if (this.pauseT <= 0) this.x += this.vx * dt; this.spr.frame(Math.floor(this.t * 10) % 2, 0); if (this.t > this.life || G.tileSolid(this.x + Math.sign(this.vx) * 6, this.y - 2)) { if (this.t > 0.5) { this.remove(); return; } } this.sync(); }
  }
  W.Scurry = Scurry; W.Pigeon = Pigeon; W.Ped = Ped; W.Car = Car;
  class Dog extends G.Ent {
    constructor(spec, x, y, owner) { super(x, y); this.sheet = Art.dogSheet(spec); this.spr = new R.Sprite(this.sheet, 16, 16, { oy: 1 }); this.shadow = new R.Sprite(Art.shadowSprite(), 12, 5, { alpha: 0.25, flat: true }); this.owner = owner; this.dir = 'down'; this.t = 0; this.h = 16; this.lag = 16; }
    update(dt) {
      this.tickEmote(dt);
      const o = this.owner; this.t += dt;
      let tx = this.x, ty = this.y;
      if (this.dest) { tx = this.dest.x; ty = this.dest.y; }
      else if (o && !o.dead) { tx = o.x; ty = o.y; }
      const dx = tx - this.x, dy = ty - this.y, d = Math.hypot(dx, dy);
      const moving = d > (this.dest ? 2 : this.lag);
      if (moving) { const sp = Math.min(this.speed || 75, d * 4) * dt; this.x += (dx / d) * sp; this.y += (dy / d) * sp; this.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down'; }
      else if (this.dest && this.onArrive) { const f = this.onArrive; this.onArrive = null; f(); }
      this.spr.frame(moving ? Math.floor(this.t * 8) % 2 : 0, G.DIRS[this.dir]);
      this.sync();
    }
  }
  W.Dog = Dog;

  function findWalk(pred, tries) {
    const M = game.map;
    for (let i = 0; i < (tries || 40); i++) { const tx = G.irand(1, M.w - 2), ty = G.irand(1, M.h - 2); if (M.isWalk(tx, ty) && (!pred || pred(tx, ty))) return { tx, ty }; }
    return null;
  }
  W.findWalk = findWalk;

  // ---------- population ----------
  W.populate = function (M) {
    const S = G.S, a = M.amb || {};
    puffs.length = 0; sparks.length = 0;
    if (M.outdoor) {
      const n = pedTarget();
      for (let i = 0; i < n; i++) spawnPed(false);
      seedTraffic();
      const cur = Wx.current();
      if (!Wx.precip() || cur === 'snow') for (let i = 0; i < (a.pigeons || 0); i++) { const f = findWalk(); if (f) { const k = 1 + (Math.random() * 3 | 0); for (let j = 0; j < k; j++) G.addEnt(new Pigeon(f.tx * 16 + 4 + Math.random() * 14, f.ty * 16 + 6 + Math.random() * 8)); } }
      // dog walkers uptown
      if (a.dogs && !Wx.precip()) for (let i = 0; i < a.dogs; i++) { const e = spawnPed(false); if (e) { const d = new Dog({ col: G.pick(['#d8a85a', '#f4f1e8', '#5a3d28', '#2a2238', '#c98e62']), col2: G.pick(['#8a5a36', '#2a2238', '#f4f1e8']), big: Math.random() < 0.4, spot: Math.random() < 0.3, collar: G.pick(['#d8473d', '#3d6fd8', '#3fa652']) }, e.x + 8, e.y, e); G.addEnt(d); e.dogEnt = d; const rm = e.remove.bind(e); e.remove = () => { rm(); d.remove(); }; } }
      if (M.wheel) { // ferris wheel
        const wh = new G.Ent(M.wheel.x, M.wheel.y); wh.spr = new R.Sprite(Art.wheel(0), 104, 112, { zb: -0.02 }); wh.t = 0; wh.f = 0;
        wh.update = function (dt) { if (T.season(G.S.day) !== 'winter') { this.t += dt; const f = Math.floor(this.t * 3) % 8; if (f !== this.f) { this.f = f; this.spr.setCanvas(Art.wheel(f)); } } this.sync(); };
        wh.sync(); G.addEnt(wh);
      }
    }
    W.spawnNPCs();
  };
  W.spawnNPCs = function () {
    if (!G.People) return;
    const M = game.map;
    const present = {};
    game.ents.forEach((e) => { if (e.npc) present[e.npc] = e; });
    for (const id in G.People.defs) {
      const w = G.People.where(id);
      const here = w && w.map === M.id;
      const e = present[id];
      if (here && !e) {
        const def = G.People.defs[id];
        let sp = w.spot && (M.npcSpots[w.spot] || M.spots[w.spot]);
        if (!sp && w.x !== undefined) sp = { x: w.x, y: w.y };
        if (!sp) continue;
        let n;
        if (def.make) n = def.make(sp.x * 16 + 8, sp.y * 16 + 12);
        else n = new G.Person(def.spec, sp.x * 16 + 8, sp.y * 16 + 12, { dir: w.dir || 'down', wander: w.wander === undefined ? 0 : w.wander, speed: 26 });
        n.npc = id; n.where = w; n.label = def.label || 'Talk';
        if (w.sit) { n.sitting = true; n.pose(); }
        n.interact = () => G.People.talk(id, n);
        G.addEnt(n);
        if (def.onSpawn) def.onSpawn(n, w);
      } else if (!here && e) { if (Math.hypot(e.x - game.player.x, e.y - game.player.y) > 120 || !game.map.outdoor) e.remove(); }
    }
  };
  W.afterRebuild = function (M, old) { game.ents.forEach((e) => { if (e.refreshSheet) e.refreshSheet(); }); };

  let pedT = 0, animT = 0, animF = 0, ratT = 8;
  W.frame = function (dt) {
    const M = game.map; if (!M) return;
    lightFrame(dt);
    fxFrame(dt);
    if (M.outdoor) {
      trafficFrame(dt);
      pedT -= dt;
      if (pedT <= 0) { pedT = 1.5; let n = 0; for (const e of game.ents) if (e.ped) n++; if (n < pedTarget()) spawnPed(true); }
      // rats at night, squirrels by day
      ratT -= dt;
      if (ratT <= 0) {
        ratT = 9 + Math.random() * 16;
        const a = M.amb || {}, p = game.player;
        if (a.rats && W.night > 0.6 && Math.random() < 0.7) { const dir = Math.random() < 0.5 ? -1 : 1; const y = p.y + G.irand(-30, 30); if (!G.tileSolid(p.x - dir * 90, y)) { G.addEnt(new Scurry(p.x - dir * 90, y, dir, 'rat')); if (G.Events) G.Events.sawRat(); } }
        else if (a.squirrels && W.night < 0.4 && !Wx.precip()) { const f = findWalk((tx, ty) => Math.abs(tx * 16 - p.x) < 140 && Math.abs(ty * 16 - p.y) < 160); if (f) G.addEnt(new Scurry(f.tx * 16, f.ty * 16 + 10, Math.random() < 0.5 ? -1 : 1, 'squirrel')); }
      }
    }
    // animated tiles
    if (M.anim.length) {
      animT -= dt;
      if (animT <= 0) {
        animT = 0.45; animF = (animF + 1) % 4;
        for (const a of M.anim) {
          for (let j = 0; j < a.h; j++) for (let i = 0; i < a.w; i++) { const x = a.x + i, y = a.y + j; if (a.skip && x >= a.skip[0] && x <= a.skip[1] && y > a.y) continue; if (a.skip && x >= a.skip[0] && x <= a.skip[1]) continue; Art.tiles.water(M.L.base, x * 16, y * 16, x, y, M.env, animF); }
          if (a.foam) { for (let i = 0; i < a.w * 16; i += 2) { const o = Math.round(Math.sin(i * 0.11 + animF * 1.57) * 2 + Math.sin(i * 0.31) * 1.5); if (a.skip && i >= a.skip[0] * 16 && i < (a.skip[1] + 1) * 16) continue; M.L.base.r(a.x * 16 + i, a.y * 16 + 1 + o, 2, 2, '#e8f4ff'); M.L.base.r(a.x * 16 + i, a.y * 16 - 2 + o, 2, 3, G.Art.C.sand); } }
        }
        R.touch(M.base);
      }
    }
  };

  game.hooks.enter.push((M) => W.populate(M));
  game.hooks.hour.push((h, jump) => {
    const S = G.S;
    if (!game.map) return;
    // precip start/stop or snow accumulation => repaint outdoor map
    const env = G.env();
    if (Wx.current() === 'snow' || Wx.current() === 'blizzard') { const cap = Wx.current() === 'blizzard' ? 3 : 2; if (S.snow < cap) S.snow++; }
    const e2 = G.env();
    if (game.map.outdoor && (e2.wet !== game.map.env.wet || e2.snow !== game.map.env.snow) && !jump) G.rebuildMap();
    if (!jump && !game.busy) W.spawnNPCs();
  });
})();
