// Boot: title screen, character creation, start.
(function () {
  'use strict';
  const R = G.R, I = G.I, UI = G.UI, Art = G.Art, $ = UI.$;

  function paintTitle() {
    const cv = $('title-art'), c = cv.getContext('2d'), w = cv.width, h = cv.height;
    const bands = ['#1a1840', '#2a2158', '#4a2a68', '#7a3a6a', '#b8505a', '#e8805a', '#f8b060', '#fbd88a'];
    bands.forEach((col, i) => { c.fillStyle = col; c.fillRect(0, (i * h * 0.62) / bands.length, w, (h * 0.62) / bands.length + 1); });
    c.fillStyle = '#fff6c8'; c.beginPath(); c.arc(w * 0.5, h * 0.62, 18, 0, 6.3); c.fill();
    for (let i = 0; i < 30; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.3 + G.hash(i, 1, 1) * 0.6) + ')'; c.fillRect((G.hash(i, 2, 3) * w) | 0, (G.hash(i, 5, 7) * h * 0.25) | 0, 1, 1); }
    // far skyline
    const sky = (seed, base, col, lit, minH, maxH, step) => {
      let x = 0, i = 0;
      while (x < w) {
        const bw = step + ((G.hash(i, seed, 1) * step) | 0), bh = minH + ((G.hash(i, seed, 2) * (maxH - minH)) | 0);
        c.fillStyle = col; c.fillRect(x, base - bh, bw, bh + 4);
        if (G.hash(i, seed, 3) > 0.7) { c.fillRect(x + (bw >> 1) - 1, base - bh - 8, 2, 8); }
        if (G.hash(i, seed, 4) > 0.75) { c.fillRect(x + 2, base - bh - 4, 5, 4); c.fillRect(x + 4, base - bh - 6, 1, 2); }
        if (lit) for (let yy = base - bh + 3; yy < base - 2; yy += 4) for (let xx = x + 2; xx < x + bw - 2; xx += 3) if (G.hash(xx, yy, seed) > 0.55) { c.fillStyle = lit; c.fillRect(xx, yy, 1, 2); }
        x += bw + 1; i++;
      }
    };
    sky(11, h * 0.64, '#3a2a58', null, 20, 70, 8);
    // a tall spire dead center-left
    c.fillStyle = '#3a2a58'; c.fillRect(38, h * 0.64 - 96, 14, 96); c.fillRect(41, h * 0.64 - 108, 8, 12); c.fillRect(44, h * 0.64 - 124, 2, 16);
    sky(23, h * 0.7, '#221a3a', '#ffd97a', 14, 46, 10);
    // elevated track + train
    c.fillStyle = '#14101f'; c.fillRect(0, h * 0.7, w, h * 0.3);
    c.fillStyle = '#2a2238'; c.fillRect(0, h * 0.74, w, 3); for (let x = 6; x < w; x += 22) c.fillRect(x, h * 0.74, 3, 30);
    c.fillStyle = '#b8bcc8'; c.fillRect(20, h * 0.74 - 13, 112, 13); c.fillStyle = '#6c707c'; c.fillRect(20, h * 0.74 - 15, 112, 3);
    for (let x = 24; x < 128; x += 9) { c.fillStyle = '#ffe9a8'; c.fillRect(x, h * 0.74 - 10, 6, 5); }
    c.fillStyle = '#f0c43c'; c.beginPath(); c.arc(126, h * 0.74 - 7, 3, 0, 6.3); c.fill();
    // street
    c.fillStyle = '#1b1726'; c.fillRect(0, h * 0.9, w, h * 0.1);
    for (let x = 0; x < w; x += 14) { c.fillStyle = '#f0c43c'; c.fillRect(x, h * 0.95, 7, 1); }
    // the newcomer with two bags
    const sp = Art.charSheet({ skin: '#e8b890', hair: '#5a3d28', hairStyle: 'short', top: '#d8473d', bottom: '#3a4a68', bag: '#3fa652' }, 'spring');
    c.imageSmoothingEnabled = false; c.drawImage(sp, 0, 72, 16, 24, 72, h * 0.9 - 22, 16, 24);
  }

  function showTitle() {
    const t = $('title'), btns = $('title-btns');
    paintTitle();
    t.classList.remove('hidden'); btns.innerHTML = '';
    const save = G.loadSave();
    if (save) btns.appendChild(UI.btn('Continue — ' + G.Time.dowName(save.day) + ', ' + G.Time.monthName(save.day) + ' ' + G.Time.dom(save.day), () => { G.Audio.unlock(); startGame(save, false); }, 'big'));
    btns.appendChild(UI.btn('New Game', () => { G.Audio.unlock(); G.Audio.music('title'); if (save) { UI.choose(['Start over (erases your save)', 'Cancel'], { title: 'You have a game in progress.' }).then((c) => { if (c === 0) creator(); }); } else creator(); }, save ? 'big alt' : 'big'));
    const unlock = () => { G.Audio.unlock(); G.Audio.music('title'); t.removeEventListener('touchstart', unlock); t.removeEventListener('mousedown', unlock); };
    t.addEventListener('touchstart', unlock, { passive: true }); t.addEventListener('mousedown', unlock);
  }

  function creator() {
    const look = { skin: Art.SKIN[1], hair: Art.HAIR[1], hairStyle: 'long', top: '#d8473d', bottom: '#3a4a68', shoes: '#f4f1e8', bag: '#3fa652', summerShorts: true, coat: '#2a2238' };
    let gender = 'f', name = '';
    const styles = ['short', 'long', 'bob', 'bun', 'pony', 'curly', 'afro', 'buzz', 'spiky', 'bald'];
    const tops = ['#d8473d', '#3d6fd8', '#3fa652', '#f0c43c', '#8e5bc4', '#2a2238', '#f4f1e8', '#2fa7a0', '#ee7fb0'];
    const pn = UI.panel('WHO\'S ARRIVING?', { noClose: true, tabs: [{ label: 'x', render() {} }] });
    $('panel-tabs').innerHTML = '';
    const b = pn.body, el = UI.el;
    const prev = el('div', 'cc-prev'); const cv = el('canvas'); cv.width = 32; cv.height = 48; prev.appendChild(cv); b.appendChild(prev);
    const draw = () => { const sh = Art.charSheet(look, 'spring'), c = cv.getContext('2d'); c.imageSmoothingEnabled = false; c.clearRect(0, 0, 32, 48); c.drawImage(sh, 0, 0, 16, 24, 0, 0, 32, 48); };
    const inp = el('input', 'name'); inp.maxLength = 12; inp.placeholder = 'Your name'; inp.autocomplete = 'off';
    ['touchstart', 'mousedown', 'click', 'touchend'].forEach((ev) => inp.addEventListener(ev, (e) => e.stopPropagation()));
    b.appendChild(inp);
    const sect = (label) => { b.appendChild(el('div', 'sec center', label)); const o = el('div', 'cc-opts'); b.appendChild(o); return o; };
    const g = sect('I\'M...');
    const gb = { f: UI.btn('A woman', () => setG('f'), ''), m: UI.btn('A guy', () => setG('m'), 'alt'), n: UI.btn('Non-binary', () => setG('n'), 'alt') };
    g.appendChild(gb.f); g.appendChild(gb.m); g.appendChild(gb.n);
    function setG(x) { gender = x; Object.keys(gb).forEach((k) => { gb[k].className = 'pbtn ' + (x === k ? '' : 'alt'); }); look.hairStyle = { m: 'short', f: 'long', n: 'bob' }[x]; delete look.skirt; draw(); }
    const sw = (parent, list, key) => { list.forEach((col) => { const s = el('div', 'sw' + (look[key] === col ? ' on' : '')); s.style.background = col; UI.tap(s, () => { look[key] = col; Array.from(parent.children).forEach((c) => c.classList.remove('on')); s.classList.add('on'); draw(); }); parent.appendChild(s); }); };
    sw(sect('SKIN'), Art.SKIN, 'skin');
    sw(sect('HAIR'), Art.HAIR, 'hair');
    const hs = sect('HAIRSTYLE'); hs.appendChild(UI.btn('◀', () => { look.hairStyle = styles[(styles.indexOf(look.hairStyle) + styles.length - 1) % styles.length]; draw(); }, 'alt')); hs.appendChild(UI.btn('▶', () => { look.hairStyle = styles[(styles.indexOf(look.hairStyle) + 1) % styles.length]; draw(); }, 'alt'));
    sw(sect('SHIRT'), tops, 'top');
    b.appendChild(UI.btn('Step off the train →', () => {
      name = (inp.value || '').trim().replace(/[<>&{}]/g, '') || ({ m: 'Sam', f: 'Alex', n: 'Jo' })[gender];
      inp.blur(); UI.closePanel();
      G.clearSave();
      startGame(G.newState({ name, gender, look }), true);
    }, 'big'));
    draw();
  }

  async function startGame(state, fresh) {
    G.S = state;
    const S = G.S;
    await UI.fade(true, 400);
    $('title').classList.add('hidden');
    UI.showHud(true);
    if (fresh) { S.weather = G.Weather.roll(0); S.forecast = G.Weather.roll(1); }
    if (!S.forecast || !S.forecast.type) S.forecast = G.Weather.roll(S.day + 1);
    // stations were rebuilt (mezzanine + platforms): an older save inside one restarts at its street stairs
    const oldSt = (S.map || '').indexOf('station:') === 0 && S.subv !== 2; S.subv = 2;
    G.loadMap(S.map || 'penn', oldSt ? 'stairs' : S.spot || (S.x ? { x: S.x, y: S.y } : 'arrive'), { dir: S.dir });
    G.refreshQuest();
    G.game.halt = false;
    await UI.fade(false, 600);
    if (fresh) G.run(() => G.Events.intro());
  }

  window.addEventListener('load', () => {
    R.init($('gl'), $('fx'));
    I.initTouch($('touchzone'), $('stick'), $('knob'));
    I.bindButton($('btnA'), 'a'); I.bindButton($('btnB'), 'b'); I.bindButton($('btnMenu'), 'menu');
    document.addEventListener('gesturestart', (e) => e.preventDefault());
    document.addEventListener('contextmenu', (e) => e.preventDefault());
    let lastTouch = 0; document.addEventListener('touchend', (e) => { const n = Date.now(); if (n - lastTouch < 320 && e.target.tagName !== 'INPUT') e.preventDefault(); lastTouch = n; }, { passive: false });
    window.addEventListener('pagehide', () => G.save());
    document.addEventListener('visibilitychange', () => { if (document.hidden) G.save(); });
    setInterval(() => { if (G.S && !G.game.busy && !UI.modal) G.save(); }, 30000);
    G.game.halt = true;
    G.start();
    showTitle();
  });
  // modal keyboard support for title choices handled by UI.key via I.onPress
})();
