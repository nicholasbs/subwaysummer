// Interior maps: apartments, shops, museums, office, subway station + car.
(function () {
  'use strict';
  const Art = G.Art, Maps = G.Maps, sh = G.shade, define = Maps.define;
  const LINES = Maps.LINES;

  function room(M, o) {
    o = o || {};
    const w = M.w, h = M.h;
    M.L.base.r(0, 0, w * 16, h * 16, '#17141f');
    M.solidRect(0, 0, w, h);
    M.tiles(o.floor || 'wood', 0, 2, w, h - 3, o.floorArg);
    M.solidRect(0, 2, w, h - 3, 0);
    Art.wall(M.L.base, 0, 0, w * 16, o.wall || '#c8b8a0', o.trim);
    M.L.base.r(0, (h - 1) * 16, w * 16, 3, '#2a2530');
  }
  function exit(M, x, to, spot) {
    const y = M.h - 1;
    M.L.base.r(x * 16, y * 16, 16, 12, '#6b4a34'); M.L.base.r(x * 16 + 2, y * 16 + 2, 12, 8, '#8a6446'); M.L.base.r(x * 16, y * 16, 16, 1, '#2a2238');
    M.warp(x, y, { map: to, spot });
    M.spot('entry', x, y - 1, 'up');
  }
  function win(M, x, env, wide) {
    const p = M.L.base, px = x * 16 + 2, w = wide ? 28 : 12;
    const sky = env.season === 'winter' ? '#b8cce0' : '#9fd0f2';
    p.r(px - 1, 5, w + 2, 16, '#f4f1e8'); p.r(px, 6, w, 14, sky); p.r(px + (w >> 1), 6, 1, 14, '#f4f1e8'); p.r(px, 12, w, 1, '#f4f1e8');
    p.r(px + 2, 14, 4, 6, '#8a7a8a'); p.r(px + w - 5, 11, 4, 9, '#7a6a7a'); if (env.snow) p.r(px, 19, w, 1, '#fff');
    M.winGlow = M.winGlow || []; M.winGlow.push([px, 6, w, 14]);
  }
  function wallArt(M, x, kind, w, h) { Art.painting(M.L.base, x * 16 + 8 - ((w || 14) >> 1), 6, kind, w || 14, h || 11); }
  function wallSign(M, cx, y, text, col, bg) { M.L.base.ctext(cx, y, text, col || '#f4f1e8', bg); }
  const look = (title, text) => ({ type: 'look', title, text });

  // ---------- PENN STATION ----------
  define('penn', 'Penn Station', false, function (M, env) {
    room(M, { floor: 'concrete', wall: '#8a8f9c', trim: '#55585f' });
    exit(M, 8, 'midtown', 'door_penn');
    const p = M.L.base;
    p.r(48, 4, 112, 20, '#1b1726'); p.r(50, 6, 108, 16, '#2a2238');
    p.r(48, 2, 112, 24, '#1b1726'); p.r(50, 4, 108, 20, '#2a2238');
    ['ACELA BOS    DELAYED', 'NJT 3847    STAND BY', 'LIRR BABYLON  TRK --'].forEach((t, i) => p.text(53, 6 + i * 6, t, i % 2 ? '#f0c43c' : '#7dd0ff'));
    M.L.glow.r(50, 6, 108, 16, '#2a3a5a');
    M.obj(3, 1, look('DEPARTURES', 'Every train says "STAND BY." A hundred people stare at the board like it owes them money. The moment a track posts, they will stampede.'), 7, 1);
    M.furn('sbench', 2, 5); M.furn('sbench', 2, 7); M.furn('sbench', 11, 5); M.furn('sbench', 11, 7);
    M.furn('counter', 13, 2, { col: '#b0794a', top: '#f0c43c' }); M.furn('counter', 14, 2, { col: '#b0794a', top: '#f0c43c' });
    wallSign(M, 14 * 16, 8, 'PRETZELS', '#f0c43c', '#8a2f2a'); M.obj(13, 2, { type: 'shop', id: 'pretzel' }, 2, 1);
    M.furn('machine', 1, 2, { col: '#3d6fd8' }); M.obj(1, 2, look('TICKETS', 'A ticket machine for trains that leave New York. You just got here.'));
    M.furn('column', 6, 4, { col: '#77778a' }); M.furn('column', 9, 4, { col: '#77778a' });
    p.r(7 * 16, 0, 48, 3, '#f0c43c');
    M.spot('arrive', 8, 4, 'down');
    M.npcSpots.a = { x: 4, y: 4 }; M.npcSpots.b = { x: 12, y: 8 }; M.npcSpots.c = { x: 6, y: 8 };
    M.light(128, 60, 140, [1, 0.95, 0.8], 0.25, false);
  }, { size: () => [16, 11] });

  // ---------- APARTMENTS ----------
  function furnishHome(M, ctx, bed, o) {
    const f = (ctx.furniture || {});
    // bed
    const bedKind = f.bed ? (o.big ? 'bigbed' : 'bed') : 'mattress';
    M.furn(bedKind === 'bigbed' ? 'bigbed' : bedKind, bed.x, bed.y, { col: f.bedCol });
    M.obj(bed.x, bed.y, { type: 'bed' }, bedKind === 'bigbed' ? 2 : 1, 2);
    M.spot('bed', bed.x + (bedKind === 'bigbed' ? 2 : 1), bed.y + 1, 'down');
    if (o.plant) { const pl = ctx.houseplant || {}; M.furn('plant', o.plant.x, o.plant.y, { stage: pl.stage || 0, dead: pl.dead }); M.obj(o.plant.x, o.plant.y, { type: 'houseplant' }); }
    if (f.lamp && o.lamp) { M.L.base.r(o.lamp.x * 16 + 7, o.lamp.y * 16 - 2, 2, 14, '#8a5a36'); M.L.base.r(o.lamp.x * 16 + 4, o.lamp.y * 16 - 8, 8, 7, '#f0c43c'); M.setSolid(o.lamp.x, o.lamp.y); M.light(o.lamp.x * 16 + 8, o.lamp.y * 16, 50, [1, 0.85, 0.5], 0.5, false); }
    if (f.rug && o.rug) M.furn('rug', o.rug.x, o.rug.y, { col: '#b0503c' });
    if (f.poster && o.poster !== undefined) wallArt(M, o.poster, 'starry', 12, 12);
    if (f.ac && o.ac !== undefined) { M.L.base.r(o.ac * 16 + 2, 14, 12, 7, '#e4e7ec'); M.L.base.r(o.ac * 16 + 3, 16, 10, 3, '#55606f'); }
    if (f.couch && o.couch) { M.furn('couch', o.couch.x, o.couch.y, { col: '#5a7a9a' }); M.obj(o.couch.x, o.couch.y, { type: 'couch' }, 2, 1); }
    if (f.records && o.records) { M.furn('table', o.records.x, o.records.y, { item: (p, x, y) => { p.r(x + 2, y, 12, 5, '#2a2238'); p.ell(x + 8, y + 2, 3, 2, '#55555f'); p.px(x + 8, y + 2, '#d8473d'); } }); M.obj(o.records.x, o.records.y, { type: 'recordplayer' }); }
  }
  define('apt_bushwick', '1280 Jefferson, Apt 3R', false, function (M, env, ctx) {
    room(M, { floor: 'wood', floorArg: '#b88a58', wall: '#d8cdb8' });
    exit(M, 4, 'bushwick', 'door_apt_bushwick');
    // dividing wall for your room (x=9), doorway at y=6
    for (let y = 2; y < M.h - 1; y++) if (y !== 6) { M.L.base.r(9 * 16 + 4, y * 16, 8, 16, '#a89a88'); M.L.base.r(9 * 16 + 4, y * 16, 2, 16, '#c8b8a0'); M.setSolid(9, y); }
    M.L.base.r(9 * 16 + 4, 5 * 16 + 12, 8, 4, '#6b4a34');
    // kitchen along top-left
    M.furn('fridge', 0, 2); M.obj(0, 2, { type: 'fridge' }); M.furn('stove', 1, 2); M.obj(1, 2, { type: 'stove' }); M.furn('sink', 2, 2); M.obj(2, 2, look('SINK', 'A tower of dishes. There is a note: "NOT MINE —D". Under it, another note: "ALSO NOT MINE —M".'));
    M.furn('counter', 3, 2, { col: '#8a5a36', top: '#d8d2c0' });
    win(M, 5, env); win(M, 12, env);
    wallArt(M, 7, 'poster', 10, 12); M.obj(7, 1, look('GIG POSTER', 'A screen-printed poster for a band called "Sublet." It is Dev\'s band. One of them.'));
    // living room
    M.furn('couch', 1, 6, { col: '#7a8a5a' }); M.obj(1, 6, { type: 'couch' }, 2, 1);
    M.furn('tv', 1, 4 + 4); M.obj(1, 8, { type: 'tv' }, 2, 1);
    M.furn('drums', 6, 3); M.obj(6, 3, look('DRUM KIT', 'Dev\'s drum kit. There are towels stuffed inside the kick drum "for the neighbors." The neighbors are not fooled.'), 2, 1);
    M.furn('easel', 7, 8); M.obj(7, 8, look('EASEL', 'Mika\'s work-in-progress. It is either a pigeon or the concept of rent.'));
    M.furn('bigplant', 5, 8); M.furn('table', 5, 5, { item: (p, x, y) => { p.r(x + 4, y + 4, 4, 3, '#f4f1e8'); p.r(x + 10, y + 5, 3, 2, '#d8473d'); } });
    M.obj(5, 5, { type: 'roommate_note' });
    // your room
    furnishHome(M, ctx, { x: 12, y: 3 }, { plant: { x: 10, y: 2 }, lamp: { x: 13, y: 6 }, rug: null, poster: 11, ac: 12, records: { x: 10, y: 8 } });
    M.furn('crate', 13, 8, { col: '#b0794a', prod: '#3d6fd8' }); M.obj(13, 8, { type: 'closet' });
    M.obj(12, 1, { type: 'fireescape' }); M.obj(5, 1, { type: 'window' });
    M.npcSpots.couch = { x: 2, y: 7 }; M.npcSpots.kitchen = { x: 2, y: 3 }; M.npcSpots.drums = { x: 7, y: 4 }; M.npcSpots.easel = { x: 6, y: 8 }; M.npcSpots.living = { x: 4, y: 6 };
    M.spot('room', 11, 6, 'down');
    M.light(60, 90, 110, [1, 0.9, 0.7], 0.3, false); M.light(180, 80, 70, [1, 0.9, 0.7], 0.25, false);
  }, { size: () => [14, 11] });

  define('apt_ev', '212 E 14th St, #5C', false, function (M, env, ctx) {
    room(M, { floor: 'wood', floorArg: '#a87848', wall: '#e0d8c8' });
    exit(M, 2, 'union', 'door_apt_ev');
    win(M, 4, env, true);
    M.furn('fridge', 0, 2); M.obj(0, 2, { type: 'fridge' }); M.furn('stove', 1, 2); M.obj(1, 2, { type: 'stove' });
    M.furn('tub', 2, 3 - 1); M.obj(2, 2, look('BATHTUB', 'The bathtub is in the kitchen. The listing called this "pre-war charm." You can stir pasta from the bath. You have checked.'), 2, 1);
    furnishHome(M, ctx, { x: 6, y: 3 }, { big: false, plant: { x: 7, y: 2 }, lamp: { x: 7, y: 6 }, poster: 6, ac: 5, couch: { x: 0, y: 5 }, records: { x: 4, y: 6 } });
    M.furn('table', 3, 6 - 2, {}); M.obj(4, 1, { type: 'fireescape' }, 2, 1);
    M.furn('shelf', 7, 4 + 3, { books: true }); M.obj(7, 7, look('BOOKSHELF', 'Your books, finally out of boxes. Mostly unread. Extremely visible.'));
    M.spot('room', 5, 5, 'down');
    M.light(64, 70, 90, [1, 0.9, 0.7], 0.3, false);
  }, { size: () => [8, 9] });

  define('apt_uws', 'The Dunmore, 9A', false, function (M, env, ctx) {
    room(M, { floor: 'wood', floorArg: '#c89860', wall: '#e8e0d0', trim: '#f4f1e8' });
    exit(M, 3, 'uptown', 'door_apt_uws');
    win(M, 3, env, true); win(M, 9, env, true);
    M.furn('fridge', 0, 2); M.obj(0, 2, { type: 'fridge' }); M.furn('stove', 1, 2); M.obj(1, 2, { type: 'stove' }); M.furn('sink', 2, 2);
    M.furn('counter', 1, 5, { col: '#f4f1e8', top: '#3a3a44' }); M.furn('counter', 2, 5, { col: '#f4f1e8', top: '#3a3a44' }); M.furn('stool', 1, 6); M.furn('stool', 2, 6);
    M.furn('rug', 5, 5, { col: '#3d5a8a' }); M.furn('couch', 5, 4, { col: '#c8b8a0' }); M.obj(5, 4, { type: 'couch' }, 2, 1); M.furn('tv', 5, 8); M.obj(5, 8, { type: 'tv' }, 2, 1);
    M.furn('shelf', 8, 7, { books: true }); M.furn('bigplant', 8, 3);
    for (let y = 2; y < M.h - 1; y++) if (y !== 6) { M.L.base.r(9 * 16 + 4, y * 16, 8, 16, '#c8c0b0'); M.setSolid(9, y); }
    furnishHome(M, Object.assign({}, ctx, { furniture: Object.assign({ bed: true }, ctx.furniture) }), { x: 11, y: 3 }, { big: true, plant: { x: 13, y: 2 }, lamp: { x: 10, y: 3 }, poster: 12, ac: 13, records: { x: 13, y: 7 } });
    M.obj(3, 1, { type: 'window' }, 2, 1); M.obj(9 + 1, 1, { type: 'window' }, 2, 1);
    M.spot('room', 11, 6, 'down');
    M.light(90, 80, 120, [1, 0.92, 0.75], 0.3, false);
  }, { size: () => [14, 10] });

  // ---------- BODEGA ----------
  define('bodega', 'Deli Grocery', false, function (M, env, ctx) {
    room(M, { floor: 'checker', floorArg: ['#d8d2c0', '#a8a294'], wall: '#e8d8a8', trim: '#d8473d' });
    exit(M, 2, 'bushwick', 'door_bodega');
    M.furn('cooler', 0, 2); M.furn('cooler', 1, 2); M.furn('cooler', 2, 2); M.obj(0, 2, { type: 'shop', id: 'bodega_drinks' }, 3, 1);
    M.furn('grill', 5, 2); M.furn('counter', 6, 2, { col: '#9aa0aa', top: '#55555f' }); wallSign(M, 6 * 16, 6, 'BACON EGG CHEESE', '#d8473d', '#f4f1e8'); wallSign(M, 6 * 16, 14, 'CHOPPED CHEESE', '#2a2238', '#f0c43c');
    // counter with register (Hassan behind at (7,3))
    M.furn('counter', 5, 4, { col: '#8a5a36', top: '#d8d2c0', item: (p, x, y) => { p.r(x + 3, y - 4, 4, 5, '#ee7fb0'); p.r(x + 9, y - 3, 4, 4, '#f0c43c'); } });
    M.furn('register', 6, 4, { col: '#8a5a36', top: '#d8d2c0' }); M.furn('counter', 7, 4, { col: '#8a5a36', top: '#d8d2c0', item: (p, x, y) => { p.r(x + 2, y - 5, 12, 6, '#a8c4e0'); p.px(x + 4, y - 3, '#d8473d'); p.px(x + 8, y - 2, '#f0c43c'); p.px(x + 11, y - 3, '#3fa652'); } });
    M.furn('counter', 8, 4, { col: '#8a5a36', top: '#d8d2c0' });
    M.obj(5, 4, { type: 'shop', id: 'bodega' }, 4, 1);
    M.furn('shelf', 0, 6, { seed: 1 }); M.furn('shelf', 1, 6, { seed: 2 }); M.furn('shelf', 3, 6, { seed: 3 }); M.furn('shelf', 4, 6, { seed: 4 });
    M.obj(0, 6, look('SHELVES', 'Chips, cat food, votive candles, one (1) avocado, phone chargers, and a single dusty can of something called "Meat."'), 5, 1);
    M.furn('crate', 7, 8, { prod: '#ee7fb0' }); M.furn('crate', 8, 8, { prod: '#f0c43c' }); M.obj(7, 8, { type: 'shop', id: 'bodega_flowers' }, 2, 1);
    M.furn('machine', 8, 2 + 4, { col: '#3fa652' }); M.obj(8, 6, look('ATM', 'ATM fee: $3.50. Your bank\'s fee: $3.00. Withdrawal limit: $20. This is a tax on optimism.'));
    M.npcSpots.hassan = { x: 7, y: 3 }; M.npcSpots.cat = { x: 3, y: 8 }; M.npcSpots.cat2 = { x: 6, y: 6 };
    M.light(80, 70, 130, [1, 0.95, 0.8], 0.3, false);
  }, { size: () => [9, 10] });

  // ---------- GRIND COFFEE ----------
  define('grind', 'Grind Coffee', false, function (M, env, ctx) {
    room(M, { floor: 'wood', floorArg: '#8a6a4a', wall: '#3a3a44', trim: '#2a2a32' });
    exit(M, 9, 'bushwick', 'door_grind');
    const c = { col: '#2a2a32', top: '#d8d2c0' };
    // back counter stations (use from row 3 facing up)
    M.furn('espresso', 1, 2, c); M.obj(1, 2, { type: 'station', id: 'espresso' });
    M.furn('milk', 2, 2, c); M.obj(2, 2, { type: 'station', id: 'milk' });
    M.furn('urn', 4, 2, c); M.obj(4, 2, { type: 'station', id: 'urn' });
    M.furn('icebin', 5, 2, c); M.obj(5, 2, { type: 'station', id: 'ice' });
    M.furn('pastry', 7, 2, c); M.obj(7, 2, { type: 'station', id: 'pastry' });
    M.furn('sink', 3, 2); M.obj(3, 2, { type: 'station', id: 'trash' }); M.furn('counter', 6, 2, c); M.furn('counter', 0, 2, c);
    wallSign(M, 10 * 16 + 14, 6, 'DRIP 3.50', '#f4f1e8'); wallSign(M, 10 * 16 + 14, 13, 'LATTE 5.75', '#f4f1e8'); wallSign(M, 10 * 16 + 14, 20, 'OAT +1', '#9aa0aa');
    // front counter row 4, x0..7; gate at x=8
    for (let x = 0; x < 8; x++) { if (x === 4) M.furn('register', x, 4, c); else M.furn('counter', x, 4, c); }
    M.obj(0, 4, { type: 'grind_counter' }, 8, 1);
    M.L.base.r(8 * 16 + 2, 4 * 16 + 4, 12, 3, '#8a5a36'); M.obj(8, 4, { type: 'gate' });
    M.gate = { x: 8, y: 4 };
    M.furn('table', 1, 7, { col: '#d8d2c0' }); M.furn('chair', 0, 7); M.furn('chair', 2, 7); M.furn('table', 5, 8, { col: '#d8d2c0' }); M.furn('chair', 4, 8); M.furn('chair', 6, 8);
    M.furn('couch', 10, 4, { col: '#8a5a44' }); M.furn('bigplant', 11, 6); M.furn('table', 10, 6, { item: (p, x, y) => { p.r(x + 3, y + 4, 9, 5, '#c9ccd4'); p.r(x + 4, y + 5, 7, 3, '#6fa8d8'); } });
    M.obj(10, 6, look('LAPTOP GUY\'S TABLE', 'A laptop, a cold brew from 9 AM, and a screenplay open to page one. It has been page one since March.'));
    M.obj(8, 1, { type: 'helpwanted' });
    M.L.base.r(8 * 16 - 4, 8, 22, 15, '#f4f1e8'); M.L.base.ctext(8 * 16 + 7, 10, 'HELP', '#d8473d'); M.L.base.ctext(8 * 16 + 7, 16, 'WANT', '#d8473d');
    M.queue = [{ x: 4, y: 5 }, { x: 4, y: 6 }, { x: 4, y: 7 }, { x: 3, y: 7 + 1 }];
    M.npcSpots.barista = { x: 4, y: 3 }; M.npcSpots.barista2 = { x: 6, y: 3 }; M.npcSpots.laptop = { x: 10, y: 5 + 2 }; M.npcSpots.seat = { x: 2, y: 8 };
    M.spot('behind', 7, 3, 'left');
    M.light(90, 60, 130, [1, 0.88, 0.65], 0.35, false);
  }, { size: () => [12, 10] });

  // ---------- LUCKY'S BAR ----------
  function barRoom(M, env, name, to, spot, pal) {
    room(M, { floor: 'wood', floorArg: pal.floor, wall: pal.wall, trim: pal.trim });
    exit(M, 8, to, spot);
    const c = { col: '#5a3d28', top: '#8a5a36' };
    for (let x = 1; x < 8; x++) { if (x === 4) M.furn('taps', x, 4, c); else M.furn('counter', x, 4, c); M.furn('stool', x, 5); }
    M.obj(1, 4, { type: 'bar', id: name }, 7, 1);
    for (let x = 1; x < 8; x++) M.furn('shelf', x, 2, { pal: ['#3fa652', '#8a5a36', '#f0c43c', '#c9ccd4', '#d8473d', '#2fa7a0'], seed: x });
    M.L.glow.r(16, 6, 112, 26, pal.glow || '#402030');
    M.furn('jukebox', 10, 2); M.obj(10, 2, { type: 'jukebox' });
    M.furn('pooltable', 9, 6); M.obj(9, 6, { type: 'pool' }, 2, 1);
    M.furn('booth', 0, 7, { col: pal.booth }); M.furn('table', 1, 7 + 1, { col: '#5a3d28' }); M.furn('booth', 0, 8, { col: pal.booth });
    M.npcSpots.bartender = { x: 4, y: 3 }; M.npcSpots.stool1 = { x: 2, y: 5 }; M.npcSpots.stool2 = { x: 6, y: 5 }; M.npcSpots.booth = { x: 1, y: 7 }; M.npcSpots.pool = { x: 9, y: 7 + 1 }; M.npcSpots.stand = { x: 5, y: 7 }; M.npcSpots.stand2 = { x: 7, y: 8 };
    M.light(70, 60, 100, pal.light, 0.45, false); M.light(160, 50, 50, [1, 0.8, 0.3], 0.5, false);
    M.dim = 0.62;
  }
  define('luckys', "Lucky's", false, function (M, env) {
    barRoom(M, env, 'luckys', 'bushwick', 'door_luckys', { floor: '#5a4038', wall: '#3a2838', trim: '#2a1c28', booth: '#a83a3a', light: [1, 0.5, 0.7], glow: '#50203a' });
    M.L.base.ctext(64, 8 - 4, '', '#fff'); M.L.glow.ctext(9 * 16, 22, 'CASH ONLY', '#ff5fa8'); M.L.base.ctext(9 * 16, 22, 'CASH ONLY', '#ff5fa8');
  }, { size: () => [12, 10] });
  define('omalleys', "O'Malley's", false, function (M, env) {
    barRoom(M, env, 'omalleys', 'midtown', 'door_bar:omalleys', { floor: '#6b4a34', wall: '#2e4a3a', trim: '#1f3328', booth: '#2e5a3a', light: [1, 0.8, 0.5], glow: '#203a28' });
  }, { size: () => [12, 10] });

  // ---------- OFFICE ----------
  define('office', 'Loopr HQ, 14th Floor', false, function (M, env, ctx) {
    room(M, { floor: 'carpet', floorArg: '#5a6f8a', wall: '#e8e6e0', trim: '#7dd0ff' });
    exit(M, 2, 'midtown', 'door_office');
    win(M, 4, env, true); win(M, 7, env, true); win(M, 10, env, true);
    wallSign(M, 2 * 16, 8, 'LOOPR', '#3d6fd8'); wallSign(M, 2 * 16, 16, 'CLOSE THE LOOP', '#9aa0aa');
    // reception
    M.furn('counter', 1, 8, { col: '#f4f1e8', top: '#7dd0ff' }); M.furn('counter', 2 - 2, 8, { col: '#f4f1e8', top: '#7dd0ff' }); M.obj(0, 8, { type: 'reception' }, 2, 1);
    M.furn('bigplant', 4, 9);
    // desks: two rows
    const desks = [[5, 4], [8, 4], [11, 4], [5, 7], [8, 7], [11, 7]];
    desks.forEach(([x, y], i) => { M.furn('desk', x, y, { messy: i % 2 === 0, screen: i === 4 ? '#7fd0a0' : '#6fa8d8' }); M.furn('chair', x, y + 1); });
    M.obj(8, 7, { type: 'workdesk' }, 2, 1); M.spot('desk', 8, 8, 'up');
    M.obj(5, 4, look('PRIYA\'S DESK', 'Seventeen color-coded sticky notes and a mug that says "PER MY LAST EMAIL."'), 2, 1);
    M.obj(11, 4, look('MARCUS\'S DESK', 'Three monitors, noise-cancelling headphones, and a flyer: "DJ MARKUP — every 2nd Thursday."'), 2, 1);
    // kitchen nook
    M.furn('urn', 14, 2, { col: '#f4f1e8', top: '#d8d2c0' }); M.obj(14, 2, { type: 'freecoffee' }); M.furn('fridge', 15, 2); M.obj(15, 2, { type: 'officefridge' });
    M.furn('table', 14, 5, { col: '#f4f1e8', item: (p, x, y) => { p.r(x + 2, y + 3, 12, 6, '#d8a06a'); p.r(x + 3, y + 4, 10, 4, '#e8e2d0'); } }); M.obj(14, 5, { type: 'officepizza' });
    // boss office (bottom right)
    M.L.base.r(13 * 16, 7 * 16 - 4, 48, 3, '#a8c4e0'); M.L.base.r(13 * 16, 7 * 16 - 4, 2, 4 * 16, '#a8c4e0');
    M.setSolid(13, 7); M.setSolid(15, 7); M.setSolid(13, 9); M.setSolid(13, 10);
    M.furn('desk', 14, 9, { col: '#8a5a36', screen: '#f0c43c' }); M.obj(14, 9, look('BRENDA\'S DESK', 'A framed photo of a golden retriever. A second framed photo of the same golden retriever.'), 2, 1);
    M.furn('pooltable', 1, 4); M.obj(1, 4, look('PING-PONG TABLE', 'The ping-pong table from the Series A. Nobody has played since the Series B.'), 2, 1);
    M.npcSpots.priya = { x: 5, y: 5 }; M.npcSpots.marcus = { x: 11, y: 5 }; M.npcSpots.brenda = { x: 14, y: 8 }; M.npcSpots.kitchen = { x: 14, y: 3 }; M.npcSpots.reception = { x: 1, y: 7 }; M.npcSpots.cw1 = { x: 5, y: 8 }; M.npcSpots.cw2 = { x: 11, y: 8 };
    M.light(128, 80, 170, [0.95, 1, 1], 0.3, false);
  }, { size: () => [16, 12] });

  // ---------- MUSEUMS ----------
  function gallery(M, env, o) {
    room(M, { floor: o.floor || 'wood', floorArg: o.floorArg, wall: o.wall || '#f0eee8', trim: o.trim || '#d8d6d0' });
    exit(M, o.exitX, o.to, o.spot);
    (o.art || []).forEach((a) => { wallArt(M, a.x, a.kind, a.w || 14, a.h || 12); M.obj(a.x, 1, { type: 'exhibit', id: a.id, title: a.title, text: a.text }); M.light(a.x * 16 + 8, 14, 26, [1, 1, 0.9], 0.25, false); });
    M.furn('counter', o.shopX, M.h - 3, { col: '#3a3a44', top: '#f4f1e8' }); M.furn('register', o.shopX + 1, M.h - 3, { col: '#3a3a44', top: '#f4f1e8' });
    M.obj(o.shopX, M.h - 3, { type: 'shop', id: o.shop }, 2, 1);
    M.npcSpots.guard = { x: o.guard[0], y: o.guard[1] };
  }
  define('moma', 'MoMA', false, function (M, env) {
    gallery(M, env, {
      exitX: 3, to: 'midtown', spot: 'door_moma', floorArg: '#d8c8a8', shopX: 0, shop: 'moma_shop', guard: [15, 3],
      art: [
        { x: 2, kind: 'starry', id: 'starry', title: 'A Very Starry Night', text: 'The sky is doing a lot. Forty people hold up phones in front of it. You wait your turn, take the same photo, and feel something anyway.' },
        { x: 4, kind: 'soup', id: 'soup', title: 'Soup Cans (Several)', text: 'Soup. Soup. Soup. It hits different when you have eaten bodega soup for dinner three nights running.' },
        { x: 6, kind: 'clocks', id: 'clocks', title: 'Soft Clocks', text: 'Time is melting. You think about your commute.' },
        { x: 8, kind: 'lilies', id: 'lilies', title: 'Water Lilies (Enormous)', text: 'It takes up the entire wall. There is a bench. You sit. A stranger sits too. Neither of you says anything. It is the best conversation you have had all week.', w: 26 },
        { x: 11, kind: 'grid', id: 'grid', title: 'Composition w/ Red, Blue, Yellow', text: 'Some rectangles. A man next to you whispers, "I could do that." His wife whispers, "But you didn\'t."' },
        { x: 13, kind: 'drip', id: 'drip', title: 'Number 31-ish', text: 'Drips and splatters, wall to wall. It looks exactly like the floor of your apartment after Mika "borrows" the living room.' },
        { x: 15, kind: 'dance', id: 'dance', title: 'The Dancers', text: 'Five figures in a circle, holding hands, all joy. You think: I should text my friends.' },
      ],
    });
    M.furn('sbench', 8, 5); M.obj(8, 5, { type: 'seat_look' }, 2, 1);
    M.furn('sculpture', 12, 6, { col: '#d8473d' }); M.obj(12, 6, { type: 'exhibit', id: 'bicycle', title: 'Wheel on a Stool', text: 'A bicycle wheel bolted to a stool. The placard says it changed art forever. In Bushwick this is just a Tuesday.' });
    M.furn('sculpture', 5, 7, { col: '#3d6fd8' }); M.obj(5, 7, { type: 'exhibit', id: 'bird', title: 'Bird, Probably', text: 'A smooth bronze swoosh. The guard says, "Step back please." You were not that close. You were a little close.' });
  }, { size: () => [17, 11] });

  define('amnh', 'Museum of Natural History', false, function (M, env) {
    gallery(M, env, {
      exitX: 8, to: 'uptown', spot: 'door_amnh', floor: 'tile', floorArg: '#c8b8a0', wall: '#8a6a5a', trim: '#5a4038', shopX: 0, shop: 'amnh_shop', guard: [16, 8],
      art: [
        { x: 1, kind: 'dance', id: 'diorama1', title: 'Diorama: Bison', text: 'Bison on a painted prairie, frozen since 1942. One of them looks tired in a way you understand.', w: 26, h: 13 },
        { x: 15, kind: 'lilies', id: 'diorama2', title: 'Diorama: Gorillas', text: 'A gorilla family in a misty jungle. A kid presses his whole face to the glass. The gorilla has seen worse.', w: 26, h: 13 },
      ],
    });
    M.furn('dino', 4, 4); M.obj(4, 4, { type: 'exhibit', id: 'dino', title: 'Tyrannosaurus', text: 'Sixty-six million years old and still the most intimidating thing in a city that includes brokers. You stand under the jaw. Every New York kid has stood exactly here.' }, 4, 2);
    M.furn('whale', 10, 3); M.solidRect(11, 5, 0, 0);
    M.obj(10, 2, { type: 'exhibit', id: 'whale', title: 'The Blue Whale', text: 'Ninety-four feet of fiberglass whale floats over the hall. People lie on the floor underneath it and just look up. You lie down too. Nobody thinks this is weird. This is the least weird thing you have done all week.' }, 5, 1);
    M.L.base.c.globalAlpha = 0.25; M.L.base.ell(12 * 16 + 4, 6 * 16, 34, 6, '#1b1726'); M.L.base.c.globalAlpha = 1;
    M.obj(10, 6, { type: 'exhibit', id: 'whale', title: 'Under the Whale', text: 'You lie on the cool floor and look up at the whale. The ceiling is blue. For a minute the city is very far away.' }, 5, 1);
    M.furn('pedestal', 16, 4, { item: (L, x, y) => { L.base.ell(x + 8, y + 2, 3, 3, '#8e5bc4'); L.base.px(x + 7, y + 1, '#fff'); L.glow.ell(x + 8, y + 2, 3, 3, '#b080ff'); } });
    M.obj(16, 4, { type: 'exhibit', id: 'gem', title: 'The Star of Somewhere', text: 'A sapphire the size of a golf ball. The placard mentions it was stolen in 1964 by a surfer named Murph and returned in a bus station locker. That is the most New York sentence you have ever read.' });
    M.furn('rope', 3, 6); M.furn('rope', 8, 6);
  }, { size: () => [18, 11] });

  define('met', 'The Met', false, function (M, env) {
    gallery(M, env, {
      exitX: 9, to: 'uptown', spot: 'door_met', floor: 'tile', floorArg: '#d8d0bc', wall: '#a83a3a', trim: '#7a2a2a', shopX: 0, shop: 'met_shop', guard: [9, 4],
      art: [
        { x: 7, kind: 'washington', id: 'washington', title: 'Crossing the River', text: 'It is the size of a studio apartment. Larger, actually. You have seen the studio apartments.', w: 26, h: 13 },
        { x: 10, kind: 'portrait', id: 'portrait', title: 'Madame Somebody', text: 'She stares past you with total contempt. It caused a scandal in 1884. She does not care about that either.' },
        { x: 12, kind: 'lilies', id: 'bridge', title: 'Bridge Over a Pond', text: 'Soft greens and a little arched bridge. A school group sits cross-legged in front of it. One kid says "it\'s blurry" and honestly, yes.' },
      ],
    });
    // Temple wing (left)
    M.tiles('water', 1, 5, 5, 1, 0); M.solidRect(1, 5, 5, 1); M.anim.push({ tile: 'water', x: 1, y: 5, w: 5, h: 1 });
    M.furn('temple', 2, 3); M.obj(2, 3, { type: 'exhibit', id: 'temple', title: 'The Temple', text: 'An entire Egyptian temple, shipped over stone by stone, sitting in a glass room next to a reflecting pool. Two thousand years old. Outside the window: joggers.' }, 3, 2);
    win(M, 1, env, true); win(M, 4, env, true);
    // arms & armor (right)
    M.furn('armor', 14, 4); M.furn('armor', 15, 4); M.furn('armor', 16, 4);
    M.obj(14, 4, { type: 'exhibit', id: 'armor', title: 'Arms & Armor', text: 'A parade of knights on horseback, polished to a mirror. You catch your reflection in a breastplate: tote bag, tired eyes, armor of your own.' }, 3, 1);
    M.furn('rope', 13, 5); M.furn('rope', 17, 5);
    M.furn('sbench', 10, 7); M.obj(10, 7, { type: 'seat_look' }, 2, 1);
    // rooftop stairs
    M.L.base.r(17 * 16, 2 * 16, 16, 16, '#3a3340'); for (let i = 0; i < 4; i++) M.L.base.r(17 * 16 + 1, 2 * 16 + 2 + i * 4, 14, 2, '#8a8f9c');
    M.obj(17, 2, { type: 'metroof' }); M.setSolid(17, 2);
    M.L.base.ctext(17 * 16 + 8, 20, 'ROOF', '#f4f1e8');
  }, { size: () => [18, 11] });

  // ---------- BOOKSTORE ----------
  define('bookstore', 'Dog-Eared Books', false, function (M, env) {
    room(M, { floor: 'wood', floorArg: '#9a7048', wall: '#a8322a', trim: '#7a221c' });
    exit(M, 5, 'union', 'door_bookstore');
    for (let x = 0; x < 12; x++) if (x !== 9 && x !== 10) M.furn('shelf', x, 2, { books: true, seed: x });
    M.obj(0, 2, { type: 'shop', id: 'books' }, 9, 1);
    for (let x = 0; x < 4; x++) { M.furn('shelf', x, 6, { books: true, seed: 20 + x }); }
    M.obj(0, 6, look('STACKS', 'Eighteen miles of books, allegedly. You find a 1987 guide called "New York on $40 a Day." You laugh until a stranger shushes you.'), 4, 1);
    M.furn('books', 6, 6); M.obj(6, 6, look('STAFF PICKS', '"Staff Pick: this one wrecked me —Zoe." "Staff Pick: Zoe is right, I\'m still not okay —Dan." "Staff Pick: a cookbook, because someone here has to be normal —Lin."'));
    M.furn('register', 10, 4, { col: '#5a3d28', top: '#8a5a36' }); M.furn('counter', 9, 4, { col: '#5a3d28', top: '#8a5a36' }); M.furn('counter', 11, 4, { col: '#5a3d28', top: '#8a5a36' });
    M.obj(9, 4, { type: 'shop', id: 'books' }, 3, 1);
    M.furn('couch', 8, 8, { col: '#5a7a5a' }); M.furn('bigplant', 11, 8);
    M.L.base.r(9 * 16, 4, 32, 22, '#2a2238'); wallSign(M, 10 * 16, 8, 'READING', '#f0c43c'); wallSign(M, 10 * 16, 15, 'THURS 7PM', '#f4f1e8');
    M.obj(9, 1, look('FLYER', 'POETRY READING — Thursdays 7 PM. "Bring a poem or bring wine. Ideally both."'), 2, 1);
    M.npcSpots.zoe = { x: 10, y: 3 }; M.npcSpots.browse = { x: 3, y: 4 }; M.npcSpots.browse2 = { x: 7, y: 7 }; M.npcSpots.reader = { x: 6, y: 4 };
    M.light(96, 70, 130, [1, 0.9, 0.7], 0.35, false);
  }, { size: () => [12, 10] });

  // ---------- THE BASEMENT (comedy club) ----------
  define('basement', 'The Basement', false, function (M, env) {
    room(M, { floor: 'wood', floorArg: '#4a3830', wall: '#6b3a34', trim: '#3a2020' });
    exit(M, 9, 'union', 'door_basement');
    Art.wall(M.L.base, 3 * 16, 0, 6 * 16, '#8a4a40', '#5a2a24');
    for (let x = 3; x < 9; x++) for (let y = 2; y < 4; y++) M.furn('stage', x, y);
    for (let j = 0; j < 30; j += 4) for (let i = (j / 4) % 2 * 4; i < 96; i += 8) M.L.base.r(3 * 16 + i, 2 + j, 4, 2, '#a85a4a');
    M.furn('mic', 5, 3); M.furn('stool', 7, 2); M.obj(5, 3, { type: 'mic' }); M.obj(5, 2, { type: 'mic' }); M.obj(6, 3, { type: 'mic' });
    M.spot('stage', 6, 3, 'down');
    [[2, 6], [5, 6], [8, 6], [3, 8], [6, 8]].forEach(([x, y]) => { M.furn('table', x, y, { col: '#3a2a22', item: (p, px, py) => { p.r(px + 6, py + 2, 3, 4, '#f0c43c'); } }); M.furn('stool', x - 1, y); M.furn('stool', x + 1, y); });
    const c = { col: '#3a2a22', top: '#5a3d28' };
    M.furn('counter', 11, 4, c); M.furn('taps', 11, 5, c); M.furn('counter', 11, 6, c); M.obj(11, 4, { type: 'bar', id: 'basement' }, 1, 3);
    M.L.glow.ctext(6 * 16, 6, 'THE BASEMENT', '#ffd060'); M.L.base.ctext(6 * 16, 6, 'THE BASEMENT', '#f0c43c');
    M.furn('table', 0, 3, { col: '#3a2a22', item: (p, x, y) => { p.r(x + 3, y + 3, 10, 6, '#f4f1e8'); p.r(x + 5, y + 5, 6, 1, '#2a2238'); } }); M.obj(0, 3, { type: 'signup' });
    M.npcSpots.host = { x: 1, y: 4 }; M.npcSpots.bar = { x: 10, y: 5 }; M.npcSpots.aud1 = { x: 1, y: 6 }; M.npcSpots.aud2 = { x: 6, y: 6 }; M.npcSpots.aud3 = { x: 9, y: 6 }; M.npcSpots.aud4 = { x: 4, y: 8 }; M.npcSpots.aud5 = { x: 7, y: 8 };
    M.light(6 * 16, 44, 70, [1, 0.9, 0.6], 0.7, false);
    M.dim = 0.5;
  }, { size: () => [12, 10] });

  // ---------- SUBWAY STATION ----------
  // param = station id. Every station is a cutaway: a mezzanine on top (street stairs, fare control,
  // stair heads) and, below it, one or more blocks of platforms and tracks. Stairs join them.
  // A block is a list of tokens: 'P' platform, 'W' dividing wall, 'Q-' / 'Q+' a track (line + direction).
  const ST_W = 38, MEZZ_H = 12, PX0 = 8;
  const DIR_LAB = { A: ['UPTOWN', 'DOWNTOWN & BKLYN'], C: ['UPTOWN', 'DOWNTOWN & BKLYN'], F: ['UPTOWN & QUEENS', 'DOWNTOWN & BKLYN'], Q: ['UPTOWN', 'DOWNTOWN & BKLYN'], L: ['8 AV', 'BROOKLYN'] };
  function stLayout(param) {
    const st = (G.Subway && G.Subway.STATIONS[param]) || {};
    const blocks = st.blocks || [['Q-', 'P', 'Q+']];
    let y = MEZZ_H; const plats = [], tracks = [], walls = [];
    blocks.forEach((blk, bi) => {
      const items = blk.map((tok) => (tok === 'P' ? { k: 'P' } : tok === 'W' ? { k: 'W' } : { k: 'T', line: tok[0], dir: tok[1] === '-' ? -1 : 1 }));
      walls.push({ y, tile: true }); y += 2;
      items.forEach((it, i) => {
        const prev = items[i - 1], next = items[i + 1];
        if (it.k === 'P') {
          it.tAbove = !!(prev && prev.k === 'T'); it.tBelow = !!(next && next.k === 'T');
          it.rows = it.tAbove && it.tBelow ? 5 : it.tAbove ? 4 : 3;
          it.y = y; it.block = bi; it.idx = plats.length; it.sx = 11 + 6 * it.idx; it.tracks = [];
          plats.push(it); y += it.rows;
        } else if (it.k === 'T') { it.row = y; it.block = bi; it.id = 't' + tracks.length; tracks.push(it); y += 3; }
        else { walls.push({ y, tile: true }); y += 2; }
      });
      items.forEach((it, i) => {
        if (it.k !== 'T') return;
        const prev = items[i - 1], next = items[i + 1];
        if (prev && prev.k === 'P') { it.plat = prev; it.kind = 'bot'; it.edge = prev.y + prev.rows - 1; it.y = it.row * 16 - 2; }
        else { it.plat = next; it.kind = 'top'; it.edge = next.y; it.y = it.row * 16 + 2; }
        it.plat.tracks.push(it);
        const lab = (st.lab && st.lab[it.line]) || DIR_LAB[it.line] || ['UPTOWN', 'DOWNTOWN'];
        it.lab = lab[it.dir < 0 ? 0 : 1];
      });
      walls.push({ y, tile: false }); y += 2;
    });
    return { h: y, plats, tracks, walls, st };
  }
  define('station', (param, ctx) => (G.Subway ? G.Subway.stationName(param) : param), false, function (M, env, ctx, param) {
    const lay = stLayout(param);
    const st = Object.assign({ name: param, accent: '#3d6fd8' }, lay.st);
    const acc = st.accent || '#3d6fd8', H = lay.h;
    const p = M.L.base, nm = st.short || st.name;
    p.r(0, 0, ST_W * 16, H * 16, '#17141f'); M.solidRect(0, 0, ST_W, H);
    const tileWall = (x0, y0, w, h) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { p.r(x * 16, y * 16, 16, 16, '#e4e0d4'); for (let j = 0; j < 16; j += 4) { p.r(x * 16, y * 16 + j + 3, 16, 1, '#c8c4b8'); p.r(x * 16 + ((j / 4 + y) % 2 ? 4 : 12), y * 16 + j, 1, 3, '#c8c4b8'); } } };
    const stripe = (x0, w, py) => { p.r(x0 * 16, py, w * 16, 4, acc); p.r(x0 * 16, py, w * 16, 1, sh(acc, 0.3)); p.r(x0 * 16, py + 3, w * 16, 1, sh(acc, -0.3)); };
    const tablets = (py, skip) => { for (let x = 15; x < ST_W - 3; x += 12) { if (skip && skip(x)) continue; const w = Art.textW(nm) + 8; p.r(x * 16 - (w >> 1), py, w, 11, acc); p.r(x * 16 - (w >> 1) + 1, py + 1, w - 2, 9, '#1b1726'); p.ctext(x * 16, py + 3, nm, '#f4f1e8'); } };
    const stairsUp = (x, y) => { // 2x2 flight rising away from the viewer; (x, y) is its top-left tile
      p.r(x * 16, y * 16, 32, 32, '#3a3340'); for (let i = 0; i < 7; i++) p.r(x * 16 + 2, y * 16 + 3 + i * 4, 28, 2, sh('#9c9a96', -0.08 * (6 - i)));
      p.r(x * 16 - 2, y * 16, 2, 32, '#55555f'); p.r(x * 16 + 32, y * 16, 2, 32, '#55555f'); p.r(x * 16 - 2, y * 16, 36, 2, '#55555f');
    };
    const sign = (x, y, txt, lines) => {
      const w = Art.textW(txt) + lines.length * 8 + 10;
      x = G.clamp(x, (w >> 1) + 2, ST_W * 16 - (w >> 1) - 2);
      M.L.over.r(x - (w >> 1), y, w, 10, '#1b1726'); M.L.over.r(x - (w >> 1), y, w, 1, '#f4f1e8');
      let bx = x - (w >> 1) + 5; lines.split('').forEach((l) => { M.L.over.bullet(bx, y + 5, l, LINES[l]); bx += 8; });
      M.L.over.text(bx, y + 3, txt, '#f4f1e8');
      M.L.over.r(x - (w >> 1) + 3, y - 6, 1, 6, '#55555f'); M.L.over.r(x + (w >> 1) - 4, y - 6, 1, 6, '#55555f');
    };
    // ----- mezzanine: wall rows 0-4, floor rows 5-9, stair heads in row 10 -----
    tileWall(0, 0, ST_W, 5); stripe(0, ST_W, 20); tablets(6); stripe(0, ST_W, 4 * 16 + 4);
    M.tiles('concrete', 0, 5, 8, 5, '#8a8884'); M.tiles('concrete', 8, 5, ST_W - 8, 5); M.solidRect(0, 5, ST_W, 5, 0);
    for (let x = 0; x < ST_W; x++) { p.r(x * 16, 10 * 16, 16, 32, '#2a2530'); p.r(x * 16, 10 * 16, 16, 2, '#3a3340'); }
    if (!st.limbo && !st.noExit) {
      p.r(1 * 16, 3 * 16, 32, 32, '#3a3340'); for (let i = 0; i < 7; i++) p.r(1 * 16 + 2, 3 * 16 + 2 + i * 4, 28, 2, sh('#9c9a96', -0.08 * (6 - i)));
      p.r(1 * 16 - 2, 3 * 16, 2, 32, '#55555f'); p.r(3 * 16, 3 * 16, 2, 32, '#55555f');
      M.warp(1, 4, { map: st.map, spot: 'subway_' + param, exit: true }); M.warp(2, 4, { map: st.map, spot: 'subway_' + param, exit: true });
      p.ctext(2 * 16, 2 * 16 + 4, 'EXIT', '#d8473d', '#f4f1e8');
    } else {
      p.r(1 * 16, 3 * 16, 32, 32, '#3a3340'); for (let j = 0; j < 32; j += 3) p.r(16, 3 * 16 + j, 32, 1, '#77777f'); for (let i = 0; i < 32; i += 3) p.r(16 + i, 3 * 16, 1, 32, '#77777f');
      M.obj(1, 4, look('EXIT', st.exitText || 'The exit is gated shut for the night. Somewhere above you, a neighborhood you have never seen is asleep.'), 2, 1);
    }
    M.spot('stairs', 2, 5, 'down');
    M.furn('machine', 4, 5 - 1, { col: '#3d6fd8' }); M.obj(4, 4, { type: 'omny' });
    Art.painting(p, 5 * 16 + 3, 2 * 16 + 6, 'map', 12, 12); M.obj(5, 4, { type: 'subwaymap' }); M.setSolid(5, 4);
    p.r(6 * 16 + 3, 2 * 16 + 6, 11, 14, '#f4f1e8'); p.r(6 * 16 + 4, 2 * 16 + 7, 9, 3, '#f0c43c'); for (let j = 0; j < 4; j++) p.r(6 * 16 + 5, 2 * 16 + 12 + j * 2, 7, 1, '#2a2238');
    M.obj(6, 4, { type: 'servicenotice' }); M.setSolid(6, 4); M.setSolid(4, 4); M.setSolid(0, 4); M.setSolid(3, 4); M.setSolid(7, 4);
    for (const y of [5, 9]) { p.r(7 * 16 + 6, y * 16, 4, 16, '#55555f'); for (let j = 0; j < 16; j += 3) p.r(7 * 16, y * 16 + j, 16, 1, '#77777f'); M.setSolid(7, y); }
    for (const y of [6, 7, 8]) { M.furn('turnstile', 7, y); M.objs['7,' + y] = { type: 'turnstile' }; }
    M.turnstileX = 7;
    M.furn('sbench', 33, 5); M.obj(33, 5, { type: 'bench' }, 2, 1);
    for (let x = 4; x < ST_W; x += 6) M.light(x * 16, 7 * 16 + 8, 90, [0.9, 1, 0.95], 0.22, false);
    // ----- walls, tracks, platforms -----
    lay.walls.forEach((w) => {
      if (w.tile) { tileWall(0, w.y, ST_W, 2); stripe(0, ST_W, w.y * 16 + 20); tablets(w.y * 16 + 6, (x) => lay.plats.some((P) => P.y === w.y + 2 && !P.tAbove && Math.abs(x - P.sx - 1) < 4)); }
      else for (let x = 0; x < ST_W; x++) { p.r(x * 16, w.y * 16, 16, 32, '#2a2530'); p.r(x * 16, w.y * 16, 16, 2, '#3a3340'); }
    });
    lay.tracks.forEach((t) => {
      for (let j = 0; j < 3; j++) for (let x = 0; x < ST_W; x++) Art.tiles[j === 1 ? 'rails' : 'track'](p, x * 16, (t.row + j) * 16, x, t.row + j, env);
      if (t.kind === 'top') p.r(0, t.row * 16, ST_W * 16, 4, '#17141f');
    });
    lay.plats.forEach((P) => {
      const y = P.y, n = P.rows;
      p.r(0, y * 16, PX0 * 16, n * 16, '#2a2530');
      M.tiles('concrete', PX0, y, ST_W - PX0, n); M.solidRect(PX0, y, ST_W - PX0, n, 0);
      if (P.tAbove) M.tiles('platedge', PX0, y, ST_W - PX0, 1, true);
      if (P.tBelow) M.tiles('platedge', PX0, y + n - 1, ST_W - PX0, 1, false);
      // stairs to the mezzanine
      const sx = P.sx; let sy, ay;
      if (P.tAbove) { sy = y + 1; ay = y + 3; } else { sy = y - 2; ay = y; }
      stairsUp(sx, sy); M.setSolid(sx, sy); M.setSolid(sx + 1, sy);
      M.warp(sx, sy + 1, { tp: { x: sx, y: 9, dir: 'up' } }); M.warp(sx + 1, sy + 1, { tp: { x: sx + 1, y: 9, dir: 'up' } });
      // stair head on the mezzanine
      p.r(sx * 16, 10 * 16, 32, 32, '#17141f'); for (let i = 0; i < 6; i++) p.r(sx * 16 + 2, 10 * 16 + 1 + i * 4, 28, 2, sh('#9c9a96', -0.1 * i - 0.05));
      p.r(sx * 16 - 2, 10 * 16 - 6, 2, 30, '#55555f'); p.r(sx * 16 + 32, 10 * 16 - 6, 2, 30, '#55555f');
      M.warp(sx, 10, { tp: { x: sx, y: ay, dir: 'down' } }); M.warp(sx + 1, 10, { tp: { x: sx + 1, y: ay, dir: 'down' } });
      const lines = P.tracks.map((t) => t.line).filter((l, i, a) => a.indexOf(l) === i).join('');
      const labs = P.tracks.map((t) => t.lab).filter((l, i, a) => a.indexOf(l) === i);
      const txt = (st.signs && st.signs[P.idx]) || (labs.length === 1 || labs.join(' & ').length <= 16 ? labs.join(' & ') : 'BOTH DIRECTIONS');
      sign(sx * 16 + 16, (P.idx % 2 ? 8 * 16 + 9 : 7 * 16 + 12), txt, lines);
      P.sign = txt; P.lines = lines;
      if (P.tAbove) { M.L.over.r(sx * 16 + 1, sy * 16 - 9, 30, 8, '#1b1726'); M.L.over.ctext(sx * 16 + 16, sy * 16 - 7, 'EXIT', '#f4f1e8'); }
      else p.ctext(sx * 16 + 16, sy * 16 + 2, 'EXIT', '#d8473d', '#f4f1e8');
      // track signs
      P.tracks.forEach((t) => { const py = t.kind === 'top' ? t.edge * 16 + 2 : (t.edge - 1) * 16 + 4; [15, 27].forEach((x) => sign(x * 16 + (P.tAbove ? 0 : 8), py, t.lab, t.line)); });
      // furniture
      const mid = P.tAbove && P.tBelow ? y + 2 : P.tAbove ? y + 1 : -1;
      if (mid >= 0) for (let x = 14; x < ST_W - 2; x += 6) M.furn('column', x, mid, { col: sh(acc, -0.35), sign: null });
      const by = P.tAbove ? y + (P.tBelow ? 2 : 3) : y;
      M.furn('sbench', 34, by); M.obj(34, by, { type: 'bench' }, 2, 1);
      M.furn('trashcan' in Art.furn ? 'trashcan' : 'crate', 9, P.tAbove ? y + 2 : y, { col: '#3c6b52' });
      P.wy = P.tAbove ? y + 3 : y + 1;
      for (let x = 10; x < ST_W; x += 7) M.light(x * 16, (y + n / 2) * 16, 80, [0.9, 1, 0.95], 0.2, false);
      M.spot('plat' + P.idx, sx, ay, 'down');
    });
    // directory by the turnstiles
    p.r(9 * 16 + 1, 2 * 16 + 5, 30, 20, '#1b1726'); p.r(9 * 16 + 1, 2 * 16 + 5, 30, 1, '#f4f1e8'); p.ctext(10 * 16, 2 * 16 + 8, 'TRAINS', '#f4f1e8');
    { let bx = 10 * 16 - (lay.plats.length > 3 ? 14 : 4 * lay.plats.map((P) => P.lines).join('').length) + 3; const seen = {}; lay.plats.forEach((P) => P.lines.split('').forEach((l) => { if (seen[l]) return; seen[l] = 1; p.bullet(bx, 2 * 16 + 19, l, LINES[l]); bx += 8; })); }
    M.obj(9, 4, look('DIRECTORY', 'Stairs along the mezzanine, left to right: ' + lay.plats.map((P) => P.lines.split('').join('/') + ' ' + P.sign.toLowerCase().replace(/\b(av|bklyn)\b/g, (m) => m[0].toUpperCase() + m.slice(1))).join(' · ') + '.'), 2, 1);
    M.tracks = lay.tracks.map((t) => ({ id: t.id, line: t.line, dir: t.dir, y: t.y, row: t.row, edge: t.edge, kind: t.kind, lab: t.lab, plat: t.plat.idx }));
    M.plats = lay.plats.map((P) => ({ idx: P.idx, y: P.y, rows: P.rows, wy: P.wy, sign: P.sign, lines: P.lines, tracks: P.tracks.map((t) => t.id) }));
    M.platAt = (ty) => M.plats.find((P) => ty >= P.y && ty < P.y + P.rows) || null;
    M.spot('platform', lay.plats[0].sx, lay.plats[0].tAbove ? lay.plats[0].y + 3 : lay.plats[0].y, 'down');
    M.platX = [PX0, ST_W - 1];
    const wx = [16, 21, 28, 31];
    for (let k = 0; k < 4; k++) { const P = lay.plats[k % lay.plats.length]; M.npcSpots['w' + (k + 1)] = { x: wx[k], y: P.wy }; }
    M.npcSpots.busker = { x: 30, y: 6 };
    const lt = lay.tracks[lay.tracks.length - 1]; M.npcSpots.rat = { x: 24, y: lt.row + 1 };
    M.npcSpots.pizza = { x: 33, y: lay.plats[0].wy };
    M.dim = 0.72;
    M.station = param;
  }, { size: (param) => [ST_W, stLayout(param).h] });

  // ---------- SUBWAY CAR ----------
  const CAR_W = 22, CAR_H = 8;
  Maps.CAR_DOORS = [4, 5, 10, 11, 16, 17];
  define('car', (param) => 'On the ' + (param || '?') + ' train', false, function (M, env, ctx, param) {
    const col = LINES[param] || '#9aa0aa';
    const p = M.L.base;
    p.r(0, 0, CAR_W * 16, CAR_H * 16, '#0e0c14'); M.solidRect(0, 0, CAR_W, CAR_H);
    // back wall with windows
    p.r(8, 0, CAR_W * 16 - 16, 34, '#c9ccd4'); p.r(8, 0, CAR_W * 16 - 16, 3, '#e9ecf2'); p.r(8, 30, CAR_W * 16 - 16, 4, '#9aa0aa');
    M.windows = [];
    for (let x = 1; x < CAR_W - 1; x++) {
      const door = Maps.CAR_DOORS.includes(x);
      if (door) { p.r(x * 16, 3, 16, 31, '#b0b4c0'); p.r(x * 16 + 3, 7, 10, 14, '#1b1726'); p.r(x * 16 + (Maps.CAR_DOORS.indexOf(x) % 2 ? 0 : 15), 3, 1, 31, '#77777f'); M.windows.push([x * 16 + 3, 7, 10, 14]); }
      else if (x % 3 !== 0) { p.r(x * 16 + 1, 7, 14, 12, '#1b1726'); M.windows.push([x * 16 + 1, 7, 14, 12]); }
      else { p.r(x * 16 + 2, 6, 12, 13, G.pick(['#f0c43c', '#ee7fb0', '#7dd0ff', '#f4f1e8'], G.hash(x, 3, 9))); p.r(x * 16 + 4, 9, 8, 1, '#2a2238'); p.r(x * 16 + 4, 12, 6, 1, '#2a2238'); p.r(x * 16 + 4, 15, 7, 1, '#2a2238'); }
    }
    // ads strip + line display
    p.r(8, 0, CAR_W * 16 - 16, 4, '#2a2238');
    // floor
    for (let y = 2; y < 6; y++) for (let x = 0; x < CAR_W; x++) { const fx = x * 16, fy = y * 16; p.r(fx, fy, 16, 16, '#3a3a48'); p.speck(fx, fy, 16, 16, '#55556a', 0.12, x * 7 + y * 3); p.speck(fx, fy, 16, 16, '#2a2a36', 0.08, x * 3 + y * 11); }
    p.r(0, 2 * 16, 8, 64, '#77777f'); p.r(CAR_W * 16 - 8, 2 * 16, 8, 64, '#77777f');
    M.solidRect(1, 2, CAR_W - 2, 4, 0);
    // seats along back wall (row 2)
    M.seats = [];
    for (let x = 1; x < CAR_W - 1; x++) {
      if (Maps.CAR_DOORS.includes(x)) continue;
      const sx = x * 16, sy = 2 * 16;
      p.r(sx, sy - 2, 16, 14, sh(col, -0.05) === col ? '#e8a030' : (param === 'L' ? '#7a8a9a' : '#e8a030'));
      p.r(sx, sy - 2, 16, 14, param === 'L' || param === 'Q' ? '#5a8fc0' : '#e8a030'); p.r(sx, sy - 2, 16, 3, param === 'L' || param === 'Q' ? '#7fb0e0' : '#f0c060'); p.r(sx, sy + 9, 16, 3, param === 'L' || param === 'Q' ? '#3a6a98' : '#b87818'); p.r(sx + 15, sy - 2, 1, 14, '#00000022');
      M.seats.push({ x, y: 2 }); M.objs[x + ',2'] = { type: 'seat' }; M.setSolid(x, 2);
    }
    // near wall (bottom) row 6: low wall w/ door gaps
    for (let x = 0; x < CAR_W; x++) { p.r(x * 16, 6 * 16, 16, 10, '#9aa0aa'); p.r(x * 16, 6 * 16, 16, 2, '#c9ccd4'); p.r(x * 16, 6 * 16 + 10, 16, 22, '#0e0c14'); }
    // poles (over)
    for (const x of [3, 7, 9, 13, 15, 19]) { M.L.over.r(x * 16 + 7, 2 * 16 - 8, 2, 4 * 16 + 4, '#d8dce4'); M.L.over.r(x * 16 + 7, 2 * 16 - 8, 1, 4 * 16 + 4, '#f4f6fa'); }
    M.L.over.r(8, 2 * 16 - 9, CAR_W * 16 - 16, 2, '#d8dce4');
    M.doorTiles = Maps.CAR_DOORS.map((x) => ({ x, y: 6 }));
    Maps.paintCarDoors(M, false);
    M.spot('board', 10, 5, 'up');
    M.npcSpots.dance = { x: 8, y: 4 };
    M.light(CAR_W * 8, 64, 220, [1, 1, 0.92], 0.2, false);
    M.dim = 0.9;
    M.line = param;
  }, { size: () => [CAR_W, CAR_H] });
  Maps.paintCarDoors = function (M, open) {
    const p = M.L.base;
    M.doorTiles.forEach((d, i) => {
      const x = d.x * 16, y = d.y * 16;
      if (open) { p.r(x, y, 16, 32, '#8a8884'); p.r(x, y, 16, 3, '#e6c23a'); p.r(x, y + 14, 16, 18, '#9c9a96'); M.setSolid(d.x, d.y, 0); }
      else { p.r(x, y, 16, 10, '#b0b4c0'); p.r(x + (i % 2 ? 0 : 15), y, 1, 10, '#55555f'); p.r(x, y, 16, 2, '#d8dce4'); p.r(x, y + 10, 16, 22, '#0e0c14'); M.setSolid(d.x, d.y, 1); }
    });
    M.doorsOpen = open;
  };
})();
