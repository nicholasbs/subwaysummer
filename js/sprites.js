// Procedural sprites: people, animals, vehicles, trains, icons, emotes.
(function () {
  'use strict';
  const sh = G.shade, Art = G.Art;
  const INK = '#2a2238';
  const FW = 16, FH = 24;

  Art.SKIN = ['#f6d3b0', '#e8b890', '#c98e62', '#9a6642', '#6e4428'];
  Art.HAIR = ['#2a2238', '#5a3d28', '#8a5a36', '#d8a85a', '#b8482e', '#9aa0aa', '#ee7fb0', '#3d6fd8', '#2fa7a0', '#f4f1e8'];

  function outline(ctx, w, h, col) {
    const img = ctx.getImageData(0, 0, w, h), d = img.data, src = new Uint8ClampedArray(d);
    const [r, g, b] = G.hex2rgb(col || INK);
    const A = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : src[(y * w + x) * 4 + 3]);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (A(x, y)) continue;
      if (A(x - 1, y) || A(x + 1, y) || A(x, y - 1) || A(x, y + 1)) { const i = (y * w + x) * 4; d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255; }
    }
    ctx.putImageData(img, 0, 0);
  }
  Art.outline = outline;

  // draw one frame at painter origin. dir: 0 down, 1 left, 2 right(mirrored by caller), 3 up. fr: 0 stand,1,2 walk, 3 sit
  function drawPerson(p, s, dir, fr, season) {
    const skin = s.skin, skinD = sh(skin, -0.22);
    const hair = s.hair, hairD = sh(hair, -0.3), hairL = sh(hair, 0.25);
    let top = s.top, bottom = s.bottom, shoes = s.shoes || '#3a3340';
    let longSleeve = !s.shortSleeve, shorts = !!s.shorts;
    if (season === 'winter' && !s.indoor) { top = s.coat || sh(s.top, -0.25); longSleeve = true; shorts = false; }
    else if (season === 'summer' && !s.formal) { longSleeve = false; if (s.summerShorts) shorts = true; }
    if (s.pantsless) { bottom = '#f4f1e8'; shorts = true; }
    const topD = sh(top, -0.25), botD = sh(bottom, -0.25);
    const bob = fr === 1 || fr === 2 ? 1 : 0;
    const sit = fr === 3;
    const yo = sit ? 2 : 0; // y offset for seated
    const side = dir === 1;
    const up = dir === 3;

    // ---- legs ----
    const ly = 18 + yo;
    if (!side) {
      const lUp = fr === 1 ? 1 : 0, rUp = fr === 2 ? 1 : 0;
      const legH = sit ? 2 : 4;
      const drawLeg = (x, lift) => {
        const hgt = legH - lift;
        if (s.skirt && !sit) { p.r(x, ly + 1, 3, hgt - 1, skin); }
        else if (shorts) { p.r(x, ly, 3, 2, bottom); p.r(x, ly + 2, 3, Math.max(0, hgt - 2), skin); }
        else p.r(x, ly, 3, hgt, bottom);
        p.r(x, ly + hgt, 3, 1, shoes);
      };
      drawLeg(5, lUp); drawLeg(8, rUp);
      if (!shorts && !s.skirt) p.r(7, ly, 2, 1, botD);
      if (s.skirt) { p.r(4, ly - 1, 8, 3, bottom); p.r(4, ly + 1, 8, 1, botD); }
    } else {
      if (fr === 1 || fr === 2) {
        const f = fr === 1;
        // front leg (toward facing = left)
        p.r(f ? 4 : 6, ly, 3, 3, bottom); p.r(f ? 3 : 6, ly + 3, 3, 1, shoes);
        p.r(f ? 9 : 7, ly, 3, f ? 3 : 4, botD); p.r(f ? 10 : 7, ly + (f ? 3 : 4), 3, 1, shoes);
        if (shorts || s.skirt) { p.r(f ? 4 : 6, ly + 2, 3, 1, skin); p.r(f ? 9 : 7, ly + 2, 3, 1, skinD); }
      } else {
        const legH = sit ? 2 : 4;
        p.r(6, ly, 4, legH, bottom); if (shorts || s.skirt) p.r(6, ly + 2, 4, Math.max(0, legH - 2), skin);
        p.r(5, ly + legH, 5, 1, shoes);
      }
      if (s.skirt) p.r(5, ly - 1, 6, 3, bottom);
    }

    // ---- torso ----
    const ty = 11 + yo - bob * 0; // keep torso stable; head bobs
    if (!side) {
      p.r(4, ty, 8, 7, top); p.r(4, ty + 6, 8, 1, topD);
      // arms
      const aL = fr === 1 ? -1 : 0, aR = fr === 2 ? -1 : 0;
      p.r(3, ty + 1, 1, 5 + aL, longSleeve ? topD : skin); p.r(12, ty + 1, 1, 5 + aR, longSleeve ? topD : skin);
      if (!longSleeve) { p.px(3, ty + 1, top); p.px(12, ty + 1, top); }
      p.px(3, ty + 5 + aL, skin); p.px(12, ty + 5 + aR, skin);
      if (!up) {
        if (s.tie) { p.r(7, ty, 2, 1, '#f4f1e8'); p.r(7, ty + 1, 1, 4, s.tie); p.px(8, ty + 1, '#f4f1e8'); }
        else if (s.vneck) { p.px(7, ty, skin); p.px(8, ty, skin); }
        if (s.apron) { p.r(5, ty + 2, 6, 5, s.apron); p.px(5, ty + 1, s.apron); p.px(10, ty + 1, s.apron); }
        if (s.stripe) { p.r(4, ty + 2, 8, 1, s.stripe); p.r(4, ty + 4, 8, 1, s.stripe); }
        if (s.logo) { p.r(7, ty + 2, 2, 2, s.logo); }
        if (s.jacket) { p.r(4, ty, 2, 7, s.jacket); p.r(10, ty, 2, 7, s.jacket); p.r(3, ty + 1, 1, 4 + aL, sh(s.jacket, -0.2)); p.r(12, ty + 1, 1, 4 + aR, sh(s.jacket, -0.2)); }
      } else {
        if (s.jacket) { p.r(4, ty, 8, 7, s.jacket); p.r(3, ty + 1, 1, 4 + aL, sh(s.jacket, -0.2)); p.r(12, ty + 1, 1, 4 + aR, sh(s.jacket, -0.2)); }
        if (s.bag) { p.r(5, ty + 1, 6, 5, s.bag); p.r(5, ty + 1, 6, 1, sh(s.bag, 0.3)); }
      }
      if (season === 'winter' && !s.indoor && s.scarf !== false) { const sc = s.scarf || '#d8473d'; p.r(4, ty, 8, 2, sc); if (!up) p.r(9, ty + 2, 2, 3, sh(sc, -0.15)); }
    } else {
      p.r(5, ty, 6, 7, top); p.r(5, ty + 6, 6, 1, topD); p.r(10, ty, 1, 7, topD);
      if (s.jacket) { p.r(5, ty, 6, 7, s.jacket); p.r(5, ty, 2, 7, top); }
      if (s.apron) p.r(5, ty + 2, 2, 5, s.apron);
      if (s.bag) { p.r(10, ty + 1, 3, 5, s.bag); }
      // arm swings
      const ax = fr === 1 ? 6 : fr === 2 ? 8 : 7;
      p.r(ax, ty + 1, 2, 4, longSleeve ? topD : skin); if (!longSleeve) p.r(ax, ty + 1, 2, 1, top); p.r(ax, ty + 5, 2, 1, skin);
      if (season === 'winter' && !s.indoor && s.scarf !== false) { const sc = s.scarf || '#d8473d'; p.r(5, ty, 6, 2, sc); p.r(10, ty + 1, 2, 4, sh(sc, -0.15)); }
    }

    // ---- head ----
    const hy = 1 + yo + bob;
    const head = (col) => { p.r(5, hy, 6, 1, col); p.r(4, hy + 1, 8, 1, col); p.r(3, hy + 2, 10, 7, col); p.r(4, hy + 9, 8, 1, col); };
    head(skin);
    const hs = s.hairStyle || 'short';
    const bald = hs === 'bald';
    if (up) {
      if (!bald) { head(hair); p.r(4, hy + 9, 8, 1, skin); p.r(3, hy + 8, 10, 1, hs === 'buzz' ? skin : hair); p.r(5, hy + 1, 3, 1, hairL); }
      else { p.px(6, hy + 1, sh(skin, 0.3)); }
      if (hs === 'buzz') { p.r(3, hy + 6, 10, 3, skin); }
    } else if (!side) {
      p.r(4, hy + 9, 8, 1, skinD);
      // eyes
      p.r(5, hy + 6, 1, 2, INK); p.r(10, hy + 6, 1, 2, INK);
      p.px(4, hy + 8, sh(skin, -0.08)); p.px(11, hy + 8, sh(skin, -0.08));
      if (s.blush !== false) { p.px(4, hy + 8, G.mix(skin, '#e86a6a', 0.35)); p.px(11, hy + 8, G.mix(skin, '#e86a6a', 0.35)); }
      if (!bald) {
        p.r(5, hy, 6, 1, hair); p.r(4, hy + 1, 8, 1, hair); p.r(3, hy + 2, 10, hs === 'buzz' ? 1 : 3, hair);
        if (hs !== 'buzz') { p.px(3, hy + 5, hair); p.px(12, hy + 5, hair); p.px(4, hy + 5, hair); p.px(7, hy + 5, hair); p.px(11, hy + 5, hair); p.px(3, hy + 6, hair); p.px(12, hy + 6, hair); }
        p.r(5, hy + 1, 3, 1, hairL);
      } else p.px(6, hy + 1, sh(skin, 0.3));
      if (s.glasses) { p.r(4, hy + 6, 3, 2, s.glasses); p.r(9, hy + 6, 3, 2, s.glasses); p.px(7, hy + 6, s.glasses); p.px(8, hy + 6, s.glasses); p.px(5, hy + 6, '#cfe8fa'); p.px(10, hy + 6, '#cfe8fa'); p.px(5, hy + 7, INK); p.px(10, hy + 7, INK); }
      if (s.beard) { p.r(4, hy + 8, 8, 2, s.beard); p.r(3, hy + 7, 1, 2, s.beard); p.r(12, hy + 7, 1, 2, s.beard); p.r(7, hy + 8, 2, 1, skinD); }
      if (s.stache) p.r(6, hy + 8, 4, 1, s.stache);
      if (s.lips) p.r(7, hy + 9, 2, 1, s.lips);
    } else { // side (facing left)
      p.r(4, hy + 9, 8, 1, skinD);
      p.r(4, hy + 6, 1, 2, INK);
      if (s.blush !== false) p.px(5, hy + 8, G.mix(skin, '#e86a6a', 0.35));
      if (!bald) {
        p.r(5, hy, 6, 1, hair); p.r(4, hy + 1, 8, 1, hair); p.r(3, hy + 2, 10, hs === 'buzz' ? 1 : 3, hair);
        if (hs !== 'buzz') { p.r(8, hy + 5, 5, 2, hair); p.r(10, hy + 7, 3, 2, hair); p.px(3, hy + 5, hair); }
        p.r(5, hy + 1, 3, 1, hairL);
      }
      if (s.glasses) { p.r(3, hy + 6, 3, 2, s.glasses); p.px(4, hy + 6, '#cfe8fa'); p.px(4, hy + 7, INK); p.r(6, hy + 6, 4, 1, s.glasses); }
      if (s.beard) { p.r(3, hy + 8, 5, 2, s.beard); }
      if (s.stache) p.r(3, hy + 8, 3, 1, s.stache);
    }
    // hair extras
    if (!bald) {
      if (hs === 'long') {
        if (up) { p.r(3, hy + 8, 10, 5, hair); p.r(4, hy + 13, 8, 1, hairD); }
        else if (side) { p.r(9, hy + 7, 4, 6, hair); p.r(10, hy + 13, 3, 1, hairD); }
        else { p.r(3, hy + 6, 1, 7, hair); p.r(12, hy + 6, 1, 7, hair); p.r(2, hy + 4, 1, 8, hair); p.r(13, hy + 4, 1, 8, hair); }
      } else if (hs === 'bob') {
        if (up) { p.r(3, hy + 8, 10, 2, hair); p.r(2, hy + 4, 12, 5, hair); }
        else if (side) { p.r(9, hy + 7, 4, 3, hair); }
        else { p.r(2, hy + 3, 1, 7, hair); p.r(13, hy + 3, 1, 7, hair); p.r(3, hy + 6, 1, 4, hair); p.r(12, hy + 6, 1, 4, hair); }
      } else if (hs === 'bun') {
        p.r(6, hy - 2, 4, 2, hair); p.px(7, hy - 2, hairL);
      } else if (hs === 'pony') {
        if (up) { p.r(7, hy + 6, 2, 8, hair); p.r(7, hy + 5, 2, 1, s.tieCol || '#d8473d'); }
        else if (side) { p.r(12, hy + 3, 2, 3, hair); p.r(13, hy + 5, 2, 6, hair); }
        else { p.r(12, hy + 1, 2, 2, hair); p.r(13, hy + 3, 1, 6, hair); }
      } else if (hs === 'afro') {
        p.r(4, hy - 2, 8, 2, hair); p.r(2, hy - 1, 12, 3, hair); p.r(1, hy + 1, 2, 5, hair); p.r(13, hy + 1, 2, 5, hair); p.px(5, hy - 1, hairL); p.px(9, hy, hairL); p.px(3, hy + 2, hairL);
        if (up) p.r(2, hy + 2, 12, 6, hair);
      } else if (hs === 'spiky') {
        p.px(5, hy - 1, hair); p.px(7, hy - 1, hair); p.px(8, hy - 2, hair); p.px(10, hy - 1, hair); p.px(7, hy - 2, hair);
      } else if (hs === 'curly') {
        p.r(3, hy - 1, 10, 2, hair); p.px(2, hy + 1, hair); p.px(13, hy + 1, hair); p.px(2, hy + 3, hair); p.px(13, hy + 3, hair); p.px(4, hy - 1, hairL); p.px(8, hy - 1, hairL); p.px(11, hy, hairL);
        if (!up && !side) { p.px(5, hy + 5, hair); p.px(9, hy + 5, hair); }
      }
    }
    // hats
    if (s.hat) {
      const hc = s.hat, hcD = sh(hc, -0.25);
      if (s.hatType === 'cap') {
        p.r(5, hy, 6, 1, hc); p.r(4, hy + 1, 8, 1, hc); p.r(3, hy + 2, 10, 2, hc);
        if (!up && !side) p.r(3, hy + 4, 10, 1, hcD); else if (side) p.r(1, hy + 4, 6, 1, hcD); else p.r(4, hy + 4, 8, 1, hcD);
      } else if (s.hatType === 'hardhat') {
        p.r(4, hy - 1, 8, 2, hc); p.r(3, hy + 1, 10, 2, hc); p.r(2, hy + 3, 12, 1, hcD); p.r(7, hy - 1, 2, 3, sh(hc, 0.3));
      } else { // beanie
        p.r(5, hy - 1, 6, 1, hc); p.r(4, hy, 8, 1, hc); p.r(3, hy + 1, 10, 3, hc); p.r(3, hy + 4, 10, 1, hcD); p.px(7, hy - 2, sh(hc, 0.3)); p.px(8, hy - 2, sh(hc, 0.3));
      }
    } else if (season === 'winter' && !s.indoor && s.winterHat) {
      const hc = s.winterHat; p.r(5, hy - 1, 6, 1, hc); p.r(4, hy, 8, 1, hc); p.r(3, hy + 1, 10, 3, hc); p.r(3, hy + 4, 10, 1, sh(hc, -0.25));
    }
    if (s.headphones) { p.r(4, hy - 1, 8, 1, '#2a2238'); p.r(2, hy + 4, 2, 4, s.headphones); if (!side) p.r(12, hy + 4, 2, 4, s.headphones); }
    if (s.costume === 'santa') { p.r(4, hy - 1, 8, 2, '#d8473d'); p.r(3, hy + 1, 10, 2, '#d8473d'); p.r(3, hy + 3, 10, 1, '#f4f1e8'); p.px(11, hy - 2, '#f4f1e8'); p.px(12, hy - 2, '#f4f1e8'); }
    if (s.costume === 'witch') { p.r(7, hy - 4, 2, 2, '#3a2a4a'); p.r(6, hy - 2, 4, 2, '#3a2a4a'); p.r(4, hy, 8, 2, '#3a2a4a'); p.r(2, hy + 2, 12, 1, '#3a2a4a'); }
    if (s.costume === 'ears') { p.r(4, hy - 2, 2, 3, '#f4f1e8'); p.r(10, hy - 2, 2, 3, '#f4f1e8'); p.px(4, hy - 1, '#ee7fb0'); p.px(11, hy - 1, '#ee7fb0'); }
  }

  const sheetCache = {};
  // returns canvas 64x96 : cols = frames (stand, walk1, walk2, sit), rows = dirs (down,left,right,up)
  Art.charSheet = function (spec, season) {
    const key = JSON.stringify(spec) + '|' + (spec.indoor ? '' : season || '');
    if (sheetCache[key]) return sheetCache[key];
    const cv = G.makeCanvas(FW * 4, FH * 4), ctx = cv.getContext('2d');
    const tmp = G.makeCanvas(FW, FH), tctx = tmp.getContext('2d', { willReadFrequently: true });
    for (let dir = 0; dir < 4; dir++) for (let fr = 0; fr < 4; fr++) {
      tctx.clearRect(0, 0, FW, FH);
      const p = new Art.Painter(tctx, 0, 0);
      drawPerson(p, spec, dir === 2 ? 1 : dir, fr, season);
      outline(tctx, FW, FH);
      ctx.save();
      if (dir === 2) { ctx.translate((fr + 1) * FW, dir * FH); ctx.scale(-1, 1); ctx.drawImage(tmp, 0, 0); }
      else ctx.drawImage(tmp, fr * FW, dir * FH);
      ctx.restore();
    }
    return (sheetCache[key] = cv);
  };
  // 2x-scaled head portrait canvas (32x28)
  Art.portrait = function (spec, season) {
    const sheet = Art.charSheet(spec, season);
    const cv = G.makeCanvas(48, 48), ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = spec.portraitBg || '#3a4a68'; ctx.fillRect(0, 0, 48, 48);
    ctx.drawImage(sheet, 0, 0, 16, 16, 0, 2, 48, 48);
    return cv;
  };

  // random pedestrian spec
  Art.randomPerson = function (r, flavor) {
    r = r || Math.random;
    const tops = ['#d8473d', '#3d6fd8', '#3fa652', '#f0c43c', '#8e5bc4', '#ee8a2e', '#2a2238', '#f4f1e8', '#2fa7a0', '#ee7fb0', '#5a5d6a', '#7d4a3a'];
    const bots = ['#3a4a68', '#2a2238', '#5a5d6a', '#7d6a4a', '#3d5a8a', '#4a3a34', '#c8c4ba'];
    const s = {
      skin: G.pick(Art.SKIN, r()), hair: G.pick(Art.HAIR.slice(0, 6), r()),
      hairStyle: G.pick(['short', 'short', 'long', 'bob', 'bun', 'pony', 'afro', 'buzz', 'bald', 'curly', 'spiky'], r()),
      top: G.pick(tops, r()), bottom: G.pick(bots, r()), shoes: G.pick(['#3a3340', '#f4f1e8', '#7d4a3a', '#d8473d'], r()),
    };
    if (r() < 0.2) s.glasses = '#2a2238';
    if (r() < 0.15 && s.hairStyle !== 'long' && s.hairStyle !== 'bob') s.beard = s.hair;
    if (r() < 0.15) { s.hat = G.pick(tops, r()); s.hatType = r() < 0.5 ? 'cap' : 'beanie'; }
    if (r() < 0.25) s.skirt = true;
    if (r() < 0.3) s.summerShorts = true;
    if (r() < 0.2) s.bag = G.pick(['#2a2238', '#7d4a3a', '#3d6fd8', '#d8473d'], r());
    if (r() < 0.15) s.headphones = G.pick(['#f4f1e8', '#2a2238', '#d8473d'], r());
    s.winterHat = r() < 0.6 ? G.pick(tops, r()) : null;
    s.coat = G.pick(['#2a2238', '#3a4a68', '#5a5d6a', '#7d4a3a', '#3f6b4a', '#a83a3a', '#c8a86a'], r());
    if (flavor === 'suit') { s.top = G.pick(['#3a4a68', '#2a2238', '#5a5d6a'], r()); s.bottom = s.top; s.tie = G.pick(['#d8473d', '#3d6fd8', '#f0c43c'], r()); s.formal = true; s.skirt = false; s.summerShorts = false; s.hat = null; }
    if (flavor === 'tourist') { s.hat = '#f4f1e8'; s.hatType = 'cap'; s.top = G.pick(['#f0c43c', '#ee7fb0', '#2fa7a0'], r()); s.logo = '#d8473d'; s.summerShorts = true; s.bag = '#3d6fd8'; }
    if (flavor === 'hip') { s.hair = G.pick(Art.HAIR, r()); s.hat = r() < 0.4 ? G.pick(['#ee8a2e', '#2a2238', '#3fa652'], r()) : null; s.hatType = 'beanie'; s.top = G.pick(['#2a2238', '#f4f1e8', '#7d4a3a', '#3f6b4a'], r()); }
    return s;
  };

  // ---------- animals ----------
  // dog sheet: 32x64 (2 frames x 4 dirs), 16x16 frames
  Art.dogSheet = function (spec) {
    const key = 'dog' + JSON.stringify(spec);
    if (sheetCache[key]) return sheetCache[key];
    const cv = G.makeCanvas(32, 64), ctx = cv.getContext('2d');
    const tmp = G.makeCanvas(16, 16), t = tmp.getContext('2d');
    const c = spec.col, c2 = spec.col2 || sh(c, -0.25), big = spec.big ? 1 : 0;
    for (let dir = 0; dir < 4; dir++) for (let fr = 0; fr < 2; fr++) {
      t.clearRect(0, 0, 16, 16);
      const p = new Art.Painter(t, 0, 0);
      const d = dir === 2 ? 1 : dir;
      if (d === 1) { // facing left
        p.r(5, 8 - big, 8, 4 + big, c); p.r(2, 5 - big, 5, 5, c); p.r(1, 7 - big, 2, 2, spec.snout || c2); p.px(1, 7 - big, INK); p.px(3, 6 - big, INK);
        p.r(5, 4 - big, 2, 3, c2); p.r(13, 6 - big + fr, 1, 3, c2); if (spec.spot) p.r(8, 8 - big, 3, 2, c2);
        p.r(5 + fr, 12, 2, 2, c); p.r(10 - fr, 12, 2, 2, c2); p.r(6 - fr, 12, 1, 2, c2); p.r(11 + fr, 12, 1, 2, c);
      } else if (d === 0) {
        p.r(5, 7, 6, 5, c); p.r(4, 4 - big, 8, 6, c); p.r(6, 8 - big, 4, 2, spec.snout || c2); p.px(7, 8 - big, INK); p.px(8, 8 - big, INK); p.px(5, 6 - big, INK); p.px(10, 6 - big, INK);
        p.r(3, 3 - big, 2, 4, c2); p.r(11, 3 - big, 2, 4, c2); p.r(5, 12, 2, 2 - fr, c); p.r(9, 12, 2, 1 + fr, c);
      } else {
        p.r(5, 6, 6, 7, c); p.r(4, 3 - big, 8, 5, c); p.r(3, 3 - big, 2, 3, c2); p.r(11, 3 - big, 2, 3, c2); p.r(7 + fr, 11, 2, 4, c2); p.r(5, 13, 2, 1 + fr, c); p.r(9, 13, 2, 2 - fr, c); if (spec.spot) p.r(7, 7, 3, 2, c2);
      }
      if (spec.collar) { if (d === 1) p.r(6, 7 - big, 1, 3, spec.collar); else if (d === 0) p.r(5, 10 - big, 6, 1, spec.collar); }
      outline(t, 16, 16);
      ctx.save();
      if (dir === 2) { ctx.translate((fr + 1) * 16, dir * 16); ctx.scale(-1, 1); ctx.drawImage(tmp, 0, 0); } else ctx.drawImage(tmp, fr * 16, dir * 16);
      ctx.restore();
    }
    return (sheetCache[key] = cv);
  };
  // cat: 2 frames (sit, tail flick) 16x16
  Art.catSheet = function (col, col2) {
    const key = 'cat' + col + col2;
    if (sheetCache[key]) return sheetCache[key];
    const cv = G.makeCanvas(32, 16), ctx = cv.getContext('2d');
    for (let fr = 0; fr < 2; fr++) {
      const tmp = G.makeCanvas(16, 16), t = tmp.getContext('2d'), p = new Art.Painter(t, 0, 0);
      p.r(5, 8, 7, 6, col); p.r(4, 4, 7, 5, col); p.px(4, 3, col); p.px(5, 3, col); p.px(9, 3, col); p.px(10, 3, col);
      p.px(5, 6, '#3fa652'); p.px(9, 6, '#3fa652'); p.px(7, 7, '#ee7fb0'); p.r(5, 9, 4, 3, col2 || '#f4f1e8');
      if (fr) { p.r(12, 9, 1, 4, col); p.px(13, 8, col); } else { p.r(12, 12, 2, 1, col); p.px(13, 11, col); }
      p.r(4, 4, 3, 1, sh(col, -0.3)); p.r(6, 13, 2, 1, '#f4f1e8'); p.r(9, 13, 2, 1, '#f4f1e8');
      outline(t, 16, 16); ctx.drawImage(tmp, fr * 16, 0);
    }
    return (sheetCache[key] = cv);
  };
  // pigeon: 4 frames 8x8: stand, peck, fly1, fly2
  Art.pigeonSheet = function () {
    if (sheetCache.pigeon) return sheetCache.pigeon;
    const cv = G.makeCanvas(48, 10), ctx = cv.getContext('2d');
    for (let fr = 0; fr < 4; fr++) {
      const tmp = G.makeCanvas(12, 10), t = tmp.getContext('2d'), p = new Art.Painter(t, 0, 0);
      if (fr < 2) { p.r(3, 4, 5, 3, '#8a8f9c'); p.r(7, 5, 2, 1, '#6c707c'); p.r(2, 2 + fr * 2, 2, 2, '#6f7f8a'); p.px(1, 3 + fr * 2, '#ee8a2e'); p.px(3, 4, '#5fa08a'); p.px(4, 7, '#d8473d'); p.px(6, 7, '#d8473d'); }
      else { p.r(3, 4, 5, 2, '#8a8f9c'); p.r(2, 3, 2, 2, '#6f7f8a'); p.px(1, 4, '#ee8a2e'); if (fr === 2) { p.r(4, 1, 3, 3, '#b0b4c0'); p.px(5, 0, '#b0b4c0'); } else { p.r(4, 6, 3, 2, '#b0b4c0'); } }
      outline(t, 12, 10); ctx.drawImage(tmp, fr * 12, 0);
    }
    return (sheetCache.pigeon = cv);
  };
  Art.ratSheet = function () {
    if (sheetCache.rat) return sheetCache.rat;
    const cv = G.makeCanvas(24, 8), ctx = cv.getContext('2d');
    for (let fr = 0; fr < 2; fr++) {
      const tmp = G.makeCanvas(12, 8), t = tmp.getContext('2d'), p = new Art.Painter(t, 0, 0);
      p.r(3, 3, 5, 3, '#6b5a50'); p.r(1, 4, 2, 2, '#6b5a50'); p.px(1, 4, INK); p.px(3, 2, '#8a7a70'); p.r(8, 4 + fr, 3, 1, '#c89a9a'); p.px(4 + fr, 6, '#c89a9a'); p.px(6 - fr, 6, '#c89a9a');
      outline(t, 12, 8); ctx.drawImage(tmp, fr * 12, 0);
    }
    return (sheetCache.rat = cv);
  };
  // pizza rat special: rat dragging a slice (2 frames, 20x10)
  Art.pizzaRatSheet = function () {
    if (sheetCache.prat) return sheetCache.prat;
    const cv = G.makeCanvas(40, 10), ctx = cv.getContext('2d');
    for (let fr = 0; fr < 2; fr++) {
      const tmp = G.makeCanvas(20, 10), t = tmp.getContext('2d'), p = new Art.Painter(t, 0, 0);
      p.r(3, 4, 5, 3, '#6b5a50'); p.r(1, 5, 2, 2, '#6b5a50'); p.px(1, 5, INK); p.px(3, 3, '#8a7a70'); p.px(4 + fr, 7, '#c89a9a'); p.px(6 - fr, 7, '#c89a9a');
      for (let i = 0; i < 7; i++) p.r(8 + i, 3 + (i >> 1), 1, 6 - i + (i >> 1) - (i > 4 ? 1 : 0), i < 2 ? '#d8a06a' : '#f0c43c');
      p.px(11, 5, '#d8473d'); p.px(13, 6, '#d8473d');
      outline(t, 20, 10); ctx.drawImage(tmp, fr * 20, 0);
    }
    return (sheetCache.prat = cv);
  };
  Art.squirrelSheet = function () {
    if (sheetCache.sq) return sheetCache.sq;
    const cv = G.makeCanvas(24, 12), ctx = cv.getContext('2d');
    for (let fr = 0; fr < 2; fr++) {
      const tmp = G.makeCanvas(12, 12), t = tmp.getContext('2d'), p = new Art.Painter(t, 0, 0);
      p.r(3, 6, 4, 4, '#8a7a70'); p.r(2, 4 - fr, 3, 3, '#8a7a70'); p.px(2, 5 - fr, INK); p.r(7, 3, 3, 6, '#a89a8a'); p.r(8, 2, 2, 2, '#a89a8a'); p.px(3, 10, '#6b5a50'); p.px(6, 10, '#6b5a50');
      outline(t, 12, 12); ctx.drawImage(tmp, fr * 12, 0);
    }
    return (sheetCache.sq = cv);
  };

  // ---------- vehicles ----------
  // horizontal car facing right. kind: taxi|car|suv|van|bus|truck
  Art.vehicle = function (kind, col) {
    const key = 'veh' + kind + col;
    if (sheetCache[key]) return sheetCache[key];
    const bus = kind === 'bus', truck = kind === 'truck', van = kind === 'van';
    const w = bus ? 52 : truck ? 44 : van ? 34 : 30, h = bus || truck ? 24 : 20;
    const cv = G.makeCanvas(w, h), ctx = cv.getContext('2d'), p = new Art.Painter(ctx, 0, 0);
    const c = col || (kind === 'taxi' ? '#f2c230' : '#3d6fd8'), cD = sh(c, -0.25), cL = sh(c, 0.3);
    if (bus) {
      p.r(1, 2, 50, 18, c); p.r(1, 2, 50, 6, '#e9ecf2'); p.r(1, 2, 50, 1, '#fff'); p.r(1, 15, 50, 2, cD);
      for (let i = 0; i < 6; i++) p.r(4 + i * 7, 9, 5, 5, '#3a4a68'), p.px(5 + i * 7, 10, '#8fa8cc');
      p.r(45, 8, 5, 7, '#3a4a68'); p.r(3, 17, 46, 2, '#3d6fd8'); p.r(48, 16, 3, 2, '#fff6a8');
      p.ell(11, 20, 3, 3, INK); p.ell(40, 20, 3, 3, INK); p.px(11, 20, '#9aa0aa'); p.px(40, 20, '#9aa0aa');
      p.text(20, 3, 'M14', '#ee8a2e');
    } else if (truck) {
      p.r(1, 1, 30, 18, '#e4e0d4'); p.r(1, 1, 30, 1, '#fff'); p.r(1, 16, 30, 3, '#b9b4a8'); p.r(32, 7, 11, 12, c); p.r(35, 9, 7, 5, '#3a4a68'); p.px(36, 10, '#8fa8cc');
      p.text(4, 7, G.pick(['FRESH', 'MOVERS', 'PRODUCE'], G.hash(col.length, 3, 1)), cD); p.r(41, 16, 2, 2, '#fff6a8');
      p.ell(9, 20, 3, 3, INK); p.ell(36, 20, 3, 3, INK);
    } else {
      // body lower
      p.r(1, 9, w - 2, 7, c); p.r(1, 9, w - 2, 1, cL); p.r(1, 14, w - 2, 2, cD);
      // cabin
      const cx = van ? 3 : 7, cw = van ? w - 10 : w - 16;
      p.r(cx, 3, cw, 7, c); p.r(cx, 3, cw, 1, cL);
      p.r(cx + 1, 4, cw - 2, 5, '#3a4a68'); p.r(cx + (cw >> 1), 4, 1, 5, c); p.px(cx + 2, 5, '#8fa8cc'); p.px(cx + (cw >> 1) + 2, 5, '#8fa8cc');
      p.r(w - 3, 10, 2, 2, '#fff6a8'); p.r(1, 10, 1, 2, '#d8473d');
      if (kind === 'taxi') { p.r(cx + (cw >> 1) - 3, 1, 7, 2, '#f4f1e8'); p.px(cx + (cw >> 1), 1, '#2a2238'); for (let i = 3; i < w - 4; i += 4) p.r(i, 12, 2, 1, i % 8 < 4 ? INK : c); }
      p.ell(7, 16, 2, 2, INK); p.ell(w - 8, 16, 2, 2, INK); p.px(7, 16, '#9aa0aa'); p.px(w - 8, 16, '#9aa0aa');
    }
    outline(ctx, w, h);
    return (sheetCache[key] = cv);
  };
  // vertical car (top-ish view) facing down
  Art.vehicleV = function (kind, col) {
    const key = 'vehv' + kind + col;
    if (sheetCache[key]) return sheetCache[key];
    const w = 18, h = 30;
    const cv = G.makeCanvas(w, h), ctx = cv.getContext('2d'), p = new Art.Painter(ctx, 0, 0);
    const c = col || (kind === 'taxi' ? '#f2c230' : '#3d6fd8'), cD = sh(c, -0.25), cL = sh(c, 0.3);
    p.r(2, 2, 14, 26, c); p.r(2, 2, 1, 26, cL); p.r(15, 2, 1, 26, cD);
    p.r(3, 8, 12, 5, '#3a4a68'); p.r(3, 13, 12, 7, cL); p.r(3, 20, 12, 3, '#3a4a68'); p.px(4, 21, '#8fa8cc');
    p.r(3, 26, 3, 2, '#fff6a8'); p.r(12, 26, 3, 2, '#fff6a8'); p.r(3, 2, 3, 1, '#d8473d'); p.r(12, 2, 3, 1, '#d8473d');
    if (kind === 'taxi') { p.r(7, 15, 4, 3, '#f4f1e8'); }
    p.r(1, 6, 1, 5, INK); p.r(16, 6, 1, 5, INK); p.r(1, 20, 1, 5, INK); p.r(16, 20, 1, 5, INK);
    outline(ctx, w, h);
    return (sheetCache[key] = cv);
  };
  // ice cream truck
  Art.softee = function () {
    if (sheetCache.softee) return sheetCache.softee;
    const cv = G.makeCanvas(44, 26), ctx = cv.getContext('2d'), p = new Art.Painter(ctx, 0, 0);
    p.r(1, 3, 42, 18, '#f4f1e8'); p.r(1, 3, 42, 3, '#3d6fd8'); p.r(1, 17, 42, 4, '#3d6fd8'); p.r(5, 8, 14, 7, '#3a4a68'); p.r(6, 9, 12, 5, '#8fa8cc'); p.r(33, 8, 9, 7, '#3a4a68');
    p.r(22, 8, 5, 8, '#d8a06a'); p.ell(24, 7, 3, 3, '#fff'); p.px(24, 3, '#fff'); p.text(4, 18, 'MR FROSTY', '#f4f1e8');
    p.ell(9, 22, 3, 3, INK); p.ell(35, 22, 3, 3, INK);
    outline(ctx, 44, 26);
    return (sheetCache.softee = cv);
  };

  // subway train exterior (side view, as seen from platform). len in px
  Art.train = function (letter, col, len) {
    const key = 'train' + letter + col + len;
    if (sheetCache[key]) return sheetCache[key];
    const h = 44, cv = G.makeCanvas(len, h), ctx = cv.getContext('2d'), p = new Art.Painter(ctx, 0, 0);
    const carW = 112, steel = '#b8bcc8';
    for (let x0 = 0; x0 < len; x0 += carW) {
      const cw = Math.min(carW, len - x0);
      p.r(x0 + 1, 0, cw - 2, 12, '#6c707c'); p.r(x0 + 1, 0, cw - 2, 2, '#8a8f9c'); // roof
      for (let i = 10; i < cw - 16; i += 30) p.r(x0 + i, 3, 16, 6, '#55585f'), p.r(x0 + i, 3, 16, 1, '#77777f');
      p.r(x0 + 1, 12, cw - 2, 26, steel); p.r(x0 + 1, 12, cw - 2, 1, '#e9ecf2'); p.r(x0 + 1, 33, cw - 2, 1, '#8a8f9c');
      for (let j = 14; j < 32; j += 3) p.r(x0 + 1, j + 20 > 32 ? 35 : 35, cw - 2, 1, '#9aa0aa');
      p.r(x0 + 1, 38, cw - 2, 4, '#2a2530'); p.r(x0 + 8, 40, 14, 3, '#1b1726'); p.r(x0 + cw - 24, 40, 14, 3, '#1b1726');
      // doors + windows
      for (let d = 0; d < 3; d++) {
        const dx = x0 + 14 + d * 36;
        if (dx + 14 > x0 + cw) break;
        p.r(dx, 15, 14, 22, '#9aa0aa'); p.r(dx + 1, 16, 5, 20, '#c9ccd4'); p.r(dx + 8, 16, 5, 20, '#c9ccd4'); p.r(dx + 2, 18, 3, 8, '#2f3a52'); p.r(dx + 9, 18, 3, 8, '#2f3a52');
        if (d < 2) { p.r(dx + 17, 17, 16, 9, '#2f3a52'); p.r(dx + 18, 18, 14, 7, '#ffe9a8'); p.r(dx + 25, 18, 1, 7, '#9aa0aa'); p.r(dx + 20, 21, 3, 4, '#5a5d6a'); p.r(dx + 28, 20, 3, 5, '#7d4a3a'); }
      }
      // bullet + stripe
      p.ell(x0 + 7, 21, 4, 4, col); p.text(x0 + 6, 19, letter, letter === 'Q' ? '#1b1726' : '#fff');
      p.r(x0 + cw - 2, 12, 1, 26, '#77777f');
    }
    p.r(0, 14, 2, 20, '#3a3a44'); p.r(len - 2, 14, 2, 20, '#3a3a44');
    p.r(len - 4, 28, 3, 3, '#fff6a8'); p.r(1, 28, 3, 3, '#d8473d');
    return (sheetCache[key] = cv);
  };

  // ---------- emotes / fx ----------
  Art.emote = function (kind) {
    const key = 'emo' + kind;
    if (sheetCache[key]) return sheetCache[key];
    const cv = G.makeCanvas(14, 14), ctx = cv.getContext('2d'), p = new Art.Painter(ctx, 0, 0);
    p.ell(7, 6, 6, 5, '#f4f1e8'); p.px(5, 12, '#f4f1e8'); p.r(5, 11, 3, 1, '#f4f1e8');
    switch (kind) {
      case 'heart': p.r(4, 4, 2, 2, '#e8476a'); p.r(8, 4, 2, 2, '#e8476a'); p.r(4, 5, 6, 2, '#e8476a'); p.r(5, 7, 4, 1, '#e8476a'); p.r(6, 8, 2, 1, '#e8476a'); break;
      case '!': p.r(6, 3, 2, 4, '#d8473d'); p.r(6, 8, 2, 2, '#d8473d'); break;
      case '?': p.text(6, 4, '?', '#3d6fd8'); break;
      case 'note': p.r(8, 3, 1, 5, INK); p.r(6, 7, 3, 2, INK); p.r(8, 3, 3, 1, INK); break;
      case 'zzz': p.text(3, 4, 'ZZ', '#3d6fd8'); break;
      case 'dots': p.px(4, 6, INK); p.px(7, 6, INK); p.px(10, 6, INK); break;
      case 'anger': p.r(5, 4, 1, 2, '#d8473d'); p.r(8, 4, 1, 2, '#d8473d'); p.r(4, 5, 2, 1, '#d8473d'); p.r(8, 5, 2, 1, '#d8473d'); p.r(5, 7, 1, 2, '#d8473d'); p.r(8, 7, 1, 2, '#d8473d'); p.r(4, 7, 2, 1, '#d8473d'); p.r(8, 7, 2, 1, '#d8473d'); break;
      case 'coffee': p.r(4, 5, 5, 4, '#8a5a36'); p.r(4, 4, 5, 1, '#f4f1e8'); p.r(9, 6, 1, 2, '#8a5a36'); break;
      case 'latte': p.r(4, 4, 5, 5, '#d8b88a'); p.r(4, 3, 5, 1, '#fff'); p.px(6, 5, '#fff'); p.r(9, 6, 1, 2, '#d8b88a'); break;
      case 'iced': p.r(4, 3, 5, 6, '#a8d0e8'); p.r(4, 5, 5, 4, '#8a5a36'); p.px(5, 4, '#fff'); p.px(7, 6, '#fff'); p.r(8, 1, 1, 3, '#d8473d'); break;
      case 'pastry': p.ell(7, 6, 3, 2, '#d8a06a'); p.r(5, 5, 4, 1, '#f0c890'); break;
      case 'star': p.r(6, 3, 2, 7, '#f0c43c'); p.r(3, 5, 8, 2, '#f0c43c'); p.px(4, 8, '#f0c43c'); p.px(9, 8, '#f0c43c'); break;
      case 'sweat': p.r(7, 3, 1, 2, '#6fa8d8'); p.r(6, 5, 3, 3, '#6fa8d8'); break;
      case 'poop': p.r(6, 4, 2, 2, '#7d4a3a'); p.r(5, 6, 4, 2, '#7d4a3a'); p.r(4, 8, 6, 1, '#7d4a3a'); break;
      case 'paw': p.r(5, 6, 4, 3, '#7d4a3a'); p.px(4, 4, '#7d4a3a'); p.px(6, 3, '#7d4a3a'); p.px(8, 3, '#7d4a3a'); p.px(10, 4, '#7d4a3a'); break;
      case 'money': p.text(6, 4, '$', '#3fa652'); break;
      case 'bag': p.r(4, 5, 6, 5, '#d8a06a'); p.r(5, 3, 4, 2, '#b0794a'); break;
    }
    outline(ctx, 14, 14);
    return (sheetCache[key] = cv);
  };
  Art.marker = function (col) {
    const key = 'mark' + col;
    if (sheetCache[key]) return sheetCache[key];
    const cv = G.makeCanvas(12, 14), ctx = cv.getContext('2d'), p = new Art.Painter(ctx, 0, 0);
    p.r(2, 1, 8, 5, col); p.r(3, 6, 6, 2, col); p.r(4, 8, 4, 2, col); p.r(5, 10, 2, 2, col); p.r(3, 2, 2, 2, sh(col, 0.5));
    outline(ctx, 12, 14);
    return (sheetCache[key] = cv);
  };
  Art.shadowSprite = function () {
    if (sheetCache.shadow) return sheetCache.shadow;
    const cv = G.makeCanvas(12, 5), ctx = cv.getContext('2d'), p = new Art.Painter(ctx, 0, 0);
    p.ell(6, 2, 5, 2, '#1b1726');
    return (sheetCache.shadow = cv);
  };
  Art.poopSprite = function () {
    if (sheetCache.poop) return sheetCache.poop;
    const cv = G.makeCanvas(8, 8), ctx = cv.getContext('2d'), p = new Art.Painter(ctx, 0, 0);
    p.r(3, 1, 2, 2, '#7d4a3a'); p.r(2, 3, 4, 2, '#7d4a3a'); p.r(1, 5, 6, 2, '#6b3a2a'); outline(ctx, 8, 8);
    return (sheetCache.poop = cv);
  };
  // generic small sprite from a furniture/object painter
  Art.objSprite = function (key, w, h, fn) {
    if (sheetCache['o' + key]) return sheetCache['o' + key];
    const cv = G.makeCanvas(w, h), ctx = cv.getContext('2d');
    fn(new Art.Painter(ctx, 0, 0));
    return (sheetCache['o' + key] = cv);
  };
  // ferris wheel frames (Coney): 96x96, n frames
  Art.wheel = function (frame) {
    const key = 'wheel' + frame;
    if (sheetCache[key]) return sheetCache[key];
    const S = 104, cv = G.makeCanvas(S, S + 8), ctx = cv.getContext('2d'), p = new Art.Painter(ctx, 0, 0);
    const cx = S / 2, cy = S / 2, R = 46;
    const line = (x0, y0, x1, y1, col) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) p.px(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), col); };
    line(cx, cy, cx - 22, S + 6, '#55606f'); line(cx, cy, cx + 22, S + 6, '#55606f'); line(cx + 1, cy, cx - 21, S + 6, '#3a4350'); line(cx + 1, cy, cx + 23, S + 6, '#3a4350');
    const a0 = (frame / 8) * (Math.PI / 6);
    for (let i = 0; i < 12; i++) { const a = a0 + (i * Math.PI) / 6; line(cx, cy, cx + Math.cos(a) * R, cy + Math.sin(a) * R, '#c9ccd4'); }
    for (let i = 0; i < 120; i++) { const a = (i / 120) * 6.283; p.px(Math.round(cx + Math.cos(a) * R), Math.round(cy + Math.sin(a) * R), '#e9ecf2'); p.px(Math.round(cx + Math.cos(a) * (R - 12)), Math.round(cy + Math.sin(a) * (R - 12)), '#9aa0aa'); }
    const cols = ['#d8473d', '#3d6fd8', '#f0c43c', '#3fa652', '#ee8a2e', '#f4f1e8'];
    for (let i = 0; i < 12; i++) { const a = a0 + (i * Math.PI) / 6; const gx = Math.round(cx + Math.cos(a) * R), gy = Math.round(cy + Math.sin(a) * R); p.r(gx - 3, gy, 6, 5, cols[i % 6]); p.r(gx - 3, gy, 6, 1, INK); p.r(gx - 2, gy + 2, 4, 1, '#2f3a52'); }
    p.ell(cx, cy, 4, 4, '#d8473d'); p.ell(cx, cy, 2, 2, '#f0c43c');
    return (sheetCache[key] = cv);
  };

  // ---------- item icons (16x16) ----------
  const ICON = {
    coffee(p) { p.r(4, 5, 7, 8, '#f4f1e8'); p.r(4, 4, 7, 2, '#8a5a36'); p.r(11, 7, 2, 4, '#f4f1e8'); p.r(5, 8, 5, 3, '#3d6fd8'); p.px(6, 2, '#c9ccd4'); p.px(8, 1, '#c9ccd4'); },
    bec(p) { p.ell(8, 9, 6, 4, '#d8a06a'); p.r(2, 8, 12, 2, '#f0c43c'); p.r(3, 7, 10, 1, '#d8473d'); p.r(2, 9, 12, 1, '#fff6a8'); p.ell(8, 5, 5, 2, '#e8b87a'); },
    slice(p) { for (let i = 0; i < 11; i++) p.r(3 + (i >> 1), 2 + i, 10 - i, 1, i < 2 ? '#d8a06a' : '#f0c43c'); p.px(6, 5, '#d8473d'); p.px(9, 6, '#d8473d'); p.px(7, 8, '#d8473d'); },
    bagel(p) { p.ell(8, 8, 6, 5, '#d8a06a'); p.ell(8, 8, 2, 1, '#8a5a36'); p.r(3, 8, 10, 1, '#f4f1e8'); p.px(5, 5, '#f4f1e8'); p.px(10, 6, '#2a2238'); p.px(7, 4, '#2a2238'); },
    halal(p) { p.r(2, 5, 12, 8, '#e4e7ec'); p.r(3, 6, 10, 6, '#f0c43c'); p.r(3, 6, 5, 6, '#b0794a'); p.r(8, 9, 5, 3, '#3fa652'); p.r(4, 7, 8, 1, '#f4f1e8'); p.px(10, 7, '#d8473d'); },
    hotdog(p) { p.ell(8, 9, 6, 3, '#e8b87a'); p.r(2, 7, 12, 3, '#c8603a'); p.r(3, 8, 10, 1, '#f0c43c'); },
    pretzel(p) { p.ell(8, 8, 6, 5, '#b0794a'); p.ell(6, 8, 2, 2, '#00000000'); p.clear(5, 7, 2, 3); p.clear(9, 7, 2, 3); p.px(4, 5, '#fff'); p.px(9, 4, '#fff'); p.px(12, 8, '#fff'); },
    dumplings(p) { p.ell(8, 10, 6, 3, '#e4e7ec'); p.ell(5, 8, 2, 2, '#f4ead0'); p.ell(9, 7, 2, 2, '#f4ead0'); p.ell(11, 9, 2, 2, '#f4ead0'); p.px(5, 7, '#d8c8a0'); },
    chopped(p) { p.ell(8, 9, 6, 4, '#d8a06a'); p.r(2, 8, 12, 2, '#8a5a36'); p.r(3, 9, 10, 1, '#f0c43c'); p.r(2, 7, 12, 1, '#3fa652'); p.ell(8, 5, 5, 2, '#e8b87a'); },
    beer(p) { p.r(4, 4, 7, 9, '#f0c43c'); p.r(4, 3, 7, 3, '#f4f1e8'); p.r(11, 6, 2, 5, '#c9ccd4'); p.px(6, 8, '#fff6a8'); },
    cocktail(p) { p.r(3, 3, 10, 1, '#c9ccd4'); for (let i = 0; i < 5; i++) p.r(4 + i, 4 + i, 8 - i * 2, 1, '#ee7fb0'); p.r(7, 9, 2, 4, '#c9ccd4'); p.r(5, 13, 6, 1, '#c9ccd4'); p.px(11, 2, '#3fa652'); },
    flowers(p) { p.r(7, 8, 2, 6, '#3fa652'); p.ell(5, 5, 2, 2, '#ee7fb0'); p.ell(10, 4, 2, 2, '#f0c43c'); p.ell(8, 7, 2, 2, '#d8473d'); p.r(5, 10, 6, 4, '#a8d0e8'); },
    plant(p) { Art.furn.plant.draw({ base: p }, 0, 0, null, { stage: 2 }); },
    record(p) { p.ell(8, 8, 6, 6, '#2a2238'); p.ell(8, 8, 2, 2, '#d8473d'); p.px(8, 8, '#f4f1e8'); p.px(4, 5, '#55555f'); },
    book(p) { p.r(3, 3, 10, 11, '#8e5bc4'); p.r(3, 3, 2, 11, '#6a3f9a'); p.r(6, 5, 5, 1, '#f4f1e8'); p.r(6, 7, 4, 1, '#f4f1e8'); p.r(4, 13, 9, 1, '#f4f1e8'); },
    candy(p) { p.r(4, 5, 8, 6, '#ee8a2e'); p.r(4, 5, 8, 2, '#f0c43c'); p.text(5, 7, 'MM', '#7d4a3a'); },
    tomato(p) { p.ell(8, 9, 5, 4, '#d8473d'); p.r(7, 4, 2, 2, '#3fa652'); p.px(6, 7, '#f08a7a'); },
    basil(p) { p.ell(6, 7, 3, 4, '#3fa652'); p.ell(10, 8, 3, 4, '#58b85a'); p.r(8, 10, 1, 4, '#2c7538'); },
    sunflower(p) { p.r(7, 8, 2, 7, '#3fa652'); p.ell(8, 6, 5, 5, '#f0c43c'); p.ell(8, 6, 2, 2, '#6b4a34'); },
    pumpkin(p) { p.ell(8, 9, 6, 5, '#ee8a2e'); p.r(7, 3, 2, 3, '#3fa652'); p.r(5, 5, 1, 9, '#c86a1e'); p.r(10, 5, 1, 9, '#c86a1e'); },
    tulip(p) { p.r(7, 7, 2, 7, '#3fa652'); p.r(6, 3, 4, 5, '#ee7fb0'); p.px(6, 2, '#ee7fb0'); p.px(9, 2, '#ee7fb0'); },
    kale(p) { p.ell(8, 7, 6, 5, '#2c7538'); p.ell(8, 6, 4, 3, '#4a9a58'); p.r(7, 11, 2, 3, '#a8d08a'); },
    seeds(p) { p.r(4, 3, 8, 11, '#e8e2d0'); p.r(4, 3, 8, 3, '#3fa652'); p.px(6, 8, '#8a5a36'); p.px(9, 9, '#8a5a36'); p.px(7, 11, '#8a5a36'); },
    umbrella(p) { for (let i = 0; i < 5; i++) p.r(7 - i - 1, 3 + i, 4 + i * 2, 1, i % 2 ? '#2a2238' : '#3a3a48'); p.r(8, 8, 1, 6, '#8a5a36'); p.r(8, 13, 3, 1, '#8a5a36'); },
    metrocard(p) { p.r(2, 4, 12, 8, '#f0c43c'); p.r(2, 9, 12, 1, '#2a2238'); p.text(3, 5, 'OMG', '#3d6fd8'); },
    resume(p) { p.r(4, 2, 9, 12, '#f4f1e8'); p.r(5, 4, 5, 1, '#2a2238'); for (let i = 6; i < 13; i += 2) p.r(5, i, 7, 1, '#9aa0aa'); },
    coat(p) { p.r(4, 3, 8, 11, '#3a4a68'); p.r(2, 4, 2, 7, '#3a4a68'); p.r(12, 4, 2, 7, '#3a4a68'); p.r(8, 3, 1, 11, '#2a2238'); p.r(6, 2, 4, 2, '#8a5a36'); },
    ac(p) { p.r(2, 4, 12, 9, '#e4e7ec'); p.r(3, 6, 10, 4, '#55606f'); for (let i = 7; i < 10; i++) p.r(4, i, 8, 0, '#fff'); p.px(12, 11, '#3fa652'); p.r(3, 7, 10, 1, '#8a9ab0'); },
    key(p) { p.ell(5, 6, 3, 3, '#f0c43c'); p.ell(5, 6, 1, 1, '#00000000'); p.clear(5, 6, 1, 1); p.r(7, 6, 7, 2, '#f0c43c'); p.r(11, 8, 1, 2, '#f0c43c'); p.r(13, 8, 1, 2, '#f0c43c'); },
    lamp(p) { p.r(5, 3, 6, 5, '#f0c43c'); p.r(4, 7, 8, 1, '#c89a2a'); p.r(7, 8, 2, 5, '#8a5a36'); p.r(5, 13, 6, 1, '#8a5a36'); },
    couch(p) { Art.furn.couch.draw({ base: p.at(-8, 0) }, 0, 0, null, {}); },
    bed(p) { p.r(1, 6, 14, 7, '#8a5a36'); p.r(2, 7, 4, 4, '#fff'); p.r(6, 7, 8, 5, '#c05a6a'); p.r(1, 13, 2, 2, '#5a3d28'); p.r(13, 13, 2, 2, '#5a3d28'); },
    ticket(p) { p.r(2, 5, 12, 7, '#f4ead0'); p.r(5, 5, 1, 7, '#b9b4a8'); p.text(7, 6, 'A1', '#d8473d'); },
    poster(p) { Art.painting(p, 3, 3, 'starry', 10, 10); },
    tote(p) { p.r(3, 6, 10, 8, '#f4ead0'); p.r(5, 3, 1, 4, '#d8c8a0'); p.r(10, 3, 1, 4, '#d8c8a0'); p.r(5, 3, 6, 1, '#d8c8a0'); p.text(4, 8, 'NY', '#2a2238'); },
    laundry(p) { p.r(3, 5, 10, 9, '#3d6fd8'); p.ell(8, 5, 5, 2, '#5a8ae8'); p.r(5, 3, 3, 3, '#f4f1e8'); p.r(8, 2, 3, 3, '#d8473d'); },
    snowglobe(p) { p.ell(8, 7, 5, 5, '#cfe8fa'); p.r(4, 12, 9, 2, '#8a5a36'); p.r(7, 6, 2, 5, '#9aa0aa'); p.px(8, 4, '#9aa0aa'); p.px(5, 5, '#fff'); p.px(10, 8, '#fff'); p.px(6, 9, '#fff'); },
    plushie(p) { p.ell(8, 9, 4, 4, '#ee7fb0'); p.ell(8, 5, 3, 3, '#ee7fb0'); p.px(5, 2, '#ee7fb0'); p.px(11, 2, '#ee7fb0'); p.px(7, 5, '#2a2238'); p.px(9, 5, '#2a2238'); },
    heart(p) { p.r(3, 4, 4, 3, '#e8476a'); p.r(9, 4, 4, 3, '#e8476a'); p.r(3, 6, 10, 3, '#e8476a'); p.r(4, 9, 8, 1, '#e8476a'); p.r(5, 10, 6, 1, '#e8476a'); p.r(6, 11, 4, 1, '#e8476a'); p.r(7, 12, 2, 1, '#e8476a'); p.px(4, 5, '#ffb0c0'); },
    star(p) { p.r(7, 2, 2, 12, '#f0c43c'); p.r(2, 6, 12, 3, '#f0c43c'); p.r(4, 9, 3, 3, '#f0c43c'); p.r(9, 9, 3, 3, '#f0c43c'); p.r(5, 4, 6, 6, '#f0c43c'); p.px(7, 4, '#fff6a8'); },
    pin(p) { p.ell(8, 6, 4, 4, '#d8473d'); p.r(7, 9, 2, 4, '#d8473d'); p.px(8, 13, '#d8473d'); p.ell(8, 6, 1, 1, '#f4f1e8'); },
    dollar(p) { p.r(2, 4, 12, 8, '#3fa652'); p.r(3, 5, 10, 6, '#7fd08a'); p.text(7, 6, '$', '#2c7538'); },
    bolt(p) { p.r(8, 1, 3, 5, '#f0c43c'); p.r(5, 6, 6, 2, '#f0c43c'); p.r(5, 8, 3, 6, '#f0c43c'); p.px(9, 2, '#fff6a8'); },
    phone(p) { p.r(4, 1, 8, 14, '#2a2238'); p.r(5, 3, 6, 9, '#6fa8d8'); p.px(8, 13, '#9aa0aa'); },
  };
  const iconCache = {};
  Art.icon = function (id) {
    if (iconCache[id]) return iconCache[id];
    const cv = G.makeCanvas(16, 16), ctx = cv.getContext('2d'), p = new Art.Painter(ctx, 0, 0);
    (ICON[id] || ICON.star)(p);
    outline(ctx, 16, 16);
    return (iconCache[id] = cv);
  };
  Art.iconURL = function (id) {
    const k = 'u' + id;
    if (iconCache[k]) return iconCache[k];
    return (iconCache[k] = Art.icon(id).toDataURL());
  };
})();
