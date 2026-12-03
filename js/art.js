// Procedural pixel art: painter, pixel font, ground, street furniture, buildings.
(function () {
  'use strict';
  const TS = G.TS, sh = G.shade, H = G.hash;
  const Art = (G.Art = {});

  const C = (Art.C = {
    ink: '#2a2238', white: '#f4f1e8', black: '#1b1726',
    sidewalk: '#c8c4ba', asphalt: '#575b69', lineY: '#e9c446', lineW: '#e4e4dc',
    brick: '#a9543f', brickTan: '#c79a6b', brickBrown: '#7d4a3a', brickCream: '#d9c9a8', brickGray: '#8b8a94',
    brownstone: '#8a5a44', limestone: '#d8d0bc', glass: '#5d8fb5', steel: '#9aa3b2',
    mtaGreen: '#2e7d4f', taxi: '#f2c230', wood: '#b0794a', woodD: '#8a5a36',
    water: '#3f7fc4', sand: '#e8d59a', red: '#d8473d', blue: '#3d6fd8', green: '#3fa652', yellow: '#f0c43c',
    orange: '#ee8a2e', purple: '#8e5bc4', pink: '#ee7fb0', teal: '#2fa7a0', lit: '#ffd978', neon: '#ff5fa8',
  });

  // ---------- pixel font (3x5) ----------
  const FONT = {
    A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227',
    J: '11152', K: '55655', L: '44447', M: '57755', N: '57775', O: '25552', P: '65644', Q: '25563', R: '65655',
    S: '34216', T: '72222', U: '55557', V: '55552', W: '55775', X: '55255', Y: '55222', Z: '71247',
    0: '75557', 1: '26227', 2: '61247', 3: '61216', 4: '55711', 5: '74616', 6: '34757', 7: '71222', 8: '75757', 9: '75716',
    ' ': '00000', '-': '00700', '.': '00002', '!': '22202', '&': '25253', "'": '22000', '$': '27637', '?': '61202',
    '/': '11244', ':': '02020', '+': '02720', '*': '57720', ',': '00024', '>': '42124', '<': '12421', '#': '57575',
  };
  Art.textW = (s) => s.length * 4 - 1;

  class Painter {
    constructor(ctx, ox, oy) { this.c = ctx; this.ox = ox || 0; this.oy = oy || 0; }
    at(x, y) { return new Painter(this.c, this.ox + x, this.oy + y); }
    r(x, y, w, h, col) { if (w <= 0 || h <= 0) return this; this.c.fillStyle = col; this.c.fillRect(this.ox + x, this.oy + y, w, h); return this; }
    px(x, y, col) { this.c.fillStyle = col; this.c.fillRect(this.ox + x, this.oy + y, 1, 1); return this; }
    clear(x, y, w, h) { this.c.clearRect(this.ox + x, this.oy + y, w, h); return this; }
    // outlined box
    box(x, y, w, h, fill, edge) { this.r(x, y, w, h, edge); this.r(x + 1, y + 1, w - 2, h - 2, fill); return this; }
    // random speckle
    speck(x, y, w, h, col, density, seed) {
      const n = Math.round(w * h * density);
      for (let i = 0; i < n; i++) this.px(x + Math.floor(H(i, seed, 7) * w), y + Math.floor(H(seed, i, 13) * h), col);
      return this;
    }
    // filled ellipse (pixel)
    ell(cx, cy, rx, ry, col) {
      for (let y = -ry; y <= ry; y++) {
        const t = 1 - (y * y) / ((ry + 0.35) * (ry + 0.35));
        if (t < 0) continue;
        const half = Math.floor(rx * Math.sqrt(t) + 0.3);
        this.r(cx - half, cy + y, half * 2 + 1, 1, col);
      }
      return this;
    }
    text(x, y, str, col, bg) {
      str = String(str).toUpperCase();
      if (bg) this.r(x - 1, y - 1, Art.textW(str) + 2, 7, bg);
      for (let i = 0; i < str.length; i++) {
        const g = FONT[str[i]] || FONT['?'];
        for (let row = 0; row < 5; row++) {
          const bits = +g[row];
          if (bits & 4) this.px(x + i * 4, y + row, col);
          if (bits & 2) this.px(x + i * 4 + 1, y + row, col);
          if (bits & 1) this.px(x + i * 4 + 2, y + row, col);
        }
      }
      return this;
    }
    ctext(cx, y, str, col, bg) { return this.text(Math.round(cx - Art.textW(String(str)) / 2), y, str, col, bg); }
    // subway bullet
    bullet(cx, cy, letter, col) {
      this.ell(cx, cy, 3, 3, col);
      this.text(cx - 1, cy - 2, letter, letter === 'Q' || letter === 'N' ? C.black : '#ffffff');
      return this;
    }
  }
  Art.Painter = Painter;
  Art.painter = (canvas) => new Painter(canvas.getContext('2d'), 0, 0);

  // ---------- seasonal palette ----------
  Art.seasonPal = function (env) {
    const s = env.season;
    const P = {
      spring: { grass: '#6fc05c', grassD: '#58a84c', leaf: '#74c95f', leafD: '#4f9f4a', leafL: '#a4e07e', flower: '#f6b7d2' },
      summer: { grass: '#53aa48', grassD: '#3f8f3d', leaf: '#3f9a45', leafD: '#2c7538', leafL: '#6cc25a', flower: '#f4e04d' },
      fall: { grass: '#9aa150', grassD: '#7f8842', leaf: '#e08a2c', leafD: '#b65a24', leafL: '#f0c040', flower: '#d6552a' },
      winter: { grass: '#9aa487', grassD: '#828c74', leaf: '#6b5a4c', leafD: '#4c3f38', leafL: '#8a7a6a', flower: '#ffffff' },
    }[s];
    return P;
  };
  const SNOW = '#eef2f8', SNOWD = '#cfd8ea';

  function snowOver(p, x, y, tx, ty, lvl, road) {
    if (!lvl) return;
    if (lvl >= 3 && !road) { p.r(x, y, 16, 16, SNOW); p.speck(x, y, 16, 16, SNOWD, 0.05, tx * 31 + ty); return; }
    if (road) {
      p.c.globalAlpha = [0, 0.22, 0.55, 0.88][lvl]; p.r(x, y, 16, 16, '#c4cbd9'); p.c.globalAlpha = 1;
      p.speck(x, y, 16, 16, SNOW, [0, 0.04, 0.08, 0.12][lvl], tx * 17 + ty * 5);
      if (lvl >= 2) { p.c.globalAlpha = 0.5; p.r(x, y + 4, 16, 2, '#7d8394'); p.r(x, y + 11, 16, 2, '#7d8394'); p.c.globalAlpha = 1; }
      return;
    }
    const dens = [0, 0.25, 0.7, 1][lvl];
    for (let j = 0; j < 16; j += 2) for (let i = 0; i < 16; i += 2) {
      if (H(tx * 16 + i, ty * 16 + j, 5) < dens) p.r(x + i, y + j, 2, 2, H(i, j, tx) < 0.15 ? SNOWD : SNOW);
    }
    if (road && lvl >= 2) { // tire tracks
      p.r(x, y + 4, 16, 2, sh(C.asphalt, -0.1)); p.r(x, y + 11, 16, 2, sh(C.asphalt, -0.1));
    }
  }

  // ---------- ground tiles: fn(p, x, y, tx, ty, env, arg) ----------
  const T = (Art.tiles = {});
  T.sidewalk = function (p, x, y, tx, ty, env) {
    const base = env.wet ? sh(C.sidewalk, -0.18) : C.sidewalk;
    p.r(x, y, 16, 16, base);
    p.r(x, y, 16, 1, sh(base, -0.12)); p.r(x, y, 1, 16, sh(base, -0.12));
    p.r(x + 1, y + 1, 15, 1, sh(base, 0.18));
    p.speck(x + 1, y + 2, 15, 14, sh(base, -0.08), 0.04, tx * 57 + ty * 13);
    const h = H(tx, ty, 3);
    if (h < 0.10) p.px(x + 5 + (h * 80 | 0) % 8, y + 6 + (h * 300 | 0) % 7, sh(base, -0.45)); // gum
    if (h > 0.93) { p.px(x + 4, y + 9, sh(base, -0.25)); p.px(x + 5, y + 10, sh(base, -0.25)); p.px(x + 6, y + 10, sh(base, -0.25)); p.px(x + 7, y + 11, sh(base, -0.25)); }
    if (env.wet && h > 0.7 && h < 0.8) p.ell(x + 8, y + 9, 4, 2, sh('#7f9ac0', -0.1));
    snowOver(p, x, y, tx, ty, env.snow);
  };
  T.plaza = function (p, x, y, tx, ty, env) {
    const base = (tx + ty) % 2 ? '#d6cfbe' : '#cdc5b3';
    p.r(x, y, 16, 16, env.wet ? sh(base, -0.15) : base);
    p.r(x, y, 16, 1, sh(base, -0.14)); p.r(x, y, 1, 16, sh(base, -0.14));
    snowOver(p, x, y, tx, ty, env.snow);
  };
  T.asphalt = function (p, x, y, tx, ty, env) {
    const base = env.wet ? sh(C.asphalt, -0.2) : C.asphalt;
    p.r(x, y, 16, 16, base);
    p.speck(x, y, 16, 16, sh(base, 0.1), 0.05, tx * 91 + ty * 7);
    p.speck(x, y, 16, 16, sh(base, -0.15), 0.05, tx * 17 + ty * 71);
    const h = H(tx, ty, 9);
    if (h < 0.04) { p.ell(x + 8, y + 8, 4, 3, sh(base, -0.2)); p.ell(x + 8, y + 8, 3, 2, sh(base, 0.06)); p.r(x + 6, y + 8, 5, 1, sh(base, -0.2)); } // manhole
    else if (h < 0.09) p.r(x + 3, y + 5, 9, 6, sh(base, -0.1)); // patch
    if (env.wet && h > 0.85) p.ell(x + 7, y + 8, 5, 2, '#6f86a8');
    snowOver(p, x, y, tx, ty, env.snow, true);
  };
  T.grass = function (p, x, y, tx, ty, env) {
    const S = Art.seasonPal(env);
    p.r(x, y, 16, 16, S.grass);
    const seed = tx * 33 + ty * 77;
    for (let i = 0; i < 7; i++) {
      const gx = (H(i, seed, 1) * 15) | 0, gy = (H(seed, i, 2) * 14) | 0;
      p.px(x + gx, y + gy, S.grassD); p.px(x + gx + 1, y + gy + 1, S.grassD);
    }
    for (let i = 0; i < 3; i++) p.px(x + ((H(i, seed, 4) * 16) | 0), y + ((H(seed, i, 5) * 16) | 0), sh(S.grass, 0.25));
    const h = H(tx, ty, 21);
    if (env.season === 'spring' && h < 0.14) { const fx = x + 3 + (h * 70 | 0), fy = y + 4 + (h * 500 | 0) % 8; p.px(fx, fy, h < 0.07 ? '#fff6a8' : '#f6b7d2'); p.px(fx + 1, fy, '#ffffff'); }
    if (env.season === 'fall' && h < 0.3) { p.px(x + 2 + (h * 40 | 0), y + 3 + (h * 300 | 0) % 10, h < 0.15 ? '#d6552a' : '#f0c040'); p.px(x + 9, y + 12 - (h * 30 | 0), '#e08a2c'); }
    snowOver(p, x, y, tx, ty, env.snow ? Math.min(3, env.snow + 1) : 0);
  };
  T.dirt = function (p, x, y, tx, ty, env) {
    const base = env.wet ? '#7a5a40' : '#9b7550';
    p.r(x, y, 16, 16, base);
    p.speck(x, y, 16, 16, sh(base, -0.2), 0.08, tx * 5 + ty * 9);
    p.speck(x, y, 16, 16, sh(base, 0.15), 0.05, tx * 3 + ty * 19);
    snowOver(p, x, y, tx, ty, env.snow);
  };
  T.soil = function (p, x, y, tx, ty, env, wet) { // tilled garden soil
    const base = wet ? '#5c4030' : '#80583c';
    p.r(x, y, 16, 16, base);
    for (let j = 2; j < 16; j += 4) { p.r(x + 1, y + j, 14, 1, sh(base, -0.25)); p.r(x + 1, y + j + 1, 14, 1, sh(base, 0.12)); }
  };
  T.path = function (p, x, y, tx, ty, env) { // park hex pavers
    const base = env.wet ? '#a39a8c' : '#bdb3a2';
    p.r(x, y, 16, 16, base);
    for (let j = 0; j < 16; j += 4) for (let i = 0; i < 16; i += 8) {
      const o = (j / 4) % 2 ? 4 : 0;
      p.r(x + ((i + o) % 16), y + j, 1, 4, sh(base, -0.13));
    }
    for (let j = 0; j < 16; j += 4) p.r(x, y + j, 16, 1, sh(base, -0.13));
    snowOver(p, x, y, tx, ty, env.snow);
  };
  T.sand = function (p, x, y, tx, ty, env) {
    p.r(x, y, 16, 16, C.sand);
    p.speck(x, y, 16, 16, sh(C.sand, -0.12), 0.06, tx * 13 + ty * 3);
    p.speck(x, y, 16, 16, sh(C.sand, 0.3), 0.04, tx * 7 + ty * 23);
    if (H(tx, ty, 44) < 0.05) { p.px(x + 6, y + 8, '#f6efe0'); p.px(x + 7, y + 7, '#f6efe0'); p.px(x + 8, y + 8, '#e9b8a0'); }
    snowOver(p, x, y, tx, ty, env.snow);
  };
  T.boardwalk = function (p, x, y, tx, ty, env) {
    const base = env.wet ? '#8d6a48' : '#b08a5c';
    p.r(x, y, 16, 16, base);
    for (let j = 0; j < 16; j += 4) {
      p.r(x, y + j + 3, 16, 1, sh(base, -0.28));
      p.r(x, y + j, 16, 1, sh(base, 0.14));
      const o = ((tx * 7 + j) % 13);
      p.r(x + o, y + j, 1, 3, sh(base, -0.2));
    }
    snowOver(p, x, y, tx, ty, env.snow);
  };
  T.water = function (p, x, y, tx, ty, env, frame) {
    const base = env.season === 'winter' ? '#4a7fa8' : C.water;
    p.r(x, y, 16, 16, base);
    for (let i = 0; i < 3; i++) {
      const wx = ((H(tx, ty, i) * 12) | 0) + ((frame || 0) * 3) % 5, wy = 2 + i * 5 + (((frame || 0) + tx) % 2);
      p.r(x + (wx % 12), y + wy, 4, 1, sh(base, 0.3));
      p.r(x + ((wx + 6) % 13), y + wy + 2, 3, 1, sh(base, -0.15));
    }
  };
  T.wood = function (p, x, y, tx, ty, env, col) {
    const base = col || '#c08f5a';
    p.r(x, y, 16, 16, base);
    for (let j = 0; j < 16; j += 4) { p.r(x, y + j + 3, 16, 1, sh(base, -0.18)); p.r(x + ((tx * 5 + j * 3) % 16), y + j, 1, 3, sh(base, -0.18)); }
  };
  T.checker = function (p, x, y, tx, ty, env, cols) {
    const a = (cols && cols[0]) || '#e8e2d0', b = (cols && cols[1]) || '#3a3a48';
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) p.r(x + i * 8, y + j * 8, 8, 8, (i + j) % 2 ? b : a);
  };
  T.tile = function (p, x, y, tx, ty, env, col) {
    const base = col || '#d9dde0';
    p.r(x, y, 16, 16, base);
    p.r(x, y, 16, 1, sh(base, -0.15)); p.r(x, y, 1, 16, sh(base, -0.15)); p.r(x + 8, y, 1, 16, sh(base, -0.15)); p.r(x, y + 8, 16, 1, sh(base, -0.15));
  };
  T.carpet = function (p, x, y, tx, ty, env, col) {
    const base = col || '#5a6f9a';
    p.r(x, y, 16, 16, base);
    for (let j = 0; j < 16; j += 2) for (let i = (j / 2) % 2; i < 16; i += 2) p.px(x + i, y + j, sh(base, -0.1));
  };
  T.concrete = function (p, x, y, tx, ty, env, col) {
    const base = col || '#9c9a96';
    p.r(x, y, 16, 16, base);
    p.speck(x, y, 16, 16, sh(base, -0.12), 0.06, tx * 11 + ty * 5);
    if ((tx + ty * 3) % 5 === 0) p.r(x, y + 15, 16, 1, sh(base, -0.2));
  };
  T.platedge = function (p, x, y, tx, ty, env, flip) { // yellow tactile strip
    p.r(x, y, 16, 16, '#9c9a96');
    const yy = flip ? y : y + 8;
    p.r(x, yy, 16, 8, '#e6c23a');
    for (let i = 1; i < 16; i += 3) for (let j = 1; j < 8; j += 3) p.px(x + i, yy + j, '#b8961f');
    p.r(x, flip ? y : y + 15, 16, 1, '#6a5a1a');
  };
  T.track = function (p, x, y, tx, ty, env) {
    p.r(x, y, 16, 16, '#2e2a33');
    p.speck(x, y, 16, 16, '#3d3842', 0.12, tx * 3 + ty);
    for (let i = 2; i < 16; i += 6) p.r(x + i, y, 3, 16, '#4a3c34'); // ties
  };
  T.rails = function (p, x, y, tx, ty, env) {
    T.track(p, x, y, tx, ty, env);
    p.r(x, y + 3, 16, 2, '#8c8f99'); p.r(x, y + 3, 16, 1, '#c6cad2');
    p.r(x, y + 11, 16, 2, '#8c8f99'); p.r(x, y + 11, 16, 1, '#c6cad2');
  };
  T.dark = function (p, x, y) { p.r(x, y, 16, 16, '#17141f'); };

  // road rectangle with curbs + markings. horiz: lanes run left-right.
  Art.road = function (p, tx, ty, tw, th, horiz, env) {
    for (let j = 0; j < th; j++) for (let i = 0; i < tw; i++) T.asphalt(p, (tx + i) * 16, (ty + j) * 16, tx + i, ty + j, env);
    const x = tx * 16, y = ty * 16, w = tw * 16, h = th * 16;
    const curb = '#8e8a82', curbL = '#e2ded4';
    const ly = env.snow >= 3 ? null : C.lineY;
    if (horiz) {
      p.r(x, y, w, 2, curb); p.r(x, y - 1, w, 1, curbL);
      p.r(x, y + h - 2, w, 2, sh(curb, -0.2)); p.r(x, y + h - 3, w, 1, curbL);
      if (ly) {
        if (th >= 4) { p.r(x, y + h / 2 - 2, w, 1, ly); p.r(x, y + h / 2 + 1, w, 1, ly); }
        else for (let i = 0; i < w; i += 12) p.r(x + i, y + h / 2, 6, 1, C.lineW);
        if (th >= 6) for (let i = 0; i < w; i += 14) { p.r(x + i, y + h / 4, 7, 1, C.lineW); p.r(x + i, y + (3 * h) / 4, 7, 1, C.lineW); }
      }
    } else {
      p.r(x, y, 2, h, curb); p.r(x - 1, y, 1, h, curbL);
      p.r(x + w - 2, y, 2, h, curb); p.r(x + w, y, 1, h, curbL);
      if (ly) {
        if (tw >= 4) { p.r(x + w / 2 - 2, y, 1, h, ly); p.r(x + w / 2 + 1, y, 1, h, ly); }
        else for (let i = 0; i < h; i += 12) p.r(x + w / 2, y + i, 1, 6, C.lineW);
        if (tw >= 6) for (let i = 0; i < h; i += 14) { p.r(x + w / 4, y + i, 1, 7, C.lineW); p.r(x + (3 * w) / 4, y + i, 1, 7, C.lineW); }
      }
    }
  };
  // intersection: plain asphalt + crosswalks on each side
  Art.intersection = function (p, tx, ty, tw, th, env) {
    for (let j = 0; j < th; j++) for (let i = 0; i < tw; i++) T.asphalt(p, (tx + i) * 16, (ty + j) * 16, tx + i, ty + j, env);
  };
  Art.crosswalk = function (p, tx, ty, tw, th, horizStripes, env) {
    if (env.snow >= 3) return;
    const x = tx * 16, y = ty * 16, w = tw * 16, h = th * 16;
    const col = env.snow ? '#d8dce6' : C.lineW;
    if (horizStripes) { for (let j = 2; j < h - 2; j += 6) p.r(x + 2, y + j, w - 4, 3, col); }
    else { for (let i = 2; i < w - 2; i += 6) p.r(x + i, y + 2, 3, h - 4, col); }
  };

  // ---------- street objects. each: {w,h (tiles footprint, solid), draw(L, x, y, env, opt)} ; L={base,over,glow} painters ----------
  const O = (Art.obj = {});
  function shadow(p, cx, cy, rx) { p.c.globalAlpha = 0.22; p.ell(cx, cy, rx, Math.max(1, (rx / 3) | 0), '#1b1726'); p.c.globalAlpha = 1; }

  function canopy(p, cx, cy, rx, ry, S, env, seed, cherry) {
    if (env.season === 'winter') { // bare branches
      const br = '#5a4a40';
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI * (0.1 + 0.8 * (i / 8)), len = ry * (0.7 + H(i, seed, 1) * 0.5);
        for (let t = 0; t < len; t++) {
          const bx = Math.round(cx + Math.cos(a) * t * (rx / ry) * 0.9), by = Math.round(cy + ry * 0.7 + Math.sin(a) * t);
          p.px(bx, by, br);
          if (env.snow && t > 3 && H(t, i, seed) < 0.5) p.px(bx, by - 1, SNOW);
        }
      }
      return;
    }
    const leaf = cherry && env.season === 'spring' ? '#f3a9cb' : S.leaf;
    const leafD = cherry && env.season === 'spring' ? '#d97fae' : S.leafD;
    const leafL = cherry && env.season === 'spring' ? '#fbd3e4' : S.leafL;
    p.ell(cx, cy + 1, rx, ry, leafD);
    p.ell(cx, cy, rx - 1, ry - 1, leaf);
    p.ell(cx - (rx / 3 | 0), cy - (ry / 3 | 0), (rx / 2) | 0, (ry / 2) | 0, leafL);
    // clumps
    for (let i = 0; i < rx * 2; i++) {
      const a = H(i, seed, 3) * 6.283, d = H(seed, i, 4);
      const lx = Math.round(cx + Math.cos(a) * d * (rx - 2)), ly = Math.round(cy + Math.sin(a) * d * (ry - 2));
      p.px(lx, ly, H(i, seed, 8) < 0.5 ? leafD : leafL);
      if (env.season === 'fall' && H(i, seed, 9) < 0.35) p.px(lx + 1, ly, H(i, 2, seed) < 0.5 ? '#d6552a' : '#f0c040');
    }
    if (env.snow) p.ell(cx, cy - ry + 3, rx - 3, 2, SNOW);
  }
  O.tree = {
    w: 1, h: 1,
    draw(L, x, y, env, opt) {
      opt = opt || {};
      const S = Art.seasonPal(env), seed = x * 7 + y * 13;
      if (opt.pit) { L.base.r(x + 1, y + 2, 14, 13, '#6f5540'); L.base.speck(x + 1, y + 2, 14, 13, '#59432f', 0.12, seed); L.base.r(x + 1, y + 2, 14, 1, '#4a4a52'); L.base.r(x + 1, y + 14, 14, 1, '#4a4a52'); }
      shadow(L.base, x + 8, y + 13, 7);
      L.base.r(x + 6, y + 2, 4, 12, '#6b4a34'); L.base.r(x + 6, y + 2, 1, 12, '#8a6446'); L.base.r(x + 9, y + 4, 1, 10, '#4c3424');
      L.over.r(x + 6, y - 8, 4, 10, '#6b4a34'); L.over.r(x + 6, y - 8, 1, 10, '#8a6446');
      const big = opt.big ? 1 : 0;
      canopy(L.over, x + 8, y - 12 - big * 3, 13 + big * 3, 11 + big * 2, S, env, seed, opt.cherry);
    },
  };
  O.bush = {
    w: 1, h: 1,
    draw(L, x, y, env) {
      const S = Art.seasonPal(env);
      shadow(L.base, x + 8, y + 13, 7);
      if (env.season === 'winter') { L.base.ell(x + 8, y + 9, 6, 4, '#6b5a4c'); L.base.speck(x + 3, y + 5, 10, 8, '#4c3f38', 0.3, x + y); if (env.snow) L.base.ell(x + 8, y + 6, 5, 2, SNOW); return; }
      L.base.ell(x + 8, y + 9, 7, 5, S.leafD); L.base.ell(x + 8, y + 8, 6, 4, S.leaf); L.base.ell(x + 6, y + 6, 3, 2, S.leafL);
      if (env.season === 'spring') { L.base.px(x + 5, y + 8, '#f6b7d2'); L.base.px(x + 10, y + 6, '#fff6a8'); L.base.px(x + 11, y + 10, '#f6b7d2'); }
    },
  };
  O.lamp = {
    w: 1, h: 1, light: { dx: 8, dy: -6, r: 56, col: [1.0, 0.86, 0.55] },
    draw(L, x, y, env) {
      shadow(L.base, x + 8, y + 14, 4);
      L.base.r(x + 6, y + 11, 5, 3, '#2f3a36'); L.base.r(x + 7, y, 2, 12, '#3d4a45');
      L.over.r(x + 7, y - 22, 2, 22, '#3d4a45'); L.over.r(x + 8, y - 22, 1, 22, '#55665f');
      L.over.r(x + 4, y - 24, 8, 2, '#3d4a45');
      L.over.r(x + 2, y - 23, 5, 3, '#2f3a36'); L.over.r(x + 3, y - 20, 3, 1, '#f6f0c8');
      L.glow.r(x + 2, y - 20, 5, 2, '#ffe9a0'); L.glow.r(x + 3, y - 18, 3, 1, '#ffd978');
    },
  };
  O.hydrant = {
    w: 1, h: 1,
    draw(L, x, y, env) {
      shadow(L.base, x + 8, y + 14, 4);
      const c = '#d8473d';
      L.base.r(x + 6, y + 5, 5, 9, c); L.base.r(x + 5, y + 13, 7, 2, sh(c, -0.25)); L.base.r(x + 6, y + 3, 5, 2, sh(c, 0.15)); L.base.r(x + 7, y + 2, 3, 1, c);
      L.base.r(x + 4, y + 7, 2, 3, sh(c, -0.15)); L.base.r(x + 11, y + 7, 2, 3, sh(c, -0.15)); L.base.px(x + 7, y + 6, sh(c, 0.4)); L.base.r(x + 10, y + 5, 1, 8, sh(c, -0.25));
      if (env.snow) L.base.r(x + 6, y + 2, 5, 1, SNOW);
    },
  };
  O.trashcan = {
    w: 1, h: 1,
    draw(L, x, y, env) {
      shadow(L.base, x + 8, y + 14, 5);
      const c = '#3c6b52';
      L.base.r(x + 4, y + 4, 9, 10, c); L.base.r(x + 3, y + 3, 11, 2, sh(c, -0.3)); L.base.r(x + 5, y + 14, 7, 1, sh(c, -0.4));
      for (let i = 5; i < 12; i += 2) L.base.r(x + i, y + 5, 1, 9, sh(c, -0.3));
      L.base.px(x + 6, y + 2, '#e8e2d0'); L.base.px(x + 9, y + 2, '#d8473d'); L.base.px(x + 10, y + 1, '#e8e2d0'); // overflowing
      if (env.snow) L.base.r(x + 4, y + 2, 9, 1, SNOW);
    },
  };
  O.trashbags = {
    w: 1, h: 1,
    draw(L, x, y, env, opt) {
      const n = (opt && opt.n) || 2;
      for (let i = 0; i < n; i++) {
        const bx = x + 2 + i * 6 + ((i * 3) % 2), by = y + 6 + ((i * 5) % 3);
        const c = i % 3 === 2 ? '#e8e2d0' : '#2f2b3a';
        L.base.ell(bx + 3, by + 4, 4, 4, c); L.base.px(bx + 3, by - 1, c); L.base.px(bx + 1, by + 2, sh(c, 0.3)); L.base.px(bx + 2, by + 1, sh(c, 0.3));
        if (env.snow) L.base.r(bx + 1, by, 4, 1, SNOW);
      }
    },
  };
  O.mailbox = {
    w: 1, h: 1,
    draw(L, x, y, env) {
      shadow(L.base, x + 8, y + 14, 5);
      const c = '#2f55a8';
      L.base.r(x + 4, y + 4, 9, 9, c); L.base.ell(x + 8, y + 4, 4, 2, c); L.base.r(x + 5, y + 6, 7, 1, sh(c, -0.3)); L.base.r(x + 5, y + 13, 2, 2, sh(c, -0.4)); L.base.r(x + 10, y + 13, 2, 2, sh(c, -0.4));
      L.base.r(x + 6, y + 8, 5, 3, sh(c, 0.3));
      if (env.snow) L.base.r(x + 5, y + 2, 7, 1, SNOW);
    },
  };
  O.newsbox = {
    w: 1, h: 1,
    draw(L, x, y, env, opt) {
      const c = (opt && opt.col) || '#e0752a';
      shadow(L.base, x + 8, y + 14, 4);
      L.base.r(x + 5, y + 4, 7, 10, c); L.base.r(x + 6, y + 5, 5, 4, '#dfe7ee'); L.base.r(x + 5, y + 4, 7, 1, sh(c, 0.3)); L.base.r(x + 6, y + 14, 5, 1, sh(c, -0.4));
    },
  };
  O.bench = {
    w: 2, h: 1,
    draw(L, x, y, env) {
      shadow(L.base, x + 16, y + 14, 13);
      const c = '#3f6b4a';
      L.base.r(x + 2, y + 3, 28, 2, c); L.base.r(x + 2, y + 6, 28, 2, c); L.base.r(x + 2, y + 9, 28, 3, sh(c, 0.15));
      L.base.r(x + 3, y + 12, 2, 3, '#2a2238'); L.base.r(x + 27, y + 12, 2, 3, '#2a2238'); L.base.r(x + 2, y + 2, 1, 10, '#2a2238'); L.base.r(x + 29, y + 2, 1, 10, '#2a2238');
      if (env.snow) L.base.r(x + 2, y + 9, 28, 1, SNOW);
    },
  };
  O.bikerack = {
    w: 1, h: 1,
    draw(L, x, y, env, opt) {
      const c = (opt && opt.col) || '#3d6fd8';
      L.base.r(x + 2, y + 13, 12, 1, '#55555f');
      // bike
      L.base.ell(x + 4, y + 11, 3, 3, '#2a2238'); L.base.ell(x + 4, y + 11, 2, 2, C.sidewalk);
      L.base.ell(x + 12, y + 11, 3, 3, '#2a2238'); L.base.ell(x + 12, y + 11, 2, 2, C.sidewalk);
      L.base.r(x + 4, y + 7, 7, 1, c); L.base.r(x + 7, y + 7, 1, 4, c); L.base.r(x + 10, y + 5, 1, 6, c); L.base.r(x + 9, y + 5, 3, 1, '#2a2238'); L.base.r(x + 3, y + 6, 3, 1, '#2a2238');
    },
  };
  O.planter = {
    w: 1, h: 1,
    draw(L, x, y, env) {
      const S = Art.seasonPal(env);
      L.base.r(x + 2, y + 8, 12, 7, '#8a8a92'); L.base.r(x + 2, y + 8, 12, 1, '#b0b0b8');
      if (env.season === 'winter') { L.base.r(x + 3, y + 6, 10, 2, env.snow ? SNOW : '#6b5a4c'); return; }
      L.base.ell(x + 8, y + 5, 6, 3, S.leaf); L.base.px(x + 5, y + 4, S.flower); L.base.px(x + 9, y + 3, S.flower); L.base.px(x + 11, y + 5, S.flower);
    },
  };
  O.cone = { w: 1, h: 1, draw(L, x, y) { L.base.r(x + 5, y + 12, 7, 2, '#ee8a2e'); L.base.r(x + 6, y + 8, 5, 4, '#ee8a2e'); L.base.r(x + 7, y + 4, 3, 4, '#ee8a2e'); L.base.r(x + 6, y + 9, 5, 1, '#f4f1e8'); } };
  O.steam = { w: 1, h: 1, nosolid: true, draw(L, x, y) { L.base.r(x + 4, y + 9, 8, 5, '#3a3a44'); L.base.r(x + 5, y + 10, 6, 3, '#22222a'); } };
  O.fence = { // iron fence, horizontal run; opt.len tiles
    w: 1, h: 1,
    draw(L, x, y, env, opt) {
      const c = (opt && opt.col) || '#2f3a36';
      L.base.r(x, y + 5, 16, 1, c); L.base.r(x, y + 12, 16, 1, c);
      for (let i = 1; i < 16; i += 3) { L.base.r(x + i, y + 3, 1, 11, c); L.base.px(x + i, y + 2, sh(c, 0.3)); }
    },
  };
  O.chainlink = {
    w: 1, h: 1,
    draw(L, x, y) {
      L.base.r(x, y + 1, 16, 1, '#8c8f99'); L.base.r(x, y + 14, 16, 1, '#6c6f79');
      for (let j = 2; j < 14; j += 2) for (let i = (j / 2) % 2 * 2; i < 16; i += 4) L.base.px(x + i, y + j, '#9aa0aa');
      L.base.r(x, y + 1, 1, 14, '#6c6f79');
    },
  };
  O.subway = { // 2x2 entrance; stairs tile at (x, y+1) & (x+1,y+1) walkable (warp). railing sides solid handled by map
    w: 2, h: 2, custom: true,
    draw(L, x, y, env, opt) {
      const g = C.mtaGreen;
      // stairwell
      L.base.r(x + 2, y + 6, 28, 26, '#1b1726');
      for (let i = 0; i < 6; i++) L.base.r(x + 3, y + 28 - i * 4, 26, 2, sh('#8c8a86', -0.12 * i - 0.1));
      // railings
      L.base.r(x, y + 4, 2, 28, g); L.base.r(x + 30, y + 4, 2, 28, g); L.base.r(x, y + 4, 32, 3, g); L.base.r(x, y + 4, 32, 1, sh(g, 0.3));
      for (let j = 8; j < 30; j += 4) { L.base.px(x, y + j, sh(g, -0.3)); L.base.px(x + 31, y + j, sh(g, -0.3)); }
      // sign
      L.over.r(x, y - 8, 32, 10, '#1b1726'); L.over.r(x, y - 8, 32, 1, '#55555f');
      const lines = (opt && opt.lines) || [];
      let bx = x + 5;
      lines.forEach((l) => { L.over.bullet(bx, y - 3, l[0], l[1]); bx += 8; });
      // globes
      L.over.r(x, y - 14, 2, 18, g); L.over.r(x + 30, y - 14, 2, 18, g);
      L.over.ell(x + 1, y - 16, 2, 2, '#57d37a'); L.over.ell(x + 30, y - 16, 2, 2, '#57d37a');
      L.glow.ell(x + 1, y - 16, 2, 2, '#7dffa0'); L.glow.ell(x + 30, y - 16, 2, 2, '#7dffa0');
    },
  };
  O.cart = { // food cart 2x1 footprint + umbrella over
    w: 2, h: 1,
    draw(L, x, y, env, opt) {
      opt = opt || {};
      shadow(L.base, x + 16, y + 14, 14);
      L.base.r(x + 2, y - 2, 28, 15, '#c9ccd4'); L.base.r(x + 2, y - 2, 28, 2, '#e9ecf2'); L.base.r(x + 2, y + 9, 28, 4, '#9aa0aa');
      L.base.r(x + 4, y + 1, 12, 6, '#2a2238'); L.base.r(x + 5, y + 2, 10, 4, opt.hot ? '#f0c43c' : '#ee8a2e');
      
      L.base.ell(x + 6, y + 13, 2, 2, '#2a2238'); L.base.ell(x + 26, y + 13, 2, 2, '#2a2238');
      L.glow.r(x + 5, y + 2, 10, 4, '#ffd978');
      // umbrella
      const u1 = opt.u1 || '#d8473d', u2 = opt.u2 || '#f0c43c';
      L.over.r(x + 15, y - 20, 2, 18, '#55555f');
      for (let i = 0; i < 8; i++) { const w = 6 + i * 3.4; L.over.r(Math.round(x + 16 - w / 2), y - 28 + i, Math.round(w), 1, ((i / 2) | 0) % 2 ? u1 : u2); }
      for (let i = 0; i < 30; i += 6) L.over.r(x + 1 + i, y - 20, 6, 2, (i / 6) % 2 ? u1 : u2);
      const sg = opt.sign || 'HALAL', sw = Art.textW(sg) + 4; L.base.r(x + 30 - sw, y - 9, sw, 8, '#f4f1e8'); L.base.r(x + 30 - sw, y - 9, sw, 1, '#d8473d'); L.base.text(x + 32 - sw, y - 7, sg, '#d8473d');
    },
  };
  O.stall = { // greenmarket stall 3x2: awning (over) + table w/ produce
    w: 3, h: 1,
    draw(L, x, y, env, opt) {
      opt = opt || {};
      const a = opt.col || '#3fa652';
      shadow(L.base, x + 24, y + 14, 22);
      L.base.r(x + 2, y + 2, 44, 11, '#b0794a'); L.base.r(x + 2, y + 2, 44, 2, '#d8a06a'); L.base.r(x + 3, y + 13, 2, 2, '#5a3d28'); L.base.r(x + 43, y + 13, 2, 2, '#5a3d28');
      const prod = opt.prod || ['#d8473d', '#ee8a2e', '#3fa652', '#f0c43c', '#8e5bc4'];
      for (let i = 0; i < 5; i++) { const bx = x + 4 + i * 8; L.base.r(bx, y + 3, 7, 5, '#8a5a36'); L.base.px(bx + 1, y + 3, prod[i]); L.base.px(bx + 3, y + 3, prod[i]); L.base.px(bx + 5, y + 3, prod[i]); L.base.r(bx + 1, y + 4, 5, 2, prod[i]); L.base.px(bx + 2, y + 4, sh(prod[i], 0.4)); }
      L.over.r(x + 1, y - 18, 2, 20, '#e8e2d0'); L.over.r(x + 45, y - 18, 2, 20, '#e8e2d0');
      for (let i = 0; i < 48; i += 8) { L.over.r(x + i, y - 22, 8, 7, (i / 8) % 2 ? a : '#f4f1e8'); L.over.r(x + i + 1, y - 15, 6, 1, (i / 8) % 2 ? sh(a, -0.2) : '#cfcabc'); }
      L.over.r(x, y - 23, 48, 1, sh(a, -0.3));
    },
  };
  O.chess = {
    w: 1, h: 1,
    draw(L, x, y) {
      shadow(L.base, x + 8, y + 14, 6);
      L.base.r(x + 7, y + 8, 2, 6, '#77777f'); L.base.r(x + 2, y + 3, 12, 6, '#a9a9b0'); L.base.r(x + 2, y + 3, 12, 1, '#d0d0d6');
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) L.base.r(x + 4 + i * 2, y + 4 + j * 2, 2, 2, (i + j) % 2 ? '#2a2238' : '#f4f1e8');
    },
  };
  O.fountain = {
    w: 3, h: 2,
    draw(L, x, y, env) {
      const st = '#b9b4a8';
      L.base.ell(x + 24, y + 16, 22, 13, sh(st, -0.25)); L.base.ell(x + 24, y + 15, 22, 12, st); L.base.ell(x + 24, y + 15, 19, 10, env.season === 'winter' ? '#a9c4d8' : '#4f93d0');
      if (env.season !== 'winter') { L.base.r(x + 14, y + 12, 5, 1, '#9fd0f2'); L.base.r(x + 28, y + 19, 6, 1, '#9fd0f2'); }
      L.base.ell(x + 24, y + 13, 5, 3, st); L.base.r(x + 22, y + 2, 4, 11, st); L.base.r(x + 22, y + 2, 1, 11, sh(st, 0.3));
      L.over.ell(x + 24, y - 1, 7, 3, st); L.over.ell(x + 24, y - 2, 5, 2, '#4f93d0');
      if (env.season !== 'winter') { L.over.r(x + 23, y - 8, 2, 6, '#cfe8fa'); L.over.px(x + 21, y - 5, '#cfe8fa'); L.over.px(x + 26, y - 5, '#cfe8fa'); }
    },
  };
  O.statue = {
    w: 1, h: 1,
    draw(L, x, y, env, opt) {
      const st = '#b9b4a8', br = (opt && opt.col) || '#5f8f7a';
      shadow(L.base, x + 8, y + 14, 7);
      L.base.r(x + 2, y + 4, 12, 11, st); L.base.r(x + 2, y + 4, 12, 2, sh(st, 0.25)); L.base.r(x + 13, y + 6, 1, 9, sh(st, -0.25));
      L.over.r(x + 5, y - 12, 6, 16, br); L.over.r(x + 6, y - 17, 4, 5, br); L.over.r(x + 3, y - 9, 2, 6, br); L.over.r(x + 11, y - 13, 2, 6, br); L.over.r(x + 5, y - 12, 1, 14, sh(br, 0.3));
      if (env.snow) { L.over.r(x + 6, y - 18, 4, 1, SNOW); }
    },
  };
  O.kiosk = { // LinkNYC-ish
    w: 1, h: 1,
    draw(L, x, y) {
      shadow(L.base, x + 8, y + 14, 4);
      L.base.r(x + 5, y + 2, 6, 12, '#3a3a44');
      L.over.r(x + 5, y - 12, 6, 14, '#3a3a44'); L.over.r(x + 6, y - 11, 4, 9, '#3d6fd8'); L.over.r(x + 6, y - 9, 4, 2, '#f4f1e8');
      L.glow.r(x + 6, y - 11, 4, 9, '#6f9fff');
    },
  };
  O.signpost = { // street sign; opt.text
    w: 1, h: 1,
    draw(L, x, y, env, opt) {
      L.base.r(x + 7, y + 2, 2, 12, '#77777f');
      L.over.r(x + 7, y - 14, 2, 16, '#77777f');
      const t = (opt && opt.text) || 'ST';
      const w = Art.textW(t) + 4;
      L.over.r(x + 8 - (w >> 1), y - 16, w, 7, '#2e7d4f'); L.over.text(x + 10 - (w >> 1), y - 15, t, '#ffffff');
    },
  };
  O.trafficlight = {
    w: 1, h: 1,
    draw(L, x, y) {
      L.base.r(x + 7, y + 2, 2, 12, '#55555f');
      L.over.r(x + 7, y - 20, 2, 22, '#55555f'); L.over.r(x + 4, y - 30, 8, 12, '#e0b530'); L.over.r(x + 5, y - 29, 6, 10, '#2a2238');
      L.over.r(x + 7, y - 28, 2, 2, '#d8473d'); L.over.r(x + 7, y - 25, 2, 2, '#6a5a20'); L.over.r(x + 7, y - 22, 2, 2, '#2f5a3a');
      L.glow.r(x + 7, y - 28, 2, 2, '#ff6a5a');
    },
  };
  O.watertower = { // decorative, for roofs. drawn on base
    w: 1, h: 1, nosolid: true,
    draw(L, x, y, env) {
      const w = '#8a5a3c';
      L.base.r(x + 2, y + 18, 1, 8, '#3a3340'); L.base.r(x + 13, y + 18, 1, 8, '#3a3340'); L.base.r(x + 7, y + 18, 1, 8, '#3a3340');
      L.base.r(x + 1, y + 6, 14, 13, w); for (let i = 3; i < 15; i += 3) L.base.r(x + i, y + 6, 1, 13, sh(w, -0.25));
      L.base.r(x + 1, y + 10, 14, 1, '#3a3340'); L.base.r(x + 1, y + 15, 14, 1, '#3a3340');
      for (let i = 0; i < 6; i++) L.base.r(x + 1 + i, y + 5 - i, 14 - i * 2, 1, i % 2 ? '#5a5560' : '#6c6672');
      if (env.snow) { L.base.r(x + 4, y + 2, 8, 1, SNOW); L.base.r(x + 6, y, 4, 2, SNOW); }
    },
  };

  // ---------- buildings ----------
  // spec: {style, col, trim, wT, roofT, faceT, seed, shop:{sign, awning, signCol, kind}, door: tileX offset (or null), fireEscape, name}
  const WINDOW_GLASS = '#3a4a68';
  function windowAt(L, x, y, w, h, frame, lit, env, curtain) {
    L.base.r(x - 1, y - 1, w + 2, h + 2, frame);
    L.base.r(x, y, w, h, WINDOW_GLASS);
    L.base.r(x, y, w, 1, sh(WINDOW_GLASS, -0.3));
    L.base.px(x + 1, y + 1, '#8fa8cc'); L.base.px(x + 2, y + 2, '#8fa8cc');
    if (w >= 6) L.base.r(x + (w >> 1), y, 1, h, frame);
    L.base.r(x, y + (h >> 1), w, 1, frame);
    if (curtain) L.base.r(x, y + 1, w, 2, curtain);
    L.base.r(x - 1, y + h + 1, w + 2, 1, sh(frame, -0.3));
    if (env.snow) L.base.r(x - 1, y + h, w + 2, 1, SNOW);
    if (lit) { L.glow.r(x, y, w, h, lit); if (w >= 6) L.glow.r(x + (w >> 1), y, 1, h, sh(lit, -0.35)); }
  }
  function brickTex(p, x, y, w, h, col, seed) {
    p.r(x, y, w, h, col);
    const d = sh(col, -0.14), l = sh(col, 0.1);
    for (let j = 0; j < h; j += 4) {
      p.r(x, y + j + 3, w, 1, d);
      for (let i = ((j / 4) % 2) * 4; i < w; i += 8) p.px(x + i, y + j + 1, d);
    }
    p.speck(x, y, w, h, l, 0.03, seed);
  }
  function roof(L, x, y, w, h, col, seed, env, extras) {
    const p = L.base;
    p.r(x, y, w, h, col);
    p.speck(x + 2, y + 2, w - 4, h - 4, sh(col, -0.1), 0.05, seed);
    p.r(x, y, w, 2, sh(col, 0.25)); p.r(x, y, 2, h, sh(col, 0.15)); p.r(x + w - 2, y, 2, h, sh(col, -0.2)); p.r(x, y + h - 3, w, 3, sh(col, 0.3)); p.r(x, y + h - 1, w, 1, sh(col, -0.3));
    if (env.snow) { p.c.globalAlpha = [0, 0.45, 0.8, 1][env.snow]; p.r(x + 2, y + 2, w - 4, h - 5, SNOW); p.c.globalAlpha = 1; }
    if (extras === false) return;
    // roof clutter
    const r = G.rng(seed + 99);
    if (h >= 28 && w >= 40) {
      const n = 1 + ((r() * (w / 48)) | 0);
      for (let i = 0; i < n; i++) {
        const k = r(), ex = x + 6 + ((r() * (w - 28)) | 0), ey = y + 4 + ((r() * Math.max(1, h - 30)) | 0);
        if (k < 0.33 && h >= 34) O.watertower.draw(L, ex, ey - 2, env);
        else if (k < 0.6) { p.r(ex, ey + 4, 10, 8, '#9aa3b2'); p.r(ex, ey + 4, 10, 2, '#c2c9d4'); p.r(ex + 2, ey + 7, 6, 3, '#55606f'); } // AC unit
        else if (k < 0.8) { p.r(ex, ey + 2, 12, 9, '#7fa8c8'); p.r(ex, ey + 2, 12, 1, '#b8d4e8'); p.r(ex + 6, ey + 2, 1, 9, '#55606f'); } // skylight
        else { p.r(ex + 2, ey + 6, 5, 6, '#77777f'); p.r(ex + 1, ey + 5, 7, 2, '#55555f'); } // vent
      }
    }
  }
  Art.roof = roof;
  function door(L, x, y, w, h, col, glass) {
    L.base.r(x - 1, y - 1, w + 2, h + 1, sh(col, -0.35));
    L.base.r(x, y, w, h, col);
    if (glass) { L.base.r(x + 2, y + 2, w - 4, h - 6, '#5b7ea8'); L.base.px(x + 3, y + 3, '#a8c4e0'); L.glow.r(x + 2, y + 2, w - 4, h - 6, '#ffd978'); }
    else { L.base.r(x + 2, y + 2, w - 4, (h >> 1) - 2, sh(col, -0.15)); L.base.r(x + 2, y + (h >> 1) + 1, w - 4, (h >> 1) - 3, sh(col, -0.15)); }
    L.base.px(x + w - 3, y + (h >> 1) + 1, '#f0c43c');
  }
  function awning(L, x, y, w, col, col2, striped) {
    for (let i = 0; i < 6; i++) L.base.r(x - (i >> 1), y + i, w + (i >> 1) * 2, 1, striped && i % 2 ? col2 : i < 2 ? sh(col, 0.15) : col);
    for (let i = 0; i < w + 4; i += 4) L.base.r(x - 2 + i, y + 6, 2, 1, col2 || sh(col, -0.3));
    L.base.r(x - 2, y + 6, w + 4, 1, sh(col, -0.3));
  }
  function fireEscape(L, x, y, floors, flH) {
    const c = '#2a2530';
    for (let f = 0; f < floors; f++) {
      const fy = y + f * flH;
      L.base.r(x, fy + 10, 22, 1, c); L.base.r(x, fy + 5, 22, 1, c);
      for (let i = 0; i < 22; i += 3) L.base.px(x + i, fy + 7, c), L.base.px(x + i, fy + 9, c), L.base.px(x + i, fy + 6, c), L.base.px(x + i, fy + 8, c);
      if (f < floors - 1) for (let i = 0; i < 6; i++) { L.base.px(x + 14 + i, fy + 11 + i * 2, c); L.base.px(x + 15 + i, fy + 11 + i * 2, c); L.base.px(x + 14 + i, fy + 12 + i * 2, c); }
    }
    L.base.r(x + 4, y + floors * flH - 4, 1, 8, c); L.base.r(x + 8, y + floors * flH - 4, 1, 8, c);
    for (let i = 0; i < 8; i += 2) L.base.r(x + 4, y + floors * flH - 4 + i, 5, 1, c);
  }

  Art.building = function (L, tx, ty, spec, env) {
    const x = tx * 16, y = ty * 16, w = spec.wT * 16, rh = spec.roofT * 16, fh = spec.faceT * 16;
    const seed = spec.seed || tx * 131 + ty * 17;
    const r = G.rng(seed);
    const col = spec.col || C.brick, trim = spec.trim || sh(col, 0.35);
    const style = spec.style || 'brick';
    const fy = y + rh; // facade top
    const p = L.base;
    // roof
    roof(L, x, y, w, rh, spec.roofCol || (style === 'tower' ? '#6c7080' : '#5d5560'), seed, env, spec.roofExtras);
    if (fh <= 0) return;
    // facade body
    if (style === 'tower') {
      p.r(x, fy, w, fh, sh(col, -0.25));
      // curtain wall
      for (let j = 2; j < fh - 30; j += 8) for (let i = 2; i < w - 2; i += 6) {
        const lit = r() < 0.45;
        p.r(x + i, fy + j, 5, 6, col); p.px(x + i, fy + j, sh(col, 0.35)); p.r(x + i, fy + j + 5, 5, 1, sh(col, -0.2));
        if (lit) L.glow.r(x + i, fy + j, 5, 6, r() < 0.8 ? '#ffe9a8' : '#bfe0ff');
      }
      p.r(x, fy, w, 2, sh(col, 0.4)); p.r(x, fy, 1, fh, sh(col, 0.2)); p.r(x + w - 1, fy, 1, fh, sh(col, -0.4));
      p.r(x, fy + fh - 30, w, 30, spec.baseCol || '#4a4a58'); p.r(x, fy + fh - 30, w, 2, '#77778a');
    } else if (style === 'limestone' || style === 'museum') {
      p.r(x, fy, w, fh, col);
      for (let j = 7; j < fh; j += 8) p.r(x, fy + j, w, 1, sh(col, -0.1));
      for (let j = 0; j < fh; j += 8) for (let i = ((j / 8) % 2) * 8; i < w; i += 16) p.r(x + i, fy + j, 1, 8, sh(col, -0.1));
      p.r(x, fy, w, 3, sh(col, 0.3)); p.r(x, fy + 3, w, 1, sh(col, -0.25));
    } else if (style === 'warehouse') {
      brickTex(p, x, fy, w, fh, col, seed);
      p.r(x, fy, w, 2, sh(col, -0.3));
    } else if (style === 'brownstone') {
      p.r(x, fy, w, fh, col);
      p.speck(x, fy, w, fh, sh(col, -0.1), 0.04, seed);
      p.r(x, fy, w, 4, sh(col, -0.3)); p.r(x - 0, fy + 4, w, 1, sh(col, 0.2));
      for (let i = 2; i < w; i += 5) p.r(x + i, fy + 1, 2, 2, sh(col, -0.1));
    } else { // brick tenement
      brickTex(p, x, fy, w, fh, col, seed);
      p.r(x, fy, w, 4, trim); p.r(x, fy + 4, w, 1, sh(trim, -0.35)); // cornice
      for (let i = 1; i < w; i += 4) p.r(x + i, fy + 2, 2, 2, sh(trim, -0.2));
    }
    p.r(x, fy, 1, fh, sh(col, -0.3)); p.r(x + w - 1, fy, 1, fh, sh(col, -0.35));

    // upper floors windows (not tower)
    const groundH = spec.groundH || 32;
    const upH = fh - groundH;
    if (style !== 'tower' && style !== 'museum' && upH >= 14) {
      const floors = Math.floor((upH - 4) / 16);
      const cols = Math.floor(w / 16);
      for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
        const wx = x + c * 16 + 4, wy = fy + 7 + f * 16 + (upH - 4 - floors * 16);
        const lit = r() < 0.5 ? (r() < 0.8 ? '#ffd978' : r() < 0.5 ? '#ffb0d8' : '#a8d8ff') : null;
        const curtain = r() < 0.3 ? G.pick(['#e8e2d0', '#d8473d', '#6fa8d8', '#f0c43c'], r()) : null;
        if (spec.mural && f < floors) continue;
        windowAt(L, wx, wy, 8, 9, style === 'brownstone' ? sh(col, -0.3) : trim, lit, env, curtain);
        if (r() < 0.12 && env.season === 'summer') { p.r(wx + 1, wy + 6, 6, 4, '#c9ccd4'); p.r(wx + 1, wy + 9, 6, 1, '#77777f'); } // window AC
      }
      if (spec.fireEscape && floors >= 1) fireEscape(L, x + (spec.fireEscape === true ? 13 : spec.fireEscape), fy + 12 + (upH - 4 - floors * 16), floors, 16);
      if (spec.mural) Art.mural(p, x + 3, fy + 7, w - 6, upH - 9, spec.mural, seed);
    }
    // ground floor
    const gy = fy + fh - groundH;
    const dT = spec.door; // tile offset of door within building
    if (spec.shop) {
      const s = spec.shop;
      const sc = s.frontCol || sh(col, -0.3);
      p.r(x + 1, gy + 10, w - 2, groundH - 10, sc);
      // sign band
      p.r(x + 1, gy, w - 2, 10, s.signBg || '#2a2238'); p.r(x + 1, gy, w - 2, 1, sh(s.signBg || '#2a2238', 0.3));
      if (s.sign) { p.ctext(x + w / 2, gy + 3, s.sign, s.signCol || '#f4f1e8'); if (s.neon) L.glow.ctext(x + w / 2, gy + 3, s.sign, s.neon); }
      // display windows
      for (let c = 0; c < spec.wT; c++) {
        if (c === dT) continue;
        const wx = x + c * 16 + 2;
        p.r(wx, gy + 13, 12, 13, '#2a2238'); p.r(wx + 1, gy + 14, 10, 11, '#4a6588');
        p.px(wx + 2, gy + 15, '#a8c4e0'); p.px(wx + 3, gy + 16, '#a8c4e0');
        if (s.display) s.display(p, wx + 1, gy + 14, c, r);
        else { p.r(wx + 2, gy + 21, 3, 4, G.pick(['#d8473d', '#f0c43c', '#3fa652', '#ee8a2e'], r())); p.r(wx + 7, gy + 20, 3, 5, G.pick(['#8e5bc4', '#f4f1e8', '#2fa7a0'], r())); }
        L.glow.r(wx + 1, gy + 14, 10, 11, s.glow || '#ffd978');
        p.r(wx, gy + 26, 12, 6, sh(sc, -0.15));
      }
      if (s.awning) awning(L, x + 2, gy + 9, w - 4, s.awning, s.awning2 || '#f4f1e8', s.striped);
    } else if (style === 'tower') {
      for (let c = 0; c < spec.wT; c++) { if (c === dT) continue; const wx = x + c * 16 + 1; p.r(wx, gy + 6, 14, 22, '#33415c'); p.r(wx + 1, gy + 7, 12, 20, '#5d7fa8'); p.r(wx + 2, gy + 8, 2, 6, '#a8c4e0'); L.glow.r(wx + 1, gy + 7, 12, 20, '#ffe9a8'); }
      if (spec.name) { p.ctext(x + w / 2, gy - 0, spec.name, '#f4f1e8'); }
    } else if (style === 'museum') {
      // columns + steps handled by map; draw big columns
      const n = Math.max(2, Math.floor(w / 24));
      p.r(x, fy + 4, w, 10, sh(col, 0.2)); p.r(x, fy + 14, w, 2, sh(col, -0.3));
      if (spec.name) p.ctext(x + w / 2, fy + 7, spec.name, sh(col, -0.6));
      for (let i = 0; i < n; i++) {
        const cx = Math.round(x + 8 + (i * (w - 22)) / (n - 1));
        if (dT !== null && dT !== undefined && Math.abs(cx + 3 - (x + dT * 16 + 8)) < 9) continue;
        p.r(cx, fy + 16, 6, fh - 20, sh(col, 0.25)); p.r(cx, fy + 16, 1, fh - 20, '#ffffff'); p.r(cx + 4, fy + 16, 2, fh - 20, sh(col, -0.2));
        p.r(cx - 1, fy + 16, 8, 2, sh(col, 0.1)); p.r(cx - 1, fy + fh - 5, 8, 2, sh(col, -0.1));
      }
      p.r(x, fy + fh - 3, w, 3, sh(col, -0.2));
      if (spec.banners) spec.banners.forEach((b, i) => {
        const bx = x + 20 + i * ((w - 52) / Math.max(1, spec.banners.length - 1));
        p.r(bx, fy + 18, 10, fh - 30, b); p.r(bx, fy + 18, 10, 1, sh(b, 0.3)); p.r(bx + 2, fy + 24, 6, 6, sh(b, 0.4));
      });
    } else {
      // residential ground floor: small windows + stoop
      for (let c = 0; c < spec.wT && groundH >= 30; c++) {
        if (c === dT || (spec.noWin && spec.noWin.indexOf(c) >= 0)) continue;
        windowAt(L, x + c * 16 + 4, gy + 8, 8, 10, style === 'brownstone' ? sh(col, -0.3) : trim, r() < 0.5 ? '#ffd978' : null, env, r() < 0.4 ? '#e8e2d0' : null);
        if (r() < 0.5) { p.r(x + c * 16 + 3, gy + 20, 10, 1, '#2a2530'); for (let i = 0; i < 10; i += 2) p.px(x + c * 16 + 3 + i, gy + 19, '#2a2530'); } // window guard
      }
      p.r(x, gy + groundH - 5, w, 5, sh(col, -0.3));
    }
    // door
    if (dT !== null && dT !== undefined) {
      const dx = x + dT * 16 + 2;
      const dcol = spec.doorCol || (style === 'tower' ? '#77778a' : spec.shop ? '#4a3a34' : '#5a2f2a');
      door(L, dx, gy + groundH - 21, 12, 21, dcol, spec.shop || style === 'tower' || spec.glassDoor);
      if (style === 'brownstone' || spec.stoop) { p.r(dx - 2, gy + groundH - 3, 16, 3, '#b9b4a8'); p.r(dx - 2, gy + groundH - 3, 16, 1, '#dcd8cf'); }
      if (spec.canopy) { // doorman canopy
        const cc = spec.canopy;
        p.r(dx - 3, gy + groundH - 28, 18, 7, cc); p.r(dx - 3, gy + groundH - 28, 18, 1, sh(cc, 0.3)); p.r(dx - 3, gy + groundH - 22, 18, 1, sh(cc, -0.3));
        if (spec.number) p.ctext(dx + 6, gy + groundH - 27, spec.number, '#f4f1e8');
      }
      if (spec.number && !spec.canopy) p.ctext(dx + 6, gy + groundH - 28, spec.number, sh(col, 0.6));
    }
    if (spec.billboard) { // on roof
      const b = spec.billboard, bx = x + 6, bw = w - 12, by = y + rh - 26;
      p.r(bx + 4, by + 18, 2, 8, '#3a3340'); p.r(bx + bw - 6, by + 18, 2, 8, '#3a3340');
      p.r(bx, by, bw, 19, '#1b1726'); p.r(bx + 1, by + 1, bw - 2, 17, b.bg);
      p.ctext(bx + bw / 2, by + 4, b.t1, b.fg || '#ffffff'); if (b.t2) p.ctext(bx + bw / 2, by + 11, b.t2, b.fg2 || b.fg || '#ffffff');
      L.glow.r(bx + 1, by + 1, bw - 2, 17, b.bg); L.glow.ctext(bx + bw / 2, by + 4, b.t1, b.fg || '#ffffff'); if (b.t2) L.glow.ctext(bx + bw / 2, by + 11, b.t2, b.fg2 || b.fg || '#ffffff');
    }
    if (spec.scaffold) { // sidewalk shed
      const sy = gy + 8;
      L.over.r(x, sy - 6, w, 8, '#2e6b4a'); L.over.r(x, sy - 6, w, 1, '#4a9a6c'); L.over.r(x, sy + 1, w, 1, '#1f4a33');
      for (let i = 0; i < w; i += 16) { p.r(x + i + 1, sy + 2, 1, groundH - 6, '#8c8f99'); L.over.r(x + i + 1, sy + 2, 1, 4, '#8c8f99'); }
      L.over.ctext(x + w / 2, sy - 4, 'POST NO BILLS', '#9fd0b4');
    }
  };

  // murals for warehouses
  Art.mural = function (p, x, y, w, h, kind, seed) {
    const r = G.rng(seed + 5);
    const pal = ['#ee7fb0', '#f0c43c', '#2fa7a0', '#8e5bc4', '#ee8a2e', '#3d6fd8', '#f4f1e8', '#d8473d'];
    if (kind === 'shapes') {
      p.r(x, y, w, h, '#2a2238');
      for (let i = 0; i < 9; i++) { const c = G.pick(pal, r()); const ex = x + ((r() * (w - 10)) | 0) + 5, ey = y + ((r() * (h - 8)) | 0) + 4; if (r() < 0.5) p.ell(ex, ey, 3 + ((r() * 5) | 0), 3 + ((r() * 4) | 0), c); else p.r(ex - 4, ey - 3, 6 + ((r() * 8) | 0), 4 + ((r() * 5) | 0), c); }
    } else if (kind === 'face') {
      p.r(x, y, w, h, '#2fa7a0');
      const cx = x + (w >> 1), cy = y + (h >> 1);
      p.ell(cx, cy, Math.min(14, (w >> 1) - 2), (h >> 1) - 1, '#f0c43c'); p.r(cx - 6, cy - 3, 4, 3, '#2a2238'); p.r(cx + 3, cy - 3, 4, 3, '#2a2238'); p.r(cx - 5, cy + 4, 11, 2, '#d8473d'); p.px(cx - 5, cy - 2, '#fff'); p.px(cx + 4, cy - 2, '#fff');
      for (let i = 0; i < w; i += 6) p.r(x + i, y, 3, 2, '#ee7fb0');
    } else if (kind === 'waves') {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = Math.sin(i * 0.25 + Math.sin(j * 0.4) * 2) + j * 0.15; p.px(x + i, y + j, pal[(((v % 4) + 4) % 4 | 0) + 1]); }
    } else { // tags
      p.r(x, y, w, h, '#77707a');
      for (let i = 0; i < 6; i++) { const c = G.pick(pal, r()); let tx2 = x + 2 + ((r() * (w - 18)) | 0), ty2 = y + 1 + ((r() * (h - 6)) | 0); p.text(tx2, ty2, G.pick(['RSK', 'NOPE', 'BK', 'LOVE', 'ZAP', 'YO', 'LES', 'OK!', '718'], r()), c); }
    }
  };

  // ---------- interior walls / furniture ----------
  const F = (Art.furn = {});
  Art.wall = function (p, x, y, w, col, trimCol) { // 2-tile tall back wall strip at px
    p.r(x, y, w, 32, col); p.r(x, y, w, 2, sh(col, -0.3)); p.r(x, y + 26, w, 6, trimCol || sh(col, -0.25)); p.r(x, y + 26, w, 1, sh(col, 0.2));
  };
  F.bed = { w: 1, h: 2, draw(L, x, y, env, o) { const c = (o && o.col) || '#5a7fd0'; L.base.r(x + 1, y + 1, 14, 30, '#8a5a36'); L.base.r(x + 2, y + 2, 12, 8, '#f4f1e8'); L.base.r(x + 3, y + 3, 10, 5, '#ffffff'); L.base.r(x + 2, y + 10, 12, 19, c); L.base.r(x + 2, y + 10, 12, 2, sh(c, 0.3)); L.base.r(x + 2, y + 27, 12, 2, sh(c, -0.25)); } };
  F.bigbed = { w: 2, h: 2, draw(L, x, y, env, o) { const c = (o && o.col) || '#c05a6a'; L.base.r(x + 1, y + 1, 30, 30, '#6b4a34'); L.base.r(x + 2, y + 2, 28, 8, '#f4f1e8'); L.base.r(x + 4, y + 3, 10, 5, '#fff'); L.base.r(x + 18, y + 3, 10, 5, '#fff'); L.base.r(x + 2, y + 10, 28, 19, c); L.base.r(x + 2, y + 10, 28, 2, sh(c, 0.3)); L.base.r(x + 2, y + 27, 28, 2, sh(c, -0.25)); } };
  F.mattress = { w: 1, h: 2, draw(L, x, y) { L.base.r(x + 1, y + 3, 14, 28, '#d8d2c0'); L.base.r(x + 2, y + 4, 12, 7, '#f4f1e8'); L.base.r(x + 2, y + 12, 12, 17, '#8a93a8'); L.base.r(x + 2, y + 12, 12, 2, '#a8b0c4'); } };
  F.couch = { w: 2, h: 1, draw(L, x, y, env, o) { const c = (o && o.col) || '#7a8a5a'; L.base.r(x + 1, y + 1, 30, 14, sh(c, -0.25)); L.base.r(x + 1, y + 1, 30, 6, c); L.base.r(x + 3, y + 7, 12, 6, sh(c, 0.15)); L.base.r(x + 17, y + 7, 12, 6, sh(c, 0.15)); L.base.r(x + 1, y + 5, 3, 10, c); L.base.r(x + 28, y + 5, 3, 10, c); } };
  F.table = { w: 1, h: 1, draw(L, x, y, env, o) { const c = (o && o.col) || '#b0794a'; L.base.r(x + 1, y + 3, 14, 9, c); L.base.r(x + 1, y + 3, 14, 2, sh(c, 0.25)); L.base.r(x + 2, y + 12, 2, 3, sh(c, -0.4)); L.base.r(x + 12, y + 12, 2, 3, sh(c, -0.4)); if (o && o.item) o.item(L.base, x, y); } };
  F.desk = { w: 2, h: 1, draw(L, x, y, env, o) { const c = (o && o.col) || '#d8d2c0'; L.base.r(x + 1, y + 4, 30, 9, c); L.base.r(x + 1, y + 4, 30, 2, sh(c, 0.3)); L.base.r(x + 2, y + 13, 2, 2, '#55555f'); L.base.r(x + 28, y + 13, 2, 2, '#55555f'); L.base.r(x + 9, y - 4, 13, 9, '#2a2238'); L.base.r(x + 10, y - 3, 11, 7, (o && o.screen) || '#6fa8d8'); L.base.r(x + 14, y + 5, 3, 1, '#2a2238'); L.base.r(x + 11, y + 7, 9, 2, '#9aa0aa'); L.glow.r(x + 10, y - 3, 11, 7, '#a8d8ff'); if (o && o.messy) { L.base.r(x + 3, y + 6, 4, 3, '#f4f1e8'); L.base.r(x + 24, y + 6, 3, 4, '#d8473d'); } } };
  F.chair = { w: 1, h: 1, nosolid: true, draw(L, x, y, env, o) { const c = (o && o.col) || '#3a3a48'; L.base.r(x + 4, y + 3, 8, 8, c); L.base.r(x + 4, y + 3, 8, 2, sh(c, 0.3)); L.base.r(x + 7, y + 11, 2, 3, '#55555f'); L.base.r(x + 4, y + 14, 8, 1, '#55555f'); } };
  F.stool = { w: 1, h: 1, nosolid: true, draw(L, x, y) { L.base.ell(x + 8, y + 7, 4, 3, '#8a3a3a'); L.base.ell(x + 8, y + 6, 4, 2, '#c05050'); L.base.r(x + 7, y + 9, 2, 5, '#77777f'); L.base.r(x + 5, y + 14, 6, 1, '#55555f'); } };
  F.plant = { w: 1, h: 1, draw(L, x, y, env, o) { const s = (o && o.stage) === undefined ? 2 : o.stage; L.base.r(x + 5, y + 10, 6, 5, '#c0683c'); L.base.r(x + 4, y + 9, 8, 2, '#d8804c'); if (o && o.dead) { L.base.r(x + 7, y + 4, 1, 5, '#8a7a4a'); L.base.px(x + 6, y + 5, '#8a7a4a'); L.base.px(x + 9, y + 6, '#8a7a4a'); return; } const g = '#3f9a45'; L.base.r(x + 7, y + 8 - s * 2, 2, s * 2 + 1, g); if (s >= 1) { L.base.ell(x + 5, y + 6, 2, 1, g); L.base.ell(x + 11, y + 5, 2, 1, '#58b85a'); } if (s >= 2) { L.base.ell(x + 8, y + 2, 3, 2, '#58b85a'); L.base.ell(x + 4, y + 3, 2, 1, g); L.base.ell(x + 12, y + 2, 2, 1, g); } if (s >= 3) { L.base.ell(x + 8, y, 2, 2, '#ee7fb0'); L.base.px(x + 8, y, '#f0c43c'); } } };
  F.bigplant = { w: 1, h: 1, draw(L, x, y) { L.base.r(x + 4, y + 9, 8, 6, '#c0683c'); L.base.r(x + 3, y + 8, 10, 2, '#d8804c'); const g = '#3f9a45'; L.base.r(x + 7, y - 2, 2, 10, '#2c7538'); L.over.ell(x + 8, y - 8, 6, 5, g); L.over.ell(x + 4, y - 4, 3, 2, '#58b85a'); L.over.ell(x + 12, y - 5, 3, 2, '#58b85a'); L.over.ell(x + 8, y - 11, 3, 2, '#58b85a'); } };
  F.fridge = { w: 1, h: 1, draw(L, x, y) { L.base.r(x + 2, y - 12, 12, 26, '#e4e7ec'); L.base.r(x + 2, y - 12, 12, 1, '#fff'); L.base.r(x + 2, y - 2, 12, 1, '#9aa0aa'); L.base.r(x + 12, y - 9, 1, 5, '#77777f'); L.base.r(x + 12, y + 1, 1, 8, '#77777f'); L.base.r(x + 13, y - 12, 1, 26, '#b0b6c0'); L.base.px(x + 5, y - 8, '#d8473d'); L.base.px(x + 7, y - 6, '#f0c43c'); } };
  F.stove = { w: 1, h: 1, draw(L, x, y) { L.base.r(x + 1, y - 2, 14, 16, '#d0d3da'); L.base.r(x + 1, y - 2, 14, 6, '#3a3a44'); L.base.ell(x + 5, y, 2, 1, '#77777f'); L.base.ell(x + 11, y, 2, 1, '#77777f'); L.base.r(x + 3, y + 6, 10, 6, '#2a2238'); L.base.r(x + 3, y + 5, 10, 1, '#9aa0aa'); } };
  F.counter = { w: 1, h: 1, draw(L, x, y, env, o) { const c = (o && o.col) || '#8a5a36', t = (o && o.top) || '#d8d2c0'; L.base.r(x, y - 2, 16, 6, t); L.base.r(x, y - 2, 16, 1, sh(t, 0.3)); L.base.r(x, y + 4, 16, 11, c); L.base.r(x, y + 4, 16, 1, sh(c, -0.3)); L.base.r(x + 7, y + 6, 1, 8, sh(c, -0.2)); if (o && o.item) o.item(L.base, x, y); } };
  F.shelf = { w: 1, h: 1, draw(L, x, y, env, o) { const c = '#8a5a36'; L.base.r(x, y - 14, 16, 29, c); L.base.r(x + 1, y - 13, 14, 27, sh(c, -0.35)); const r = G.rng(x * 3 + y * 7 + ((o && o.seed) || 0)); const pal = (o && o.pal) || ['#d8473d', '#f0c43c', '#3fa652', '#3d6fd8', '#ee8a2e', '#f4f1e8', '#8e5bc4']; for (let s = 0; s < 4; s++) { const sy = y - 12 + s * 7; L.base.r(x + 1, sy + 5, 14, 1, c); let ix = x + 1; while (ix < x + 14) { const iw = (o && o.books) ? 1 + ((r() * 2) | 0) : 2 + ((r() * 2) | 0); L.base.r(ix, sy + 5 - 4 + ((r() * 2) | 0), iw, 5, G.pick(pal, r())); ix += iw + ((o && o.books) ? 0 : 1); } } } };
  F.tv = { w: 2, h: 1, draw(L, x, y) { L.base.r(x + 2, y + 8, 28, 6, '#5a3d28'); L.base.r(x + 5, y - 8, 22, 15, '#2a2238'); L.base.r(x + 6, y - 7, 20, 13, '#3d6fd8'); L.base.r(x + 8, y - 4, 8, 6, '#ee7fb0'); L.base.r(x + 17, y - 1, 6, 5, '#f0c43c'); L.glow.r(x + 6, y - 7, 20, 13, '#8fb8ff'); } };
  F.rug = { w: 3, h: 2, nosolid: true, draw(L, x, y, env, o) { const c = (o && o.col) || '#b0503c'; L.base.r(x + 2, y + 2, 44, 28, c); L.base.r(x + 4, y + 4, 40, 24, sh(c, 0.2)); L.base.r(x + 6, y + 6, 36, 20, c); for (let i = 8; i < 40; i += 6) L.base.r(x + i, y + 14, 3, 3, '#f0c43c'); } };
  F.drums = { w: 2, h: 1, draw(L, x, y) { L.base.ell(x + 16, y + 8, 7, 6, '#d8473d'); L.base.ell(x + 16, y + 8, 5, 4, '#f4f1e8'); L.base.ell(x + 6, y + 4, 4, 2, '#e0c060'); L.base.ell(x + 26, y + 4, 4, 2, '#e0c060'); L.base.r(x + 6, y + 5, 1, 9, '#77777f'); L.base.r(x + 26, y + 5, 1, 9, '#77777f'); L.base.ell(x + 9, y + 11, 3, 2, '#3d6fd8'); L.base.ell(x + 23, y + 11, 3, 2, '#3d6fd8'); } };
  F.easel = { w: 1, h: 1, draw(L, x, y) { L.base.r(x + 3, y + 2, 1, 13, '#8a5a36'); L.base.r(x + 12, y + 2, 1, 13, '#8a5a36'); L.base.r(x + 3, y - 8, 10, 12, '#f4f1e8'); L.base.r(x + 5, y - 6, 4, 4, '#ee7fb0'); L.base.r(x + 8, y - 3, 4, 5, '#2fa7a0'); L.base.r(x + 2, y + 4, 12, 1, '#8a5a36'); } };
  F.sink = { w: 1, h: 1, draw(L, x, y) { F.counter.draw(L, x, y, null, { col: '#e4e7ec', top: '#f4f1e8' }); L.base.r(x + 3, y - 1, 10, 4, '#9aa0aa'); L.base.r(x + 7, y - 4, 2, 3, '#77777f'); } };
  F.toilet = { w: 1, h: 1, draw(L, x, y) { L.base.r(x + 4, y, 8, 5, '#f4f1e8'); L.base.ell(x + 8, y + 9, 4, 4, '#f4f1e8'); L.base.ell(x + 8, y + 9, 2, 2, '#b8d4e8'); } };
  F.tub = { w: 2, h: 1, draw(L, x, y) { L.base.r(x + 1, y + 1, 30, 14, '#f4f1e8'); L.base.r(x + 3, y + 3, 26, 9, '#b8d4e8'); L.base.r(x + 1, y + 14, 30, 1, '#9aa0aa'); L.base.r(x + 27, y, 2, 3, '#77777f'); } };
  F.register = { w: 1, h: 1, draw(L, x, y, env, o) { F.counter.draw(L, x, y, env, o); L.base.r(x + 4, y - 8, 9, 7, '#3a3a44'); L.base.r(x + 5, y - 7, 7, 3, '#7fd0a0'); L.base.r(x + 3, y - 1, 11, 2, '#55555f'); L.glow.r(x + 5, y - 7, 7, 3, '#7fffb0'); } };
  F.espresso = { w: 1, h: 1, draw(L, x, y, env, o) { F.counter.draw(L, x, y, env, o); L.base.r(x + 2, y - 11, 12, 10, '#c9ccd4'); L.base.r(x + 2, y - 11, 12, 2, '#e9ecf2'); L.base.r(x + 4, y - 6, 3, 3, '#2a2238'); L.base.r(x + 9, y - 6, 3, 3, '#2a2238'); L.base.px(x + 5, y - 9, '#d8473d'); L.base.px(x + 10, y - 9, '#3fa652'); } };
  F.urn = { w: 1, h: 1, draw(L, x, y, env, o) { F.counter.draw(L, x, y, env, o); L.base.r(x + 4, y - 12, 8, 11, '#9aa0aa'); L.base.r(x + 4, y - 12, 8, 1, '#e9ecf2'); L.base.r(x + 5, y - 12, 1, 11, '#c9ccd4'); L.base.r(x + 7, y - 3, 2, 2, '#2a2238'); L.base.r(x + 6, y - 14, 4, 2, '#2a2238'); } };
  F.milk = { w: 1, h: 1, draw(L, x, y, env, o) { F.counter.draw(L, x, y, env, o); L.base.r(x + 3, y - 8, 4, 7, '#f4f1e8'); L.base.r(x + 3, y - 8, 4, 2, '#3d6fd8'); L.base.r(x + 9, y - 7, 5, 6, '#c9ccd4'); L.base.r(x + 13, y - 5, 2, 1, '#c9ccd4'); } };
  F.icebin = { w: 1, h: 1, draw(L, x, y, env, o) { F.counter.draw(L, x, y, env, o); L.base.r(x + 2, y - 3, 12, 6, '#55606f'); L.base.r(x + 3, y - 2, 10, 4, '#cfe8fa'); L.base.px(x + 5, y - 1, '#fff'); L.base.px(x + 9, y, '#fff'); L.base.px(x + 11, y - 2, '#fff'); } };
  F.pastry = { w: 1, h: 1, draw(L, x, y, env, o) { F.counter.draw(L, x, y, env, o); L.base.r(x + 1, y - 9, 14, 9, '#a8c4e0'); L.base.r(x + 1, y - 9, 14, 1, '#e9ecf2'); L.base.r(x + 1, y - 5, 14, 1, '#8a9ab0'); L.base.r(x + 3, y - 8, 3, 2, '#d8a06a'); L.base.r(x + 8, y - 8, 4, 2, '#8a5a36'); L.base.r(x + 3, y - 3, 4, 2, '#ee7fb0'); L.base.r(x + 9, y - 3, 3, 2, '#d8a06a'); L.glow.r(x + 1, y - 9, 14, 9, '#fff0c0'); } };
  F.bar = F.counter;
  F.taps = { w: 1, h: 1, draw(L, x, y, env, o) { F.counter.draw(L, x, y, env, o); for (let i = 0; i < 3; i++) { L.base.r(x + 3 + i * 4, y - 9, 2, 8, '#c9ccd4'); L.base.r(x + 3 + i * 4, y - 11, 2, 3, ['#d8473d', '#f0c43c', '#3fa652'][i]); } } };
  F.jukebox = { w: 1, h: 1, draw(L, x, y) { L.base.r(x + 2, y - 10, 12, 24, '#8a3a3a'); L.base.ell(x + 8, y - 9, 6, 4, '#c05050'); L.base.r(x + 4, y - 6, 8, 7, '#f0c43c'); L.base.r(x + 4, y + 3, 8, 8, '#2a2238'); L.base.r(x + 5, y - 5, 2, 5, '#ee7fb0'); L.base.r(x + 9, y - 5, 2, 5, '#2fa7a0'); L.glow.r(x + 4, y - 6, 8, 7, '#ffe070'); } };
  F.pooltable = { w: 2, h: 1, draw(L, x, y) { L.base.r(x + 1, y - 2, 30, 16, '#5a3d28'); L.base.r(x + 3, y, 26, 11, '#2f8a4a'); L.base.px(x + 10, y + 4, '#f4f1e8'); L.base.px(x + 20, y + 6, '#d8473d'); L.base.px(x + 22, y + 3, '#f0c43c'); L.base.px(x + 17, y + 8, '#2a2238'); } };
  F.painting = { w: 1, h: 1, nosolid: true, draw(L, x, y, env, o) { Art.painting(L.base, x + 1, y + 2, (o && o.kind) || 'abstract', (o && o.w) || 14, (o && o.h) || 11); } };
  F.pedestal = { w: 1, h: 1, draw(L, x, y, env, o) { L.base.r(x + 3, y + 4, 10, 11, '#e4e0d4'); L.base.r(x + 3, y + 4, 10, 2, '#fff'); L.base.r(x + 12, y + 6, 1, 9, '#b9b4a8'); if (o && o.item) o.item(L, x, y); } };
  F.rope = { w: 1, h: 1, draw(L, x, y) { L.base.r(x + 1, y + 6, 2, 8, '#c8a84a'); L.base.r(x + 13, y + 6, 2, 8, '#c8a84a'); L.base.r(x + 3, y + 8, 10, 1, '#a83a3a'); L.base.r(x + 5, y + 9, 6, 1, '#a83a3a'); } };
  F.column = { w: 1, h: 1, draw(L, x, y, env, o) { const c = (o && o.col) || '#5a6a62'; L.base.r(x + 4, y - 2, 8, 16, c); L.base.r(x + 4, y - 2, 2, 16, sh(c, 0.25)); L.base.r(x + 10, y - 2, 2, 16, sh(c, -0.25)); L.over.r(x + 4, y - 18, 8, 16, c); L.over.r(x + 4, y - 18, 2, 16, sh(c, 0.25)); L.over.r(x + 10, y - 18, 2, 16, sh(c, -0.25)); if (o && o.sign) { L.over.r(x + 3, y - 14, 10, 9, '#1b1726'); L.over.ctext(x + 8, y - 12, o.sign, '#f4f1e8'); } } };
  F.sbench = { w: 2, h: 1, draw(L, x, y) { L.base.r(x + 1, y + 4, 30, 8, '#a8794a'); L.base.r(x + 1, y + 4, 30, 2, '#c8996a'); for (let i = 8; i < 30; i += 8) L.base.r(x + i, y + 4, 1, 8, '#5a3d28'); L.base.r(x + 2, y + 12, 2, 3, '#2a2238'); L.base.r(x + 28, y + 12, 2, 3, '#2a2238'); } };
  F.turnstile = { w: 1, h: 1, nosolid: true, draw(L, x, y) { L.base.r(x, y + 2, 4, 12, '#9aa0aa'); L.base.r(x, y + 2, 4, 2, '#c9ccd4'); L.base.r(x + 12, y + 2, 4, 12, '#9aa0aa'); L.base.r(x + 12, y + 2, 4, 2, '#c9ccd4'); L.base.r(x + 4, y + 7, 8, 2, '#c9ccd4'); L.base.px(x + 1, y + 5, '#3fa652'); L.glow.px(x + 1, y + 5, '#7dffa0'); } };
  F.machine = { w: 1, h: 1, draw(L, x, y, env, o) { const c = (o && o.col) || '#3d6fd8'; L.base.r(x + 1, y - 12, 14, 26, '#c9ccd4'); L.base.r(x + 2, y - 11, 12, 8, c); L.base.r(x + 3, y - 1, 6, 5, '#2a2238'); L.base.r(x + 11, y - 1, 2, 4, '#f0c43c'); L.base.r(x + 3, y + 7, 10, 3, '#55555f'); L.glow.r(x + 2, y - 11, 12, 8, c); } };
  F.washer = { w: 1, h: 1, draw(L, x, y) { L.base.r(x + 1, y - 6, 14, 20, '#e4e7ec'); L.base.r(x + 1, y - 6, 14, 4, '#c9ccd4'); L.base.ell(x + 8, y + 5, 4, 4, '#55606f'); L.base.ell(x + 8, y + 5, 3, 3, '#7fa8c8'); L.base.px(x + 3, y - 4, '#d8473d'); L.base.px(x + 5, y - 4, '#3fa652'); } };
  F.books = { w: 1, h: 1, draw(L, x, y) { F.table.draw(L, x, y, null, { col: '#8a5a36' }); const pal = ['#d8473d', '#f0c43c', '#3fa652', '#3d6fd8', '#f4f1e8']; for (let i = 0; i < 4; i++) L.base.r(x + 2 + i * 3, y - 1 + (i % 2), 3, 5, pal[i]); L.base.r(x + 3, y + 5, 9, 2, pal[4]); } };
  F.stage = { w: 1, h: 1, nosolid: true, draw(L, x, y) { L.base.r(x, y, 16, 16, '#6b4a34'); L.base.r(x, y, 16, 2, '#8a6446'); L.base.r(x, y + 12, 16, 4, '#4c3424'); } };
  F.mic = { w: 1, h: 1, nosolid: true, draw(L, x, y) { L.base.r(x + 7, y - 4, 1, 16, '#77777f'); L.base.r(x + 5, y + 12, 5, 1, '#55555f'); L.base.r(x + 6, y - 7, 3, 3, '#2a2238'); } };
  F.booth = { w: 1, h: 1, draw(L, x, y, env, o) { const c = (o && o.col) || '#a83a3a'; L.base.r(x + 1, y - 4, 14, 18, sh(c, -0.25)); L.base.r(x + 2, y - 3, 12, 8, c); L.base.r(x + 2, y + 6, 12, 6, sh(c, 0.15)); } };
  F.crate = { w: 1, h: 1, draw(L, x, y, env, o) { const c = (o && o.col) || '#b0794a'; L.base.r(x + 1, y + 3, 14, 12, c); L.base.r(x + 1, y + 3, 14, 1, sh(c, 0.3)); L.base.r(x + 1, y + 8, 14, 1, sh(c, -0.3)); const pc = (o && o.prod) || '#ee8a2e'; for (let i = 0; i < 4; i++) L.base.ell(x + 3 + i * 3, y + 2, 1, 1, pc); } };
  F.cooler = { w: 1, h: 1, draw(L, x, y, env, o) { L.base.r(x, y - 14, 16, 29, '#c9ccd4'); L.base.r(x + 1, y - 13, 14, 26, '#5d8fb5'); const pal = ['#d8473d', '#f0c43c', '#3fa652', '#ee8a2e', '#f4f1e8', '#3d6fd8']; for (let s = 0; s < 4; s++) { L.base.r(x + 1, y - 8 + s * 7, 14, 1, '#9aa0aa'); for (let i = 0; i < 4; i++) L.base.r(x + 2 + i * 3, y - 12 + s * 7, 2, 4, pal[(s * 2 + i) % 6]); } L.base.r(x + 8, y - 13, 1, 26, '#9aa0aa'); L.glow.r(x + 1, y - 13, 14, 26, '#cfe8fa'); } };
  F.grill = { w: 1, h: 1, draw(L, x, y, env, o) { F.counter.draw(L, x, y, env, { col: '#9aa0aa', top: '#55555f' }); L.base.r(x + 2, y - 1, 12, 3, '#2a2238'); L.base.r(x + 4, y - 1, 3, 2, '#f0c43c'); L.base.r(x + 9, y, 3, 1, '#d8a06a'); } };
  F.oven = { w: 2, h: 1, draw(L, x, y) { L.base.r(x, y - 14, 32, 29, '#8a8a92'); L.base.r(x, y - 14, 32, 2, '#b0b0b8'); L.base.r(x + 6, y - 4, 20, 10, '#2a2238'); L.base.r(x + 8, y - 2, 16, 7, '#ee8a2e'); L.base.r(x + 10, y, 12, 4, '#f0c43c'); L.glow.r(x + 8, y - 2, 16, 7, '#ffb060'); L.base.ctext(x + 16, y - 11, 'PIZZA', '#d8473d'); } };
  F.dino = { w: 4, h: 2, draw(L, x, y) { const b = '#e8e2d0', d = '#b8b09a'; L.base.r(x + 2, y + 26, 60, 5, '#5a3d28'); L.base.r(x + 2, y + 26, 60, 1, '#8a6446'); for (let i = 0; i < 9; i++) { L.base.r(x + 14 + i * 3, y + 4, 2, 2, b); L.base.r(x + 15 + i * 3, y + 6, 1, 8 - Math.abs(i - 4), d); } L.base.r(x + 14, y + 3, 28, 2, b); for (let i = 0; i < 8; i++) L.base.px(x + 6 + i, y + 3 - Math.max(0, 5 - i), b), L.base.px(x + 6 + i, y + 4 - Math.max(0, 5 - i), b); L.base.r(x + 1, y - 6, 8, 5, b); L.base.r(x + 1, y - 2, 6, 1, d); L.base.px(x + 3, y - 5, '#2a2238'); L.base.px(x + 2, y - 1, b); L.base.px(x + 4, y - 1, b); for (let i = 0; i < 16; i++) L.base.px(x + 42 + i, y + 4 + (i >> 1), b), L.base.px(x + 42 + i, y + 5 + (i >> 1), d); L.base.r(x + 18, y + 12, 2, 14, b); L.base.r(x + 34, y + 12, 2, 14, b); L.base.r(x + 16, y + 24, 5, 2, b); L.base.r(x + 32, y + 24, 5, 2, b); L.base.r(x + 12, y + 8, 2, 6, d); } };
  F.whale = { w: 5, h: 2, nosolid: true, draw(L, x, y) { const b = '#4a7fb8'; L.over.ell(x + 36, y + 10, 30, 8, b); L.over.ell(x + 34, y + 13, 24, 4, '#c8d8e8'); for (let i = 0; i < 12; i++) L.over.r(x + 64 + i, y + 8 - (i >> 2), 1, 5 - (i >> 2), b); L.over.r(x + 74, y + 2, 5, 3, b); L.over.r(x + 74, y + 9, 5, 3, b); L.over.px(x + 14, y + 8, '#1b1726'); L.over.ell(x + 30, y + 16, 5, 2, sh(b, -0.2)); for (let i = 0; i < 4; i++) L.over.r(x + 20 + i * 12, y - 6, 1, 9, '#77777f'); } };
  F.temple = { w: 3, h: 2, draw(L, x, y) { const s = '#d8c08a'; L.base.r(x + 2, y + 24, 44, 7, sh(s, -0.2)); L.base.r(x + 6, y - 8, 36, 32, s); L.base.r(x + 6, y - 8, 36, 3, sh(s, 0.3)); L.base.r(x + 19, y + 6, 10, 18, '#3a2f28'); for (let i = 0; i < 3; i++) { L.base.r(x + 9 + i * 12, y - 3, 6, 6, sh(s, -0.15)); L.base.px(x + 11 + i * 12, y - 1, '#3d6fd8'); L.base.px(x + 12 + i * 12, y, '#d8473d'); } L.base.r(x + 6, y + 23, 36, 1, sh(s, -0.35)); } };
  F.armor = { w: 1, h: 1, draw(L, x, y) { L.base.r(x + 4, y + 12, 8, 3, '#5a3d28'); L.base.r(x + 5, y - 2, 6, 9, '#b8bcc8'); L.base.r(x + 6, y - 8, 4, 6, '#c9ccd4'); L.base.r(x + 6, y - 6, 4, 1, '#2a2238'); L.base.r(x + 5, y + 7, 2, 5, '#9aa0aa'); L.base.r(x + 9, y + 7, 2, 5, '#9aa0aa'); L.base.r(x + 3, y - 1, 2, 7, '#9aa0aa'); L.base.r(x + 11, y - 1, 2, 7, '#9aa0aa'); L.base.r(x + 13, y - 10, 1, 20, '#77777f'); L.base.px(x + 8, y - 9, '#d8473d'); } };
  F.sculpture = { w: 1, h: 1, draw(L, x, y, env, o) { F.pedestal.draw(L, x, y); const c = (o && o.col) || '#d8473d'; L.over.ell(x + 8, y - 4, 4, 5, c); L.over.ell(x + 8, y - 4, 2, 3, '#e4e0d4'); L.base.r(x + 6, y + 1, 4, 3, c); } };

  // tiny famous-ish paintings (original pixel riffs)
  Art.painting = function (p, x, y, kind, w, h) {
    p.r(x - 1, y - 1, w + 2, h + 2, '#c8a84a'); p.r(x - 1, y + h, w + 2, 1, '#8a702a');
    const r = G.rng(G.strHash(kind) + w);
    switch (kind) {
      case 'starry': p.r(x, y, w, h, '#1f3a8a'); for (let i = 0; i < 6; i++) { const sx = x + 1 + ((r() * (w - 3)) | 0), sy = y + 1 + ((r() * (h - 6)) | 0); p.r(sx, sy, 2, 2, '#f0d84a'); p.px(sx + 2, sy, '#6f9fe0'); p.px(sx - 1, sy + 1, '#6f9fe0'); } p.r(x, y + h - 3, w, 3, '#1b2a4a'); p.r(x + 2, y + h - 8, 2, 8, '#141a2a'); p.px(x + w - 4, y + h - 4, '#f0d84a'); break;
      case 'soup': p.r(x, y, w, h, '#f4f1e8'); for (let i = 0; i < 3; i++) { const cx = x + 1 + i * ((w - 2) / 3); p.r(cx, y + 2, 3, h - 4, '#f4f1e8'); p.r(cx, y + 2, 3, (h - 4) >> 1, '#d8473d'); p.r(cx, y + 2, 3, 1, '#9aa0aa'); } break;
      case 'lilies': p.r(x, y, w, h, '#5a8fb0'); for (let i = 0; i < 14; i++) p.r(x + ((r() * (w - 2)) | 0), y + ((r() * (h - 1)) | 0), 2, 1, G.pick(['#7fc08a', '#a8d0e8', '#f6b7d2', '#4a7f6a', '#c8a8e0'], r())); break;
      case 'clocks': p.r(x, y, w, h, '#d8a85a'); p.r(x, y, w, h >> 1, '#6fa8d8'); p.ell(x + 4, y + h - 4, 3, 2, '#f4f1e8'); p.r(x + w - 6, y + (h >> 1) - 1, 5, 2, '#8a5a36'); p.ell(x + w - 4, y + (h >> 1) + 2, 2, 2, '#e8c040'); break;
      case 'grid': p.r(x, y, w, h, '#f4f1e8'); p.r(x + (w >> 1) - 1, y, 1, h, '#1b1726'); p.r(x, y + (h >> 1), w, 1, '#1b1726'); p.r(x, y, (w >> 1) - 1, h >> 1, '#d8473d'); p.r(x + (w >> 1) + 2, y + (h >> 1) + 1, w, h, '#3d6fd8'); p.r(x, y + h - 3, 3, 3, '#f0c43c'); break;
      case 'drip': p.r(x, y, w, h, '#e8e2d0'); for (let i = 0; i < 40; i++) p.px(x + ((r() * w) | 0), y + ((r() * h) | 0), G.pick(['#1b1726', '#f0c43c', '#f4f1e8', '#3d6fd8', '#8a5a36'], r())); break;
      case 'portrait': p.r(x, y, w, h, '#3a2f28'); p.ell(x + (w >> 1), y + (h >> 1) - 1, 2, 3, '#e8b890'); p.r(x + (w >> 1) - 3, y + h - 3, 7, 3, '#1b1726'); p.r(x + (w >> 1) - 3, y + 1, 7, 2, '#5a3d28'); break;
      case 'washington': p.r(x, y, w, h, '#8fa8c0'); p.r(x, y + h - 4, w, 4, '#c8d8e8'); p.r(x + 4, y + h - 5, w - 8, 2, '#5a3d28'); p.r(x + (w >> 1), y + 2, 1, h - 6, '#1b1726'); p.r(x + (w >> 1) + 1, y + 2, 4, 3, '#d8473d'); p.px(x + (w >> 1) - 1, y + h - 7, '#3d4a8a'); p.px(x + (w >> 1) - 3, y + h - 6, '#3d4a8a'); break;
      case 'dance': p.r(x, y, w, h, '#3d6fd8'); p.r(x, y + h - 4, w, 4, '#3fa652'); for (let i = 0; i < 4; i++) p.r(x + 2 + i * ((w - 4) / 4), y + 3 + (i % 2) * 2, 2, 5, '#e8785a'); break;
      case 'map': p.r(x, y, w, h, '#f4f1e8'); p.r(x + 2, y, 1, h, '#d8473d'); p.r(x + 6, y, 1, h, '#3d6fd8'); p.r(x, y + 4, w, 1, '#f0c43c'); p.r(x + 9, y + 2, 1, h - 2, '#ee8a2e'); p.r(x, y + 8, w - 3, 1, '#9aa0aa'); break;
      case 'poster': p.r(x, y, w, h, '#f4f1e8'); p.r(x + 1, y + 1, w - 2, 3, '#d8473d'); p.r(x + 1, y + 5, w - 4, 1, '#2a2238'); p.r(x + 1, y + 7, w - 6, 1, '#2a2238'); p.r(x + 1, y + 9, w - 3, 1, '#2a2238'); break;
      default: p.r(x, y, w, h, G.pick(['#2fa7a0', '#ee8a2e', '#8e5bc4'], r())); p.ell(x + (w >> 1), y + (h >> 1), 3, 2, '#f0c43c'); p.r(x + 1, y + h - 3, w - 2, 2, '#d8473d');
    }
  };

  // crops for the community garden: stage 0..3 (3 = harvestable)
  Art.crop = function (p, x, y, kind, stage, dead) {
    const g = dead ? '#8a7a4a' : '#3f9a45', g2 = dead ? '#a8985a' : '#58b85a';
    if (stage === 0) { p.px(x + 7, y + 9, g2); p.px(x + 8, y + 8, g2); p.px(x + 4, y + 11, g2); p.px(x + 11, y + 10, g2); return; }
    const h = stage * 3 + 1;
    p.r(x + 7, y + 12 - h, 2, h, g);
    p.ell(x + 5, y + 12 - (h >> 1), 2, 1, g2); p.ell(x + 11, y + 11 - (h >> 1), 2, 1, g2);
    if (stage >= 2) { p.ell(x + 8, y + 12 - h, 3, 2, g2); p.r(x + 3, y + 9, 2, 1, g); p.r(x + 11, y + 8, 2, 1, g); }
    if (stage >= 3 && !dead) {
      if (kind === 'tomato') { p.ell(x + 5, y + 8, 1, 1, '#d8473d'); p.ell(x + 11, y + 6, 1, 1, '#d8473d'); p.ell(x + 8, y + 10, 1, 1, '#e86050'); }
      else if (kind === 'basil') { p.ell(x + 8, y + 3, 4, 2, '#6cd068'); p.ell(x + 5, y + 6, 2, 1, '#6cd068'); }
      else if (kind === 'sunflower') { p.ell(x + 8, y + 1, 3, 3, '#f0c43c'); p.ell(x + 8, y + 1, 1, 1, '#6b4a34'); }
      else if (kind === 'pumpkin') { p.ell(x + 8, y + 11, 4, 3, '#ee8a2e'); p.r(x + 8, y + 8, 1, 2, '#3f9a45'); p.r(x + 6, y + 9, 1, 5, '#c86a1e'); p.r(x + 10, y + 9, 1, 5, '#c86a1e'); }
      else if (kind === 'tulip') { p.r(x + 7, y + 1, 3, 3, '#ee7fb0'); p.px(x + 7, y, '#ee7fb0'); p.px(x + 9, y, '#ee7fb0'); p.r(x + 3, y + 5, 2, 2, '#f0c43c'); p.r(x + 12, y + 4, 2, 2, '#d8473d'); }
      else if (kind === 'kale') { p.ell(x + 8, y + 5, 5, 3, '#2c7538'); p.ell(x + 8, y + 4, 3, 2, '#4a9a58'); }
    }
  };
})();
