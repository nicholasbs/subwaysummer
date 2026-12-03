// SUBWAY SUMMER — a New York year. Shared namespace + helpers.
window.G = window.G || {};
(function () {
  'use strict';
  G.TS = 16; // tile size in px

  G.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  G.lerp = (a, b, t) => a + (b - a) * t;
  G.dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

  // deterministic RNG (mulberry32)
  G.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  // integer hash -> [0,1)
  G.hash = function (x, y, s) {
    let h = (x * 374761393 + y * 668265263 + (s || 0) * 2147483647) | 0;
    h = (h ^ (h >>> 13)) * 1274126177;
    h = h ^ (h >>> 16);
    return ((h >>> 0) % 100000) / 100000;
  };
  G.strHash = function (s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  };
  G.rand = Math.random;
  G.pick = (arr, r) => arr[Math.floor((r === undefined ? Math.random() : r) * arr.length) % arr.length];
  G.chance = (p) => Math.random() < p;
  G.irand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  G.shuffle = function (arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  G.wait = (ms) => new Promise((res) => setTimeout(res, ms));

  G.makeCanvas = function (w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  };

  // color helpers
  G.hex2rgb = function (hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  G.rgb2hex = function (r, g, b) {
    const c = (v) => G.clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
    return '#' + c(r) + c(g) + c(b);
  };
  const shadeCache = {};
  // shade('#rrggbb', f): f<0 darken toward deep blue-violet, f>0 lighten toward warm white
  G.shade = function (hex, f) {
    const k = hex + f;
    if (shadeCache[k]) return shadeCache[k];
    const [r, g, b] = G.hex2rgb(hex);
    let out;
    if (f < 0) { const t = -f; out = G.rgb2hex(G.lerp(r, 28, t), G.lerp(g, 22, t), G.lerp(b, 52, t)); }
    else out = G.rgb2hex(G.lerp(r, 255, f), G.lerp(g, 250, f), G.lerp(b, 232, f));
    return (shadeCache[k] = out);
  };
  G.mix = function (h1, h2, t) {
    const a = G.hex2rgb(h1), b = G.hex2rgb(h2);
    return G.rgb2hex(G.lerp(a[0], b[0], t), G.lerp(a[1], b[1], t), G.lerp(a[2], b[2], t));
  };

  G.fmtMoney = (n) => (Math.abs(n) < 100 && Math.abs(n % 1) > 0.001 ? '$' + n.toFixed(2) : '$' + Math.round(n).toLocaleString('en-US'));
  G.cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
})();
