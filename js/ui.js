// DOM UI: HUD, dialog, choices, toasts, panel.
(function () {
  'use strict';
  const UI = (G.UI = {});
  const $ = (id) => document.getElementById(id);
  UI.$ = $;
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
  UI.el = el;
  UI.esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  UI.modal = 0; // count of open blocking UIs

  // generic tap (fires once for touch or mouse)
  UI.tap = function (node, fn) {
    let touched = false;
    node.addEventListener('touchend', (e) => { touched = true; e.preventDefault(); e.stopPropagation(); fn(e); setTimeout(() => (touched = false), 400); }, { passive: false });
    node.addEventListener('click', (e) => { if (touched) return; e.stopPropagation(); fn(e); });
    node.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });
    node.addEventListener('mousedown', (e) => e.stopPropagation());
  };
  // scrollable containers must not be eaten by the global touch handler
  ['choices', 'panel'].forEach((id) => { const n = $(id); ['touchstart', 'touchmove', 'mousedown'].forEach((ev) => n.addEventListener(ev, (e) => e.stopPropagation(), { passive: true })); });

  // ---------- HUD ----------
  const WX = { clear: '☀', cloudy: '☁', rain: '☂', storm: '⚡', heat: '♨', snow: '❄', blizzard: '❄', fog: '≋', night: '☾' };
  let lastHud = '';
  UI.hud = function (S) {
    const T = G.Time;
    const key = [S.day, Math.floor(S.t / 5), Math.round(S.money), Math.round(S.energy), S.weather && S.weather.type, G.game.map && G.game.map.name].join('|');
    if (key === lastHud) return; lastHud = key;
    $('hud-day').textContent = T.dowName(S.day).toUpperCase();
    $('hud-mon').textContent = T.monthName(S.day).toUpperCase() + ' ' + T.dom(S.day);
    $('hud-clock').textContent = T.clock(S.t);
    const wx = G.Weather ? G.Weather.current() : 'clear';
    $('hud-wx').textContent = (wx === 'clear' || wx === 'cloudy') && T.isNight(S) ? WX.night : WX[wx] || '';
    $('hud-money').textContent = G.fmtMoney(S.money);
    const e = $('hud-energy'); e.style.width = G.clamp(S.energy, 0, 100) + '%';
    e.style.background = S.energy < 20 ? 'var(--red)' : S.energy < 45 ? 'var(--gold)' : 'var(--green)';
    $('hud-loc').textContent = G.game.map ? G.game.map.name : '';
  };
  UI.showHud = function (on) { ['hud', 'btnA', 'btnB', 'btnMenu'].forEach((id) => $(id).classList.toggle('hidden', !on)); };
  UI.quest = function (text) { const q = $('quest'); if (!text) q.classList.add('hidden'); else { q.classList.remove('hidden'); q.innerHTML = '<b>→</b> ' + text; } };
  UI.hint = function (text) { const h = $('hint'); if (!text || UI.modal) { h.style.display = 'none'; $('btnA-l').textContent = 'A'; return; } $('btnA-l').textContent = text.length <= 6 ? text.toUpperCase() : 'A'; $('btnA-l').style.fontSize = text.length <= 3 ? '22px' : '14px'; h.style.display = text.length > 6 ? 'block' : 'none'; h.textContent = text; };

  UI.banner = function (title, sub) {
    const b = $('banner'); b.classList.add('hidden'); void b.offsetWidth;
    $('banner-t').textContent = title; $('banner-s').textContent = sub || '';
    b.classList.remove('hidden');
  };
  UI.toast = function (text, icon, cls) {
    const t = el('div', 'toast ' + (cls || ''));
    if (icon) { const im = el('img'); im.src = G.Art.iconURL(icon); t.appendChild(im); }
    t.appendChild(el('div', '', text));
    $('toasts').appendChild(t);
    while ($('toasts').children.length > 3) $('toasts').firstChild.remove();
    setTimeout(() => t.remove(), 4000);
  };
  UI.fade = function (on, ms) {
    const f = $('fade'); f.style.transitionDuration = (ms === undefined ? 350 : ms) + 'ms';
    f.classList.toggle('on', on);
    return G.wait(ms === undefined ? 380 : ms + 30);
  };

  // ---------- dialog ----------
  let dlg = null;
  UI.say = function (name, text, portrait, stay) {
    return new Promise((resolve) => {
      UI.modal++;
      const box = $('dialog'), tx = $('dlg-text'), pc = $('dlg-portrait');
      box.classList.remove('hidden');
      $('dlg-name').textContent = name || '';
      if (portrait) { pc.classList.remove('none'); const c = pc.getContext('2d'); c.imageSmoothingEnabled = false; c.clearRect(0, 0, 48, 48); c.drawImage(portrait, 0, 0); } else pc.classList.add('none');
      const html = UI.esc(text).replace(/\*(.+?)\*/g, '<i>$1</i>');
      let i = 0, done = false; const plain = text.replace(/\*/g, '');
      tx.textContent = ''; $('dlg-more').style.visibility = 'hidden';
      const speed = 16;
      let acc = 0, last = performance.now(), blip = 0;
      const step = (now) => {
        if (!dlg || dlg.resolve !== resolve) return;
        acc += now - last; last = now;
        let adv = false;
        while (acc > speed && i < plain.length) { acc -= speed; i++; adv = true; }
        if (adv) { tx.textContent = plain.slice(0, i); if (++blip % 3 === 0 && G.Audio) G.Audio.sfx('blip'); }
        if (i >= plain.length) { finish(); return; }
        requestAnimationFrame(step);
      };
      const finish = () => { done = true; tx.innerHTML = html; $('dlg-more').style.visibility = stay ? 'hidden' : 'visible'; if (stay) { dlg = null; resolve(); } };
      dlg = { resolve, advance() { if (!done) { i = plain.length; finish(); } else { dlg = null; UI.modal--; box.classList.add('hidden'); if (G.Audio) G.Audio.sfx('select'); resolve(); } } };
      requestAnimationFrame(step);
    });
  };
  UI.dialogHide = function () { if (!$('dialog').classList.contains('hidden')) { $('dialog').classList.add('hidden'); UI.modal--; } };
  UI.dialogAdvance = function () { if (dlg) { dlg.advance(); return true; } return false; };
  UI.tap($('dialog'), () => UI.dialogAdvance());

  // ---------- choices ----------
  let ch = null;
  UI.choose = function (options, opt) {
    opt = opt || {};
    return new Promise((resolve) => {
      UI.modal++;
      const box = $('choices'); box.innerHTML = ''; box.classList.remove('hidden');
      box.classList.toggle('solo', $('dialog').classList.contains('hidden'));
      if (opt.title) box.appendChild(el('div', 'ctitle', opt.title));
      const items = [];
      let sel = 0;
      const close = (v) => { if (!ch) return; ch = null; UI.modal--; box.classList.add('hidden'); if (G.Audio) G.Audio.sfx('select'); G.I.flush(); resolve(v); };
      options.forEach((o, idx) => {
        if (typeof o === 'string') o = { label: o };
        const b = el('div', 'choice' + (o.disabled ? ' dis' : ''));
        if (o.icon) { const im = el('img', 'ico'); im.src = G.Art.iconURL(o.icon); b.appendChild(im); }
        b.appendChild(el('div', '', UI.esc(o.label) + (o.sub ? '<small>' + UI.esc(o.sub) + '</small>' : '')));
        if (o.right) b.appendChild(el('div', 'r', UI.esc(o.right)));
        UI.tap(b, () => { if (o.disabled) { if (G.Audio) G.Audio.sfx('nope'); return; } close(idx); });
        box.appendChild(b); items.push({ b, o });
      });
      const hi = () => items.forEach((it, i) => it.b.classList.toggle('sel', i === sel && !G.I.touch));
      hi();
      ch = {
        move(d) { sel = (sel + d + items.length) % items.length; hi(); items[sel].b.scrollIntoView({ block: 'nearest' }); if (G.Audio) G.Audio.sfx('blip'); },
        pick() { if (items[sel].o.disabled) { if (G.Audio) G.Audio.sfx('nope'); return; } close(sel); },
        cancel() { if (opt.cancel !== undefined) close(opt.cancel); },
      };
    });
  };
  UI.choiceKey = function (k) { if (!ch) return false; if (k === 'up') ch.move(-1); else if (k === 'down') ch.move(1); else if (k === 'a') ch.pick(); else if (k === 'b') ch.cancel(); return true; };

  // ---------- panel ----------
  let panel = null;
  UI.panel = function (title, opt) {
    opt = opt || {};
    if (panel) UI.closePanel();
    UI.modal++;
    $('panel').classList.remove('hidden');
    $('panel-title').textContent = title;
    const tabs = $('panel-tabs'), body = $('panel-body');
    tabs.innerHTML = ''; body.innerHTML = ''; body.scrollTop = 0;
    $('panel-x').style.display = opt.noClose ? 'none' : 'flex';
    panel = { opt, body, resolve: null, closed: false };
    panel.promise = new Promise((res) => (panel.resolve = res));
    if (opt.tabs) {
      opt.tabs.forEach((t, i) => {
        const b = el('div', 'tab' + (i === (opt.tab || 0) ? ' on' : ''), t.label);
        UI.tap(b, () => { Array.from(tabs.children).forEach((c) => c.classList.remove('on')); b.classList.add('on'); body.innerHTML = ''; body.scrollTop = 0; t.render(body); if (G.Audio) G.Audio.sfx('blip'); });
        tabs.appendChild(b);
      });
      opt.tabs[opt.tab || 0].render(body);
    }
    return panel;
  };
  UI.closePanel = function (val) {
    if (!panel) return;
    const p = panel; panel = null; UI.modal--;
    $('panel').classList.add('hidden');
    G.I.flush();
    if (p.opt.onClose) p.opt.onClose();
    p.resolve(val);
  };
  UI.panelOpen = () => !!panel;
  UI.tap($('panel-x'), () => { if (panel && !panel.opt.noClose) UI.closePanel(); });
  UI.panelKey = function (k) { if (!panel) return false; if (k === 'b' && !panel.opt.noClose) UI.closePanel(); return true; };

  UI.hearts = function (n, max) {
    max = max || 10; n = Math.floor(n);
    return '<span class="hearts">' + '♥'.repeat(n) + '<i>' + '♥'.repeat(Math.max(0, max - n)) + '</i></span>';
  };
  UI.icon = (id) => '<img class="ico" src="' + G.Art.iconURL(id) + '">';
  UI.bullet = (l) => '<span class="bullet" style="background:' + G.Maps.LINES[l] + (l === 'Q' ? ';color:#1b1726' : '') + '">' + l + '</span>';
  UI.btn = function (label, fn, cls) { const b = el('button', 'pbtn ' + (cls || ''), label); UI.tap(b, fn); return b; };

  // key routing for modal UIs. returns true if consumed
  // tapping the game view while a line of dialogue is up advances it (never picks a choice)
  G.I.onModalTap = function () { if (dlg && !ch && !panel) UI.dialogAdvance(); };
  UI.key = function (k) {
    if (ch) return UI.choiceKey(k);
    if (dlg) { if (k === 'a' || k === 'b') UI.dialogAdvance(); return true; }
    if (panel) return UI.panelKey(k);
    return false;
  };
})();
