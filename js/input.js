// Input: keyboard + touch (floating joystick, A/B buttons).
(function () {
  'use strict';
  const I = (G.I = { dx: 0, dy: 0, held: {}, _pressed: {}, touch: false });
  const keys = {};
  const KEYMAP = {
    ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down',
    z: 'a', ' ': 'a', Enter: 'a', e: 'a', x: 'b', Escape: 'b', Shift: 'b', m: 'menu', p: 'menu', Tab: 'menu',
  };
  I.press = function (k) { if (!I.held[k]) I._pressed[k] = true; I.held[k] = true; if (I.onPress) I.onPress(k); };
  I.release = function (k) { I.held[k] = false; };
  I.pressed = function (k) { if (I._pressed[k]) { I._pressed[k] = false; return true; } return false; };
  I.flush = function () { I._pressed = {}; };

  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    const k = KEYMAP[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (!k) return;
    e.preventDefault();
    if (e.repeat) return;
    keys[k] = true;
    if (k === 'a' || k === 'b' || k === 'menu') I.press(k); else if (I.onPress) I.onPress(k);
  });
  window.addEventListener('keyup', (e) => {
    const k = KEYMAP[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (!k) return;
    keys[k] = false;
    if (k === 'a' || k === 'b' || k === 'menu') I.release(k);
  });
  window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; I.held = {}; stick.active = false; });

  // ----- touch joystick -----
  const stick = { active: false, id: null, ox: 0, oy: 0, x: 0, y: 0 };
  I.stick = stick;
  let stickEl, knobEl;
  I.initTouch = function (zone, sEl, kEl) {
    stickEl = sEl; knobEl = kEl;
    const blocked = () => !!(G.game && G.UI && (G.game.busy || G.UI.modal || G.game.halt));
    const start = (id, x, y) => {
      if (stick.active) return;
      stick.active = true; stick.id = id; stick.ox = x; stick.oy = y; stick.x = 0; stick.y = 0;
      stick.sx = x; stick.sy = y; stick.t0 = performance.now(); stick.moved = false; stick.blocked = blocked();
    };
    const move = (id, x, y) => {
      if (!stick.active || stick.id !== id || stick.blocked) return;
      if (!stick.moved) {
        if (Math.hypot(x - stick.sx, y - stick.sy) < 9) return;
        stick.moved = true; stickEl.style.display = 'block'; stickEl.style.left = stick.ox + 'px'; stickEl.style.top = stick.oy + 'px';
      }
      let dx = x - stick.ox, dy = y - stick.oy;
      const d = Math.hypot(dx, dy), max = 44;
      if (d > max) { // drag the base along
        stick.ox += (dx / d) * (d - max); stick.oy += (dy / d) * (d - max);
        dx = (dx / d) * max; dy = (dy / d) * max;
        stickEl.style.left = stick.ox + 'px'; stickEl.style.top = stick.oy + 'px';
      }
      stick.x = dx / max; stick.y = dy / max;
      knobEl.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    };
    const end = (id, x, y) => {
      if (stick.id !== id) return;
      const tap = !stick.moved && performance.now() - stick.t0 < 450, wasBlocked = stick.blocked;
      stick.active = false; stick.id = null; stick.x = 0; stick.y = 0; stickEl.style.display = 'none';
      if (!tap) return;
      if (wasBlocked || blocked()) { if (I.onModalTap) I.onModalTap(); }
      else I.tap = { x: x === undefined ? stick.sx : x, y: y === undefined ? stick.sy : y };
    };
    // a script or dialog took over: drop the stick so it doesn't hang on screen
    I.cancelStick = function () { if (stick.active && !stick.blocked) { stick.blocked = true; stick.x = 0; stick.y = 0; stick.moved = true; stickEl.style.display = 'none'; } I.tap = null; };
    zone.addEventListener('touchstart', (e) => {
      I.touch = true; document.body.classList.add('touch');
      for (const t of e.changedTouches) start(t.identifier, t.clientX, t.clientY);
      e.preventDefault();
    }, { passive: false });
    zone.addEventListener('touchmove', (e) => { for (const t of e.changedTouches) move(t.identifier, t.clientX, t.clientY); e.preventDefault(); }, { passive: false });
    const te = (e) => { for (const t of e.changedTouches) end(t.identifier, t.clientX, t.clientY); };
    zone.addEventListener('touchend', te); zone.addEventListener('touchcancel', te);
    // mouse fallback (desktop testing)
    let md = false;
    zone.addEventListener('mousedown', (e) => { md = true; start('m', e.clientX, e.clientY); });
    window.addEventListener('mousemove', (e) => { if (md) move('m', e.clientX, e.clientY); });
    window.addEventListener('mouseup', (e) => { if (md) { md = false; end('m', e.clientX, e.clientY); } });
  };
  I.bindButton = function (el, k) {
    const down = (e) => { e.preventDefault(); e.stopPropagation(); I.touch = I.touch || e.type === 'touchstart'; el.classList.add('down'); I.press(k); };
    const up = (e) => { e.preventDefault(); el.classList.remove('down'); I.release(k); };
    el.addEventListener('touchstart', down, { passive: false }); el.addEventListener('touchend', up); el.addEventListener('touchcancel', up);
    el.addEventListener('mousedown', down); el.addEventListener('mouseup', up); el.addEventListener('mouseleave', up);
  };

  I.poll = function () {
    let dx = 0, dy = 0;
    if (keys.left) dx -= 1; if (keys.right) dx += 1; if (keys.up) dy -= 1; if (keys.down) dy += 1;
    if (stick.active && stick.moved && !stick.blocked) {
      const m = Math.hypot(stick.x, stick.y);
      if (m > 0.22) { dx = stick.x / m; dy = stick.y / m; const sp = Math.min(1, (m - 0.22) / 0.5 + 0.45); dx *= sp; dy *= sp; }
    } else if (dx && dy) { dx *= 0.7071; dy *= 0.7071; }
    I.dx = dx; I.dy = dy;
  };
})();
