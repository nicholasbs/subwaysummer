// Map framework + the five neighborhoods.
(function () {
  'use strict';
  const Art = G.Art, C = Art.C, sh = G.shade;
  const Maps = (G.Maps = { defs: {} });

  class GameMap {
    constructor(id, w, h, env) {
      this.id = id; this.w = w; this.h = h; this.env = env;
      this.base = G.makeCanvas(w * 16, h * 16); this.over = G.makeCanvas(w * 16, h * 16); this.glow = G.makeCanvas(w * 16, h * 16);
      this.L = { base: Art.painter(this.base), over: Art.painter(this.over), glow: Art.painter(this.glow) };
      this.solid = new Uint8Array(w * h); this.walk = new Uint8Array(w * h);
      this.warps = {}; this.objs = {}; this.spots = {}; this.lights = []; this.lanes = []; this.anim = []; this.npcSpots = {};
      this.outdoor = false; this.name = id; this.amb = {};
    }
    inb(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
    isSolid(x, y) { return !this.inb(x, y) || this.solid[y * this.w + x] === 1; }
    setSolid(x, y, v) { if (this.inb(x, y)) this.solid[y * this.w + x] = v === undefined ? 1 : v; }
    solidRect(x, y, w, h, v) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.setSolid(x + i, y + j, v); }
    walkRect(x, y, w, h, v) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (this.inb(x + i, y + j)) this.walk[(y + j) * this.w + x + i] = v === undefined ? 1 : v; }
    isWalk(x, y) { return this.inb(x, y) && this.walk[y * this.w + x] === 1 && !this.solid[y * this.w + x]; }
    tiles(name, x, y, w, h, arg) {
      const fn = Art.tiles[name];
      for (let j = 0; j < (h || 1); j++) for (let i = 0; i < (w || 1); i++) fn(this.L.base, (x + i) * 16, (y + j) * 16, x + i, y + j, this.env, arg);
    }
    put(name, x, y, opt) {
      const o = Art.obj[name];
      o.draw(this.L, x * 16, y * 16, this.env, opt);
      if (!o.nosolid && !o.custom) this.solidRect(x, y, o.w, o.h);
      if (o.light) this.light(x * 16 + o.light.dx, y * 16 + o.light.dy, o.light.r, o.light.col, 1, true);
      if (PROP_TEXT[name] && !o.custom) for (let i = 0; i < o.w; i++) if (!this.objs[(x + i) + ',' + y]) this.objs[(x + i) + ',' + y] = { type: 'prop', kind: name };
    }
    furn(name, x, y, opt) {
      const o = Art.furn[name];
      o.draw(this.L, x * 16, y * 16, this.env, opt);
      if (!o.nosolid) this.solidRect(x, y, o.w, o.h);
    }
    obj(x, y, data, w, h) { for (let j = 0; j < (h || 1); j++) for (let i = 0; i < (w || 1); i++) this.objs[(x + i) + ',' + (y + j)] = data; }
    warp(x, y, data) { this.warps[x + ',' + y] = data; this.setSolid(x, y, 0); }
    spot(name, x, y, dir) { this.spots[name] = { x, y, dir: dir || 'down' }; }
    light(px, py, r, col, i, nightOnly) { this.lights.push({ x: px, y: py, r, col: col || [1, 0.85, 0.55], i: i === undefined ? 1 : i, night: nightOnly !== false }); }
    text(layer, cx, y, str, col, bg) { this.L[layer].ctext(cx, y, str, col, bg); }
    // building; returns door tile coords
    building(x, y, spec) {
      spec = Object.assign({ wT: 4, roofT: 3, faceT: 6 }, spec);
      Art.building(this.L, x, y, spec, this.env);
      this.solidRect(x, y, spec.wT, spec.roofT + spec.faceT);
      if (spec.door === null || spec.door === undefined) return null;
      const dx = x + spec.door, dy = y + spec.roofT + spec.faceT - 1;
      const key = spec.key || spec.to || spec.enter;
      if (spec.to) this.warp(dx, dy, { map: spec.to, spot: spec.toSpot || 'entry', need: spec.need });
      else if (spec.enter) this.warp(dx, dy, { action: spec.enter });
      else this.obj(dx, dy, { type: 'door', text: spec.locked || null, name: spec.name });
      if (key) this.spot('door_' + key, dx, dy + 1, 'down');
      if (spec.shop || spec.to) this.light(dx * 16 + 8, dy * 16 + 14, 44, [1, 0.82, 0.5], 0.7, true);
      return { x: dx, y: dy };
    }
    subway(x, y, station, lines) {
      this.put('subway', x, y, { lines });
      this.solidRect(x, y, 2, 1);
      this.warp(x, y + 1, { map: 'station:' + station, spot: 'stairs' });
      this.warp(x + 1, y + 1, { map: 'station:' + station, spot: 'stairs' });
      this.spot('subway_' + station, x, y + 2, 'down');
      this.light(x * 16 + 16, y * 16 + 8, 46, [0.6, 1, 0.7], 0.6, true);
    }
  }
  Maps.GameMap = GameMap;

  const PROP_TEXT = {
    hydrant: ['A fire hydrant. Come July, somebody will crack it open with a wrench.', 'Do not park here. Do not even think about parking here.'],
    trashcan: ['Overflowing. A pizza box balances on top like a crown.', 'It says "LITTER STOPS HERE." It does not.'],
    trashbags: ['Trash day. The bags will be here until they are not.', 'Something inside the bag rustles. You keep walking.'],
    mailbox: ['A blue mailbox with a sticker that says "NOPE."'],
    newsbox: ['Free weekly paper. Cover story: "Is Your Neighborhood Over?"'],
    bench: ['A bench. Somewhere, someone is eating lunch on one just like it, staring into the middle distance.'],
    bikerack: ['A bike, locked with three different locks. The front wheel is still gone.', 'A bike. Both wheels present. Suspicious.'],
    kiosk: ['A free WiFi kiosk. Someone is watching a full movie on it.'],
    chess: null, statue: ['A statue. A pigeon sits on its head with total confidence.'],
    planter: ['Someone waters these every morning. You have never seen them.'],
    cone: ['A traffic cone. It has been here longer than you have.'],
    trafficlight: ['The walk signal is more of a suggestion.'],
    signpost: null, fountain: null, lamp: null, tree: null, bush: null, cart: null, stall: null, fence: null, chainlink: null,
  };
  Maps.PROP_TEXT = PROP_TEXT;

  // street grid: sidewalks everywhere, roads, intersections, crosswalks, traffic lanes
  function cityGrid(M, cfg) {
    const env = M.env;
    M.tiles('sidewalk', 0, 0, M.w, M.h);
    M.walkRect(0, 0, M.w, M.h);
    const sts = cfg.streets || [], avs = cfg.avenues || [];
    sts.forEach((s) => Art.road(M.L.base, 0, s.y, M.w, s.h, true, env));
    avs.forEach((a) => Art.road(M.L.base, a.x, 0, a.w, M.h, false, env));
    sts.forEach((s) => avs.forEach((a) => {
      Art.intersection(M.L.base, a.x, s.y, a.w, s.h, env);
      Art.crosswalk(M.L.base, a.x - 2, s.y, 2, s.h, true, env); Art.crosswalk(M.L.base, a.x + a.w, s.y, 2, s.h, true, env);
      Art.crosswalk(M.L.base, a.x, s.y - 2, a.w, 2, false, env); Art.crosswalk(M.L.base, a.x, s.y + s.h, a.w, 2, false, env);
    }));
    sts.forEach((s) => { M.walkRect(0, s.y, M.w, s.h, 0); });
    avs.forEach((a) => { M.walkRect(a.x, 0, a.w, M.h, 0); });
    sts.forEach((s) => avs.forEach((a) => {
      M.walkRect(a.x - 2, s.y, 2, s.h); M.walkRect(a.x + a.w, s.y, 2, s.h); M.walkRect(a.x, s.y - 2, a.w, 2); M.walkRect(a.x, s.y + s.h, a.w, 2);
    }));
    // sidewalk rows directly beside avenues at crosswalk approach must be walk (already)
    M.road = new Uint8Array(M.w * M.h);
    sts.forEach((s) => { for (let j = 0; j < s.h; j++) for (let i = 0; i < M.w; i++) M.road[(s.y + j) * M.w + i] = 1; });
    avs.forEach((a) => { for (let j = 0; j < M.h; j++) for (let i = 0; i < a.w; i++) M.road[j * M.w + a.x + i] = 1; });
    sts.forEach((s) => {
      if (s.cars === false) return;
      const half = s.h / 2;
      M.lanes.push({ horiz: true, pos: (s.y + half / 2) * 16 + 2, dir: -1, len: M.w * 16 });
      M.lanes.push({ horiz: true, pos: (s.y + half + half / 2) * 16 + 2, dir: 1, len: M.w * 16 });
    });
    avs.forEach((a) => {
      if (a.cars === false) return;
      const half = a.w / 2;
      M.lanes.push({ horiz: false, pos: (a.x + half / 2) * 16, dir: 1, len: M.h * 16 });
      M.lanes.push({ horiz: false, pos: (a.x + half + half / 2) * 16, dir: -1, len: M.h * 16 });
    });
    M.grid = cfg;
  }
  function roofs(M, x, y, w, h, seed, col) { Art.roof(M.L, x * 16, y * 16, w * 16, h * 16, col || '#5d5560', seed || x * 7 + y, M.env); M.solidRect(x, y, w, h); }

  function define(id, name, outdoor, build, extra) { Maps.defs[id] = Object.assign({ id, name, outdoor, build }, extra || {}); }
  Maps.define = define;
  Maps.cityGrid = cityGrid;

  // build (or rebuild) a map. id may be "station:union" etc.
  Maps.build = function (id, env, ctx) {
    const [key, param] = id.split(':');
    const def = Maps.defs[key];
    if (!def) throw new Error('no map ' + id);
    const size = def.size(param, ctx);
    const M = new GameMap(id, size[0], size[1], def.outdoor ? env : Object.assign({}, env, { snow: 0, wet: 0 }));
    M.name = typeof def.name === 'function' ? def.name(param, ctx) : def.name;
    M.outdoor = !!def.outdoor; M.key = key; M.param = param; M.def = def;
    def.build(M, M.env, ctx || {}, param);
    return M;
  };

  const LINES = { A: '#2f55c8', C: '#2f55c8', F: '#ee7a1e', Q: '#f2c230', L: '#9aa0aa', G: '#6cbe45' };
  Maps.LINES = LINES;
  const bl = (s) => s.split('').map((l) => [l, LINES[l]]);

  // =============== MIDTOWN ===============
  define('midtown', 'Midtown', true, function (M, env, ctx) {
    cityGrid(M, { streets: [{ y: 12, h: 4, name: 'W 34 ST' }, { y: 31, h: 4, name: 'W 33 ST' }], avenues: [{ x: 13, w: 4, name: '7 AV' }, { x: 34, w: 4, name: '6 AV' }] });
    M.amb = { peds: 16, flavors: ['suit', 'suit', 'tourist', null, null], cars: 1.0, taxi: 0.6, pigeons: 5 };
    // Row A
    M.building(0, 0, { wT: 8, roofT: 3, faceT: 6, style: 'limestone', col: '#a9a59c', door: 4, to: 'penn', shop: { sign: 'PENN STATION', signBg: '#1f3a6a', signCol: '#f4f1e8', frontCol: '#77778a' }, seed: 11, roofCol: '#6c7080' });
    M.building(8, 0, { wT: 3, roofT: 3, faceT: 6, col: C.brickTan, door: 1, enter: 'shop:bagels', shop: { sign: 'BAGELS', signBg: '#7d4a3a', awning: '#3f6b4a', awning2: '#f4f1e8', striped: true }, seed: 12 });
    M.building(19, 0, { wT: 6, roofT: 1, faceT: 8, style: 'tower', col: '#5d8fb5', door: 2, to: 'office', name: 'LOOPR', seed: 13 });
    M.building(25, 0, { wT: 7, roofT: 2, faceT: 7, style: 'limestone', col: '#eceae4', door: 3, to: 'moma', shop: { sign: 'MoMA', signBg: '#1b1726', frontCol: '#d8d6d0', glow: '#fff4d0' }, seed: 14, roofCol: '#77778a' });
    M.building(40, 0, { wT: 6, roofT: 1, faceT: 8, style: 'tower', col: '#7a8fa8', door: 2, locked: 'A hotel lobby. $489 a night. You back away slowly.', name: 'HOTEL', seed: 15, scaffold: true });
    M.building(46, 0, { wT: 5, roofT: 3, faceT: 6, col: C.brickBrown, door: 2, enter: 'shop:copy', shop: { sign: 'COPY+PRINT', signBg: '#3d6fd8', awning: '#3d6fd8' }, seed: 16 });
    // Row B (faces 33rd)
    M.building(0, 19, { wT: 6, roofT: 3, faceT: 6, col: C.brick, door: 2, enter: 'shop:slice', shop: { sign: 'DOLLAR SLICE*', signBg: '#d8473d', signCol: '#f0c43c', neon: '#ffd060' }, seed: 21, billboard: { bg: '#d8473d', t1: 'BROADWAY', t2: 'CATS? AGAIN', fg: '#f0c43c' } });
    M.building(6, 19, { wT: 5, roofT: 3, faceT: 6, col: C.brickGray, door: 2, enter: 'shop:gifts', shop: { sign: 'I * NY GIFTS', signBg: '#f4f1e8', signCol: '#d8473d' }, seed: 22 });
    M.building(19, 19, { wT: 6, roofT: 3, faceT: 6, col: C.brickBrown, door: 3, enter: 'bar:omalleys', shop: { sign: "O'MALLEYS", signBg: '#2e5a3a', signCol: '#f0c43c', neon: '#7dffa0', frontCol: '#3a2a22' }, seed: 23, billboard: { bg: '#1b1726', t1: 'LOOPR', t2: 'CLOSE THE LOOP', fg: '#7dd0ff', fg2: '#f4f1e8' } });
    M.building(25, 19, { wT: 7, roofT: 3, faceT: 6, style: 'limestone', col: '#c8c0ac', door: 3, enter: 'realty', shop: { sign: 'APEX REALTY', signBg: '#8a2f2a', signCol: '#f4f1e8' }, seed: 24 });
    M.building(40, 19, { wT: 11, roofT: 2, faceT: 7, style: 'tower', col: '#4a6a8a', door: 5, locked: 'A security guard looks at you, then at his clipboard, then at you. No.', name: 'ONE PENN PLZ', seed: 25, billboard: { bg: '#3d6fd8', t1: 'INJURED?', t2: 'CALL 555-LAWS', fg: '#f0c43c', fg2: '#fff' } });
    // Row C roofs
    roofs(M, 0, 38, 11, 6, 31); roofs(M, 19, 38, 13, 6, 32, '#6c7080'); roofs(M, 40, 38, 11, 6, 33);
    // furniture
    M.subway(2, 16, 'midtown', bl('AC')); M.subway(30, 16, 'herald', bl('FQ'));
    M.put('cart', 27, 11, { sign: 'HALAL' }); M.obj(27, 11, { type: 'shop', id: 'halal' }, 2, 1); M.npcSpots.ahmed = { x: 26, y: 11 };
    [[3, 11], [7, 11], [22, 11], [30, 11], [43, 11], [48, 11], [4, 30], [9, 30], [23, 30], [29, 30], [44, 30]].forEach(([x, y]) => M.put('tree', x, y, { pit: true }));
    [[11, 11], [18, 11], [32, 11], [39, 11], [11, 16], [39, 16], [18, 28], [32, 28], [11, 35], [39, 35], [25, 35], [5, 16], [46, 16]].forEach(([x, y]) => M.put('lamp', x, y));
    M.put('hydrant', 9, 11); M.put('trashcan', 12, 9); M.put('mailbox', 19, 11); M.put('newsbox', 33, 9, { col: '#e0752a' }); M.put('newsbox', 33, 10, { col: '#3d6fd8' });
    M.put('kiosk', 38, 11); M.put('trashcan', 26, 16); M.put('trashbags', 47, 30, { n: 2 }); M.put('trashcan', 18, 30); M.put('hydrant', 39, 29); M.put('bikerack', 8, 16);
    M.put('trafficlight', 12, 11); M.put('trafficlight', 33, 16); M.put('trafficlight', 12, 30); M.put('trafficlight', 38, 35);
    M.put('signpost', 17, 11, { text: 'W 34' }); M.put('signpost', 38, 30, { text: '6 AV' }); M.put('signpost', 17, 30, { text: '7 AV' });
    M.put('steam', 24, 13); M.put('steam', 8, 33); M.put('steam', 45, 14); M.steam = [[24, 13], [8, 33], [45, 14]];
    M.put('cone', 44, 9); M.put('cone', 42, 9);
    M.obj(42, 8, { type: 'sign', text: 'The scaffolding has been up since before you were born. Nobody knows what it is for.' }, 3, 1);
    M.spot('arrive', 4, 9, 'down');
    M.npcSpots.busker = { x: 23, y: 17 }; M.npcSpots.henge = { x: 24, y: 14 };
    M.npcSpots.tree = { x: 30, y: 10 };
  }, { size: () => [51, 44] });

  // =============== BUSHWICK ===============
  define('bushwick', 'Bushwick', true, function (M, env, ctx) {
    cityGrid(M, { streets: [{ y: 12, h: 3, name: 'JEFFERSON' }, { y: 30, h: 3, name: 'TROUTMAN' }], avenues: [{ x: 22, w: 3, name: 'WYCKOFF' }] });
    M.amb = { peds: 7, flavors: ['hip', 'hip', null, null], cars: 0.45, taxi: 0.1, pigeons: 4, rats: 2 };
    const home = ctx.home === 'apt_bushwick';
    M.building(0, 0, { wT: 6, roofT: 3, faceT: 6, col: C.brick, door: 2, doorCol: '#2f8f4a', to: 'apt_bushwick', number: '1280', fireEscape: 58, seed: 41, stoop: true });
    M.building(6, 0, { wT: 5, roofT: 3, faceT: 6, col: C.brickTan, door: 1, to: 'bodega', shop: { sign: 'DELI GROCERY', signBg: '#d8473d', signCol: '#f0c43c', awning: '#f0c43c', awning2: '#d8473d', striped: true, neon: '#ffd060' }, seed: 42 });
    M.building(11, 0, { wT: 4, roofT: 3, faceT: 6, col: C.brickCream, door: 1, enter: 'laundry', shop: { sign: 'SUDS', signBg: '#3d6fd8', signCol: '#f4f1e8', glow: '#cfe8fa' }, seed: 43 });
    M.building(15, 0, { wT: 5, roofT: 3, faceT: 6, col: C.brickBrown, door: 2, locked: 'Buzzer panel. Half the names are band names.', fireEscape: true, seed: 44 });
    M.building(27, 0, { wT: 7, roofT: 3, faceT: 6, style: 'warehouse', col: '#77707a', door: 5, enter: 'venue', mural: 'face', groundH: 32, noWin: [0, 1, 2, 3, 4, 6], seed: 45, doorCol: '#2a2238' });
    M.building(34, 0, { wT: 6, roofT: 3, faceT: 6, col: '#3a3a44', door: 2, to: 'grind', shop: { sign: 'GRIND', signBg: '#f4f1e8', signCol: '#2a2238', frontCol: '#2a2a32', awning: '#2a2238', glow: '#ffe0a0' }, seed: 46 });
    M.building(40, 0, { wT: 8, roofT: 3, faceT: 6, col: C.brick, door: 3, locked: 'A sign: "NO MENUS. NO FLYERS. NO VIBES."', fireEscape: true, seed: 47 });
    // Row B
    M.building(0, 18, { wT: 7, roofT: 3, faceT: 6, col: '#4a3a44', door: 3, to: 'luckys', shop: { sign: "LUCKY'S", signBg: '#1b1726', signCol: '#ff5fa8', neon: '#ff5fa8', frontCol: '#2a2028', glow: '#ff9fc8' }, seed: 51 });
    M.building(7, 18, { wT: 6, roofT: 3, faceT: 6, style: 'warehouse', col: '#8a5a44', door: 1, locked: 'Artist lofts. Through the door you hear a table saw and a theremin.', mural: 'waves', noWin: [0, 2, 3, 4, 5], seed: 52 });
    M.building(13, 18, { wT: 4, roofT: 3, faceT: 6, col: C.brickCream, door: 1, enter: 'shop:fern', shop: { sign: 'FERN', signBg: '#3f6b4a', signCol: '#f4f1e8', awning: '#3f6b4a', display: (p, x, y) => { p.r(x + 3, y + 3, 4, 8, '#3f9a45'); p.r(x + 1, y + 6, 3, 5, '#58b85a'); p.r(x + 7, y + 5, 3, 6, '#2c7538'); } }, seed: 53 });
    // empty lot with taco truck
    M.tiles('dirt', 17, 21, 3, 6); for (let i = 17; i < 20; i++) { M.put('chainlink', i, 20); }
    M.tiles('asphalt', 17, 18, 3, 2); M.solidRect(17, 18, 3, 2);
    M.L.base.c.drawImage(Art.vehicle('truck', '#2fa7a0'), 17 * 16 + 2, 24 * 16 + 4); M.L.base.r(17 * 16 + 4, 24 * 16 + 9, 28, 9, '#e4e0d4'); M.L.base.text(17 * 16 + 8, 24 * 16 + 11, 'TACOS', '#d8473d');
    M.solidRect(17, 21, 3, 6); M.obj(17, 26, { type: 'shop', id: 'tacos' }, 3, 1); M.light(18 * 16 + 8, 26 * 16, 50, [1, 0.8, 0.5], 0.8, true);
    M.building(27, 18, { wT: 9, roofT: 3, faceT: 6, style: 'warehouse', col: '#5a6a72', door: 7, enter: 'bikeshop', mural: 'shapes', noWin: [0, 1, 2, 3, 4, 5, 6, 8], seed: 54, doorCol: '#ee8a2e' });
    M.building(36, 18, { wT: 5, roofT: 3, faceT: 6, col: C.brickTan, door: 2, enter: 'shop:thrift', shop: { sign: 'THRIFT', signBg: '#8e5bc4', signCol: '#f0c43c', awning: '#ee7fb0' }, seed: 55 });
    M.building(41, 18, { wT: 7, roofT: 3, faceT: 6, col: C.brickBrown, door: 3, locked: 'Through the window: a ring light, a podcast mic, a cat with more followers than you.', fireEscape: true, seed: 56, mural: null });
    roofs(M, 0, 36, 20, 6, 61); roofs(M, 27, 36, 21, 6, 62);
    M.subway(28, 15, 'bushwick', bl('L'));
    [[2, 11], [9, 11], [17, 11], [31, 11], [38, 11], [45, 11], [5, 29], [11, 29], [31, 29], [44, 29]].forEach(([x, y]) => M.put('tree', x, y, { pit: true }));
    [[20, 11], [26, 11], [13, 15], [40, 15], [20, 29], [26, 29], [6, 33], [36, 33], [1, 15]].forEach(([x, y]) => M.put('lamp', x, y));
    M.put('trashbags', 5, 11, { n: 3 }); M.put('trashbags', 14, 10, { n: 2 }); M.put('trashbags', 41, 29, { n: 3 }); M.put('trashcan', 21, 9); M.put('hydrant', 12, 11);
    M.put('bikerack', 33, 9); M.put('bikerack', 34 + 5, 9, { col: '#d8473d' }); M.put('bikerack', 36, 29, { col: '#3fa652' }); M.put('mailbox', 25, 17); M.put('newsbox', 8, 29, { col: '#8e5bc4' });
    M.put('signpost', 21, 11, { text: 'JEFFERSON' }); M.put('signpost', 25, 29, { text: 'WYCKOFF' }); M.put('cone', 30, 17);
    M.put('bench', 36, 10); M.npcSpots.stoop = { x: 1, y: 9 }; M.npcSpots.bodegaOut = { x: 9, y: 9 }; M.npcSpots.grindOut = { x: 38, y: 9 }; M.npcSpots.curb = { x: 16, y: 9 };
    M.curbFind = { x: 4, y: 10 };
  }, { size: () => [48, 42] });

  // =============== UNION SQ / EAST VILLAGE ===============
  define('union', 'Union Square', true, function (M, env, ctx) {
    cityGrid(M, { streets: [{ y: 12, h: 4, name: 'E 14 ST' }, { y: 37, h: 4, name: 'E 12 ST' }], avenues: [{ x: 10, w: 4, name: 'BROADWAY' }, { x: 40, w: 4, name: '1 AV' }] });
    M.amb = { peds: 12, flavors: ['hip', null, null, 'tourist', 'suit'], cars: 0.7, taxi: 0.4, pigeons: 8, squirrels: 2, rats: 1 };
    const S = Art.seasonPal(env);
    // Row A
    M.building(0, 0, { wT: 8, roofT: 3, faceT: 6, col: C.brick, door: 4, to: 'bookstore', shop: { sign: 'DOG-EARED BOOKS', signBg: '#a8322a', signCol: '#f4f1e8', awning: '#a8322a', display: (p, x, y, c, r) => { for (let i = 0; i < 4; i++) p.r(x + 1 + i * 2, y + 5, 2, 6, G.pick(['#d8473d', '#f0c43c', '#3fa652', '#3d6fd8', '#f4f1e8'], r())); } }, seed: 71 });
    M.building(14, 0, { wT: 5, roofT: 3, faceT: 6, col: C.brickTan, door: 2, enter: 'shop:sals', shop: { sign: "SAL'S PIZZA", signBg: '#3fa652', signCol: '#f4f1e8', awning: '#d8473d', awning2: '#f4f1e8', striped: true, neon: '#ff8070' }, seed: 72 });
    M.building(19, 0, { wT: 4, roofT: 3, faceT: 6, style: 'brownstone', col: C.brownstone, door: 1, locked: 'A brownstone. Someone inside is practicing the same four bars of piano.', seed: 73 });
    M.building(23, 0, { wT: 4, roofT: 3, faceT: 6, style: 'brownstone', col: '#7a4a3a', door: 2, locked: 'A brownstone with a little free library out front. All the books are about divorce.', seed: 74 });
    M.building(27, 0, { wT: 6, roofT: 3, faceT: 6, col: C.brickCream, door: 2, to: 'apt_ev', number: '212', fireEscape: 60, seed: 75, stoop: true });
    M.building(33, 0, { wT: 7, roofT: 3, faceT: 6, col: '#3a3440', door: 3, to: 'basement', shop: { sign: 'THE BASEMENT', signBg: '#1b1726', signCol: '#f0c43c', neon: '#ffd060', frontCol: '#2a2430' }, seed: 76 });
    M.building(44, 0, { wT: 5, roofT: 3, faceT: 6, col: C.brick, door: 2, enter: 'shop:dumpling', shop: { sign: 'DUMPLINGS', signBg: '#d8473d', signCol: '#f0c43c', awning: '#d8473d' }, seed: 77 });
    M.building(49, 0, { wT: 5, roofT: 3, faceT: 6, col: C.brickBrown, door: 2, locked: 'Fifth-floor walk-up. You can hear someone carrying a couch and regretting everything.', fireEscape: true, seed: 78 });
    roofs(M, 8, 0, 2, 9, 79);
    // west block: grocery
    M.building(0, 19, { wT: 10, roofT: 9, faceT: 6, col: '#5a7a5a', door: 5, enter: 'shop:grocery', shop: { sign: 'WHOLE PAYCHECK', signBg: '#2e5a3a', signCol: '#f4f1e8', awning: '#3f6b4a' }, seed: 81, roofCol: '#6c7080' });
    // park
    const px = 16, py = 19, pw = 22, ph = 15;
    M.tiles('plaza', px, py, pw, ph);
    M.tiles('grass', px + 3, py + 4, 7, 7); M.tiles('grass', px + 12, py + 4, 7, 7);
    M.walkRect(px + 3, py + 4, 7, 7, 0); M.walkRect(px + 12, py + 4, 7, 7, 0);
    for (let i = 0; i < 7; i++) { if (i !== 3) { M.put('fence', px + 3 + i, py + 3); M.put('fence', px + 12 + i, py + 3); M.put('fence', px + 3 + i, py + 11); M.put('fence', px + 12 + i, py + 11); } }
    M.tiles('plaza', px + 6, py + 3, 1, 9); M.tiles('plaza', px + 15, py + 3, 1, 9); M.walkRect(px + 6, py + 3, 1, 9); M.walkRect(px + 15, py + 3, 1, 9);
    [[px + 4, py + 6], [px + 8, py + 5], [px + 4, py + 9], [px + 8, py + 9], [px + 13, py + 5], [px + 17, py + 6], [px + 13, py + 9], [px + 17, py + 9]].forEach(([x, y], i) => M.put('tree', x, y, { big: i % 2 === 0, cherry: i === 1 || i === 6 }));
    M.put('statue', px + 11, py + 1, { col: '#5f8f7a' }); M.obj(px + 11, py + 1, { type: 'sign', text: 'A bronze general on a horse. A sticker on the plinth says "LOOK UP FROM YOUR PHONE."' });
    M.put('bench', px + 1, py + 13); M.put('bench', px + 8, py + 13); M.put('bench', px + 15, py + 13); M.put('bench', px + 19, py + 1);
    M.put('chess', px + 1, py + 2); M.put('chess', px + 1, py + 5); M.obj(px + 1, py + 2, { type: 'chess' }); M.obj(px + 1, py + 5, { type: 'chess' });
    M.put('lamp', px, py + 8); M.put('lamp', px + 21, py + 8); M.put('lamp', px + 11, py + 12); M.put('trashcan', px + 10, py + 13);
    M.npcSpots.chess = { x: px + 2, y: py + 2 }; M.npcSpots.parkBench = { x: px + 9, y: py + 12 }; M.npcSpots.busker = { x: px + 12, y: py + 13 };
    // greenmarket (Wed + Sat)
    if (ctx.market) {
      const cols = ['#3fa652', '#d8473d', '#ee8a2e', '#3d6fd8'];
      for (let i = 0; i < 4; i++) { M.put('stall', px + 1 + i * 5, py - 1, { col: cols[i] }); }
      M.obj(px + 1, py - 1, { type: 'shop', id: 'market_veg' }, 3, 1); M.obj(px + 6, py - 1, { type: 'shop', id: 'market_bread' }, 3, 1);
      M.obj(px + 11, py - 1, { type: 'market_sell' }, 3, 1); M.obj(px + 16, py - 1, { type: 'shop', id: 'market_flowers' }, 3, 1);
      M.npcSpots.market = { x: px + 12, y: py - 2 };
    }
    if (ctx.holidayMarket) {
      for (let i = 0; i < 3; i++) M.put('stall', px + 2 + i * 6, py + 13 - 0, { col: i % 2 ? '#d8473d' : '#3fa652', prod: ['#f4f1e8', '#d8473d', '#f0c43c', '#3fa652', '#d8473d'] });
      M.obj(px + 2, py + 13, { type: 'shop', id: 'holiday' }, 15, 1);
    }
    M.subway(26, 34 - 2 + 0, 'union', bl('LQ')); M.subway(3, 16, 'sixth', bl('FL'));
    // east block: community garden + tenement
    const gx = 44, gy = 19;
    M.tiles('grass', gx, gy, 10, 9); M.walkRect(gx, gy, 10, 9, 0);
    for (let i = 0; i < 10; i++) { if (i !== 4) M.put('fence', gx + i, gy, { col: '#2e5a3a' }); M.put('fence', gx + i, gy + 8, { col: '#2e5a3a' }); }
    M.tiles('path', gx + 4, gy, 1, 8); M.tiles('path', gx + 1, gy + 4, 8, 1);
    M.L.over.r((gx + 3) * 16 + 4, gy * 16 - 14, 40, 9, '#2e5a3a'); M.L.over.ctext((gx + 4) * 16 + 8, gy * 16 - 12, 'LA PLAZITA', '#f4f1e8');
    M.L.over.r((gx + 3) * 16 + 4, gy * 16 - 6, 2, 12, '#2e5a3a'); M.L.over.r((gx + 5) * 16 + 10, gy * 16 - 6, 2, 12, '#2e5a3a');
    M.put('tree', gx + 8, gy + 2, { cherry: true }); M.put('bush', gx, gy + 1); M.put('bush', gx + 9, gy + 7); M.put('bench', gx + 6, gy + 6);
    M.furn('crate', gx + 1, gy + 7, { prod: '#3fa652' }); M.obj(gx + 1, gy + 7, { type: 'sign', text: 'COMPOST. "Greens and browns, mija. Greens and browns." —Rosa' });
    // garden plots: 2 rows of 3 at (gx+1..3, gy+1..2) community; player plots at (gx+1..3, gy+5..6) hmm path at gy+4
    M.plots = [];
    for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) M.plots.push({ x: gx + 1 + i, y: gy + 5 + j, id: j * 3 + i });
    Maps.paintPlots(M, ctx.garden);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) { const x = gx + 1 + i, y = gy + 1 + j; Art.tiles.soil(M.L.base, x * 16, y * 16, x, y, env, true); if (env.season !== 'winter') Art.crop(M.L.base, x * 16, y * 16, ['kale', 'tomato', 'sunflower'][i], 2 + ((i + j) % 2)); M.setSolid(x, y); }
    M.obj(gx + 1, gy + 1, { type: 'sign', text: "Rosa's beds. Do not touch Rosa's beds." }, 3, 2);
    M.npcSpots.garden = { x: gx + 5, y: gy + 2 };
    M.spot('garden', gx + 4, gy + 1, 'down');
    M.building(44, 28, { wT: 10, roofT: 3, faceT: 3, col: C.brick, door: 4, locked: 'A rent-stabilized building. The tenants will never, ever leave. Good for them.', seed: 85, groundH: 32 });
    roofs(M, 0, 44, 10, 2, 91); roofs(M, 14, 44, 26, 2, 92); roofs(M, 44, 44, 10, 2, 93);
    [[2, 11], [16, 11], [22, 11], [30, 11], [37, 11], [46, 11], [51, 11], [3, 36], [8, 36], [47, 36], [52, 36]].forEach(([x, y]) => M.put('tree', x, y, { pit: true }));
    [[9, 11], [14, 11], [39, 11], [44, 11], [9, 16], [44, 16], [9, 36], [14, 36], [39, 36], [44, 36], [25, 11]].forEach(([x, y]) => M.put('lamp', x, y));
    M.put('trashbags', 20, 10, { n: 2 }); M.put('hydrant', 32, 11); M.put('mailbox', 8, 9); M.put('newsbox', 15, 16, { col: '#3fa652' }); M.put('bikerack', 38, 9); M.put('bikerack', 12 + 30, 9, { col: '#f0c43c' });
    M.put('trafficlight', 9, 17); M.put('trafficlight', 44, 17 + 19); M.put('signpost', 14, 16, { text: 'E 14' }); M.put('signpost', 39, 16 + 20, { text: '1 AV' }); M.put('kiosk', 15, 34); M.put('trashcan', 38, 34);
    M.npcSpots.bookOut = { x: 5, y: 9 }; M.npcSpots.basementOut = { x: 37, y: 9 }; M.npcSpots.parade = { x: 26, y: 14 };
  }, { size: () => [54, 46] });

  // garden plots painter (also called on change)
  Maps.paintPlots = function (M, garden) {
    if (!M.plots) return;
    M.plots.forEach((pl) => {
      const st = garden && garden.plots ? garden.plots[pl.id] : null;
      const x = pl.x * 16, y = pl.y * 16;
      if (!garden || !garden.unlocked) { Art.tiles.dirt(M.L.base, x, y, pl.x, pl.y, M.env); M.L.base.r(x + 2, y + 2, 12, 1, '#6b4a34'); }
      else {
        Art.tiles.soil(M.L.base, x, y, pl.x, pl.y, M.env, st && st.watered);
        if (st && st.crop) Art.crop(M.L.base, x, y, st.crop, st.stage, st.dead);
      }
      M.setSolid(pl.x, pl.y, 1);
      M.objs[pl.x + ',' + pl.y] = { type: 'plot', id: pl.id };
    });
  };

  // =============== UPTOWN (park + museums) ===============
  define('uptown', 'Uptown', true, function (M, env, ctx) {
    cityGrid(M, { streets: [{ y: 14, h: 3, name: 'W 81 ST', cars: false }, { y: 35, h: 4, name: 'W 77 ST' }], avenues: [{ x: 13, w: 4, name: 'CPW' }, { x: 47, w: 4, name: '5 AV' }] });
    M.amb = { peds: 9, flavors: [null, null, 'suit', 'tourist'], cars: 0.6, taxi: 0.5, pigeons: 6, squirrels: 5, dogs: 3 };
    // park ground
    const px = 19, pw = 26, ph = 35;
    M.tiles('grass', px, 0, pw, ph); M.walkRect(px, 0, pw, ph, 0);
    M.road = M.road || new Uint8Array(M.w * M.h); for (let j = 14; j < 17; j++) for (let i = px; i < px + pw; i++) M.road[j * M.w + i] = 0;
    // stone wall along park edges, with gaps
    const wall = (x, y) => { M.L.base.r(x * 16, y * 16 + 4, 16, 10, '#8a857a'); M.L.base.r(x * 16, y * 16 + 4, 16, 2, '#b0aa9c'); M.L.base.r(x * 16 + 7, y * 16 + 6, 1, 8, '#6c675c'); M.L.base.r(x * 16, y * 16 + 13, 16, 1, '#5a564c'); M.setSolid(x, y); };
    for (let y = 0; y < ph; y++) { if (![15, 26, 27].includes(y)) wall(px, y); if (![11, 12, 15, 27].includes(y)) wall(px + pw - 1, y); }
    for (let x = px; x < px + pw; x++) { if (x !== 31 && x !== 32) wall(x, ph - 1); }
    const path = (x, y, w, h) => { M.tiles('path', x, y, w, h); M.walkRect(x, y, w, h); };
    // paths
    path(px, 15, pw, 1); path(px, 26, 13, 2); path(31, 17, 2, 18); path(px + pw - 9, 27, 9, 1); path(24, 15, 1, 12); path(38, 11, 1, 17); path(38, 11, 7, 2);
    path(27, 20, 10, 5); // Bethesda-ish terrace
    // lake
    const lake = (x, y, w, h) => { M.tiles('water', x, y, w, h, 0); M.solidRect(x, y, w, h); M.walkRect(x, y, w, h, 0); M.anim.push({ tile: 'water', x, y, w, h }); };
    lake(20, 18, 3, 6); lake(21, 17, 2, 1); lake(21, 24, 2, 1);
    lake(26, 28, 4, 4); lake(27, 32, 2, 1);
    M.L.base.r(20 * 16, 18 * 16, 3, 3, Art.seasonPal(env).grass); M.L.base.r(23 * 16 - 3, 24 * 16 - 3, 3, 3, Art.seasonPal(env).grass);
    M.put('fountain', 30, 21); M.obj(30, 21, { type: 'sign', text: env.season === 'winter' ? 'The fountain is off for the winter. An angel stands over an empty basin, unbothered.' : 'An angel over the water. Somebody is filming a wedding proposal. Somebody else is filming them filming.' }, 3, 2);
    // The Met (NE, in park)
    M.tiles('plaza', 33, 10, 12, 1); M.walkRect(33, 10, 12, 1);
    M.building(33, 0, { wT: 12, roofT: 4, faceT: 6, style: 'museum', col: '#d8d0bc', door: 6, to: 'met', name: 'THE MET', banners: ['#d8473d', '#3d6fd8', '#d8473d'], seed: 101, roofCol: '#8a8f9c', roofExtras: false });
    // steps
    for (let i = 0; i < 12; i++) { M.L.base.r((33 + i) * 16, 10 * 16, 16, 16, '#cfc8b4'); for (let j = 0; j < 16; j += 4) M.L.base.r((33 + i) * 16, 10 * 16 + j, 16, 1, '#a8a08c'); }
    M.put('cart', 41, 12, { sign: 'DOGS', hot: true, u1: '#3d6fd8', u2: '#f0c43c' }); M.obj(41, 12, { type: 'shop', id: 'hotdog' }, 2, 1); M.npcSpots.hotdog = { x: 40, y: 12 };
    // AMNH (west block top)
    M.building(0, 0, { wT: 11, roofT: 4, faceT: 7, style: 'museum', col: '#c0a890', door: 5, to: 'amnh', name: 'NATURAL HISTORY', banners: ['#2e5a3a', '#ee8a2e'], seed: 102, roofCol: '#7a6a5a', roofExtras: false });
    M.put('statue', 3, 12, { col: '#6a7a5a' }); M.obj(3, 12, { type: 'sign', text: 'A bronze explorer squints at the park like he is about to discover it.' });
    M.subway(8, 11, 'uptownw', bl('C'));
    // west block lower: The Dunmore + Zeitlin's
    M.building(0, 20, { wT: 6, roofT: 4, faceT: 8, style: 'limestone', col: C.limestone, door: 3, to: 'apt_uws', canopy: '#2e5a3a', number: '15', seed: 103 });
    M.building(6, 20, { wT: 5, roofT: 6, faceT: 6, col: C.brickCream, door: 2, enter: 'shop:zeitlins', shop: { sign: "ZEITLIN'S", signBg: '#ee8a2e', signCol: '#f4f1e8', awning: '#ee8a2e', awning2: '#f4f1e8', striped: true }, seed: 104 });
    M.npcSpots.doorman = { x: 2, y: 32 };
    // east block
    M.building(53, 0, { wT: 6, roofT: 4, faceT: 7, style: 'limestone', col: '#e0d8c8', door: 2, locked: 'The doorman tips his cap in a way that means "absolutely not."', canopy: '#7a2f2a', number: '1040', seed: 105 });
    M.building(59, 0, { wT: 5, roofT: 5, faceT: 6, style: 'brownstone', col: '#8a6a5a', door: 2, locked: 'A townhouse with one buzzer. One. For the whole building.', seed: 106 });
    M.subway(55, 17, 'uptowne', bl('Q'));
    M.building(53, 20, { wT: 11, roofT: 4, faceT: 8, style: 'limestone', col: '#c8c0b0', door: 5, locked: 'A co-op. The board would like three years of tax returns and a blood sample.', canopy: '#3a4a68', number: '998', seed: 107 });
    roofs(M, 0, 42, 11, 4, 111); roofs(M, 19, 42, 26, 4, 112, '#6c7080'); roofs(M, 53, 42, 11, 4, 113);
    // park dressing
    const trees = [[21, 2], [24, 4], [27, 1], [30, 5], [22, 8], [26, 9], [29, 12], [21, 12], [35, 16], [41, 18], [43, 22], [36, 25], [40, 29], [43, 31], [35, 31], [25, 22], [41, 15 + 2], [28, 16 + 2], [34, 13], [43, 14]];
    trees.forEach(([x, y], i) => { if (!M.isSolid(x, y)) M.put('tree', x, y, { big: i % 3 === 0, cherry: i % 4 === 1 }); });
    [[23, 6], [28, 8], [42, 25], [37, 32], [43, 28]].forEach(([x, y]) => { if (!M.isSolid(x, y)) M.put('bush', x, y); });
    M.put('bench', 25, 14); M.put('bench', 33, 18); M.put('bench', 39 + 1, 26); M.put('bench', 28, 25); M.put('bench', 20, 25);
    M.put('lamp', 30, 14); M.put('lamp', 36 + 1, 14); M.put('lamp', 30, 28); M.put('lamp', 33, 33); M.put('lamp', 23, 28);
    // chess & checkers house area (SW of park)
    M.tiles('plaza', 20, 28 + 2, 4, 3); M.walkRect(20, 30, 4, 3);
    M.put('chess', 21, 31); M.put('chess', 23, 31); M.obj(21, 31, { type: 'chess' }); M.obj(23, 31, { type: 'chess' });
    M.npcSpots.chess = { x: 21, y: 30 }; M.npcSpots.lawn = { x: 34, y: 28 }; M.npcSpots.dogSpot = { x: 26, y: 26 }; M.npcSpots.terrace = { x: 29, y: 24 }; M.npcSpots.metSteps = { x: 37, y: 11 };
    M.dogSpots = [[25, 12], [35, 20], [42, 27], [22, 27], [34, 30], [29, 17], [39, 14]];
    // sheep-meadow sign
    // street dressing
    [[2, 13 - 2 + 2], [12, 2], [12, 8], [12, 22], [12, 30], [52, 4], [52, 24], [52, 31], [5, 34], [9, 34], [56, 34], [61, 34]].forEach(([x, y]) => { if (!M.isSolid(x, y)) M.put('tree', x, y, { pit: true }); });
    [[11, 13], [18, 13], [11, 19], [18, 34], [46, 13], [51, 13], [46, 34], [51, 19], [11, 39], [51, 39], [31, 39]].forEach(([x, y]) => { if (!M.isSolid(x, y)) M.put('lamp', x, y); });
    M.put('hydrant', 12, 12); M.put('trashcan', 11, 17); M.put('mailbox', 52, 12); M.put('signpost', 18, 17, { text: 'W 81' }); M.put('signpost', 51, 34, { text: '5 AV' }); M.put('trafficlight', 18, 39); M.put('trafficlight', 46, 39);
    M.put('bench', 17 - 0, 20); M.npcSpots.eleanor = { x: 4, y: 33 };
    M.spot('park', 31, 33, 'up');
  }, { size: () => [64, 46] });

  // =============== CONEY ISLAND ===============
  define('coney', 'Coney Island', true, function (M, env, ctx) {
    cityGrid(M, { streets: [{ y: 10, h: 4, name: 'SURF AV' }], avenues: [] });
    const summer = env.season === 'summer', winter = env.season === 'winter';
    M.amb = { peds: summer ? 14 : winter ? 1 : 6, flavors: ['tourist', null, null, 'hip'], cars: 0.4, taxi: 0.1, pigeons: 3, gulls: 6 };
    M.building(0, 0, { wT: 12, roofT: 2, faceT: 5, style: 'limestone', col: '#c8d0c8', door: 5, locked: 'The terminal. Every train ends here. Use the subway stairs out front.', shop: { sign: 'STILLWELL AV TERMINAL', signBg: '#1f3a6a', signCol: '#f4f1e8', frontCol: '#8a9a9a' }, seed: 121, roofCol: '#7a8a8a' });
    M.subway(14, 7, 'coney', bl('QF'));
    M.building(18, 0, { wT: 8, roofT: 2, faceT: 5, col: '#f4f1e8', door: 3, enter: 'shop:franks', shop: { sign: "FAMOUS FRANK'S", signBg: '#3fa652', signCol: '#f0c43c', awning: '#f0c43c', awning2: '#3fa652', striped: true, neon: '#ffe060', frontCol: '#d8d2c0' }, seed: 122, billboard: null });
    M.building(26, 0, { wT: 7, roofT: 2, faceT: 5, col: '#8e5bc4', door: 3, enter: 'sideshow', shop: { sign: 'SIDESHOW', signBg: '#d8473d', signCol: '#f0c43c', neon: '#ffb060', frontCol: '#5a3a7a' }, seed: 123 });
    M.building(33, 0, { wT: 7, roofT: 2, faceT: 5, col: '#2fa7a0', door: 3, enter: 'arcade', shop: { sign: 'SKEE-BALL', signBg: '#ee7fb0', signCol: '#f4f1e8', neon: '#ff9fd0', frontCol: '#1f6a66' }, seed: 124 });
    // Cyclone-ish coaster (decor)
    (function coaster() {
      const p = M.L.base, x0 = 41 * 16, y0 = 0, w = 15 * 16, h = 7 * 16;
      p.r(x0, y0, w, h, env.snow ? '#dfe6f0' : '#cdbf9a');
      for (let i = 0; i < w; i += 8) { const top = 20 + Math.round(Math.sin(i / 26) * 16 + Math.sin(i / 11) * 5); p.r(x0 + i, y0 + top, 1, h - top - 6, '#f4f1e8'); p.r(x0 + i + 4, y0 + top + 2, 1, h - top - 8, '#d8d2c0'); for (let j = top + 8; j < h - 8; j += 10) p.r(x0 + i, y0 + j, 8, 1, '#e4e0d4'); }
      for (let i = 0; i < w; i++) { const top = 20 + Math.round(Math.sin(i / 26) * 16 + Math.sin(i / 11) * 5); p.r(x0 + i, y0 + top - 1, 1, 2, '#d8473d'); p.px(x0 + i, y0 + top + 1, '#8a2f2a'); }
      p.r(x0 + 20, y0 + h - 30, 76, 12, '#d8473d'); p.ctext(x0 + 58, y0 + h - 27, 'THE CYCLOPS', '#f4f1e8'); M.L.glow.ctext(x0 + 58, y0 + h - 27, 'THE CYCLOPS', '#ffd0a0');
      M.solidRect(41, 0, 15, 7);
      M.obj(41, 6, { type: 'ride', id: 'cyclops' }, 15, 1);
    })();
    // amusement zone
    M.tiles('plaza', 0, 17, M.w, 6); M.tiles('sidewalk', 0, 14, M.w, 3);
    M.spot('wheel', 9, 22, 'up'); M.wheel = { x: 9 * 16 + 8, y: 22 * 16 - 2 };
    M.solidRect(7, 20, 5, 2); M.obj(7, 21, { type: 'ride', id: 'wheel' }, 5, 1);
    M.L.base.r(7 * 16, 21 * 16, 80, 14, '#3d6fd8'); M.L.base.ctext(9 * 16 + 8, 21 * 16 + 4, 'WONDER WHEEL', '#f0c43c'); M.L.glow.ctext(9 * 16 + 8, 21 * 16 + 4, 'WONDER WHEEL', '#ffe060');
    M.put('stall', 16, 19, { col: '#d8473d', prod: ['#ee7fb0', '#f0c43c', '#3d6fd8', '#ee7fb0', '#f4f1e8'] }); M.obj(16, 19, { type: 'game', id: 'ringtoss' }, 3, 1);
    M.put('stall', 21, 19, { col: '#3d6fd8', prod: ['#f0c43c', '#f0c43c', '#ee8a2e', '#f0c43c', '#ee8a2e'] }); M.obj(21, 19, { type: 'shop', id: 'boardwalk' }, 3, 1);
    M.put('cart', 28, 20, { sign: 'ICE', u1: '#ee7fb0', u2: '#f4f1e8' }); M.obj(28, 20, { type: 'shop', id: 'icecream' }, 2, 1);
    M.put('stall', 34, 19, { col: '#f0c43c', prod: ['#ee7fb0', '#2fa7a0', '#f0c43c', '#8e5bc4', '#d8473d'] }); M.obj(34, 19, { type: 'game', id: 'waterguns' }, 3, 1);
    M.put('bench', 40, 21); M.put('bench', 2, 18); M.put('trashcan', 14, 21); M.put('trashcan', 38, 18);
    // boardwalk, beach, sea
    M.tiles('boardwalk', 0, 23, M.w, 3); M.walkRect(0, 14, M.w, 12);
    M.tiles('sand', 0, 26, M.w, 6); M.walkRect(0, 26, M.w, 6, 0);
    M.tiles('water', 0, 32, M.w, 4, 0); M.solidRect(0, 33, M.w, 3); M.anim.push({ tile: 'water', x: 0, y: 32, w: M.w, h: 4, foam: true });
    M.surf = { y: 32 };
    // pier
    M.tiles('boardwalk', 44, 26, 3, 9); M.solidRect(44, 33, 3, 2, 0); M.anim[M.anim.length - 1].skip = [44, 46];
    for (let j = 26; j < 35; j++) { M.L.base.r(44 * 16, j * 16, 2, 16, '#6b4a34'); M.L.base.r(47 * 16 - 2, j * 16, 2, 16, '#6b4a34'); }
    M.npcSpots.pier = { x: 45, y: 33 }; M.npcSpots.boardwalk = { x: 24, y: 24 }; M.npcSpots.beach = { x: 20, y: 28 }; M.npcSpots.plunge = { x: 30, y: 30 };
    for (let i = 3; i < M.w; i += 9) M.put('lamp', i, 23);
    [[6, 25], [18, 25], [31, 25], [50, 25]].forEach(([x, y]) => M.put('bench', x, y));
    if (summer) { // umbrellas & towels
      const cols = ['#d8473d', '#3d6fd8', '#f0c43c', '#ee7fb0', '#2fa7a0'];
      for (let i = 0; i < 9; i++) {
        const ux = 2 + i * 5 + (i % 2), uy = 27 + (i * 3) % 4;
        if (ux >= 43 && ux <= 47) continue;
        M.L.base.r(ux * 16 + 2, uy * 16 + 6, 12, 8, cols[(i + 2) % 5]); M.L.base.r(ux * 16 + 2, uy * 16 + 8, 12, 1, '#f4f1e8');
        M.L.over.r(ux * 16 + 20, uy * 16 - 8, 1, 18, '#8a5a36'); for (let k = 0; k < 6; k++) M.L.over.r(ux * 16 + 20 - 3 - k * 2, uy * 16 - 14 + k, 7 + k * 4, 1, k % 2 ? cols[i % 5] : '#f4f1e8');
      }
    }
    M.put('signpost', 13, 9, { text: 'SURF AV' }); M.put('hydrant', 24, 9); M.put('trashbags', 31, 8, { n: 2 }); M.put('lamp', 2, 9); M.put('lamp', 30, 14); M.put('lamp', 48, 14);
    M.put('tree', 22, 15, { pit: true }); M.put('tree', 44, 15, { pit: true });
  }, { size: () => [56, 36] });
})();
