// WebAudio chiptune: tiny pattern sequencer + sfx. Quiet by design.
(function () {
  'use strict';
  const A = (G.Audio = { muted: false, vol: 0.6 });
  let ac = null, master, musicBus, sfxBus, noiseBuf, ambNode = null, ambGain = null;
  try { A.muted = localStorage.getItem('transplant-mute') === '1'; } catch (e) { /* ignore */ }

  A.unlock = function () {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC();
    master = ac.createGain(); master.gain.value = A.muted ? 0 : A.vol;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4;
    master.connect(comp); comp.connect(ac.destination);
    musicBus = ac.createGain(); musicBus.gain.value = 0.2; musicBus.connect(master);
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200; musicBus.disconnect(); musicBus.connect(lp); lp.connect(master);
    sfxBus = ac.createGain(); sfxBus.gain.value = 0.3; sfxBus.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    ambGain = ac.createGain(); ambGain.gain.value = 0; ambGain.connect(master);
    if (want) { const w = want; cur = null; A.music(w); }
  };
  A.setMute = function (m) { A.muted = m; try { localStorage.setItem('transplant-mute', m ? '1' : '0'); } catch (e) { /* ignore */ } if (master) master.gain.setTargetAtTime(m ? 0 : A.vol, ac.currentTime, 0.05); };
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend(); else ac.resume(); });

  const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
  function tone(type, n, t, dur, vol, bus, slideTo, attack) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(hz(n), t);
    if (slideTo !== undefined && slideTo !== null) o.frequency.exponentialRampToValueAtTime(hz(slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + (attack || 0.006));
    g.gain.setValueAtTime(vol, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus || sfxBus); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(t, dur, vol, freq, q, bus, type) {
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = ac.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.value = freq || 3000; f.Q.value = q || 0.8;
    const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(bus || sfxBus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
    return f;
  }

  // ---------- sfx ----------
  const SFX = {
    blip(t) { tone('square', 84, t, 0.03, 0.12); },
    select(t) { tone('square', 76, t, 0.05, 0.2); tone('square', 83, t + 0.05, 0.07, 0.2); },
    nope(t) { tone('square', 50, t, 0.09, 0.25); tone('square', 46, t + 0.09, 0.14, 0.25); },
    coin(t) { tone('square', 83, t, 0.06, 0.25); tone('square', 88, t + 0.06, 0.2, 0.25); },
    pay(t) { tone('triangle', 72, t, 0.06, 0.4); tone('triangle', 67, t + 0.06, 0.12, 0.4); },
    item(t) { [72, 76, 79, 84].forEach((n, i) => tone('square', n, t + i * 0.055, 0.09, 0.2)); },
    sms(t) { tone('triangle', 88, t, 0.08, 0.5); tone('triangle', 93, t + 0.1, 0.16, 0.5); },
    door(t) { noise(t, 0.12, 0.35, 500, 1, null, 'lowpass'); tone('triangle', 45, t, 0.1, 0.4, null, 38); },
    stairs(t) { for (let i = 0; i < 4; i++) noise(t + i * 0.09, 0.05, 0.25, 900 - i * 120, 2); },
    step(t) { noise(t, 0.03, 0.05, 1400, 1.5); },
    thunder(t) { noise(t, 1.8, 0.9, 140, 0.4, null, 'lowpass'); noise(t + 0.25, 1.2, 0.5, 90, 0.4, null, 'lowpass'); },
    honk(t) { tone('sawtooth', 58, t, 0.32, 0.22); tone('sawtooth', 62, t, 0.32, 0.22); },
    boom(t) { noise(t, 0.7, 0.6, 180, 0.5, null, 'lowpass'); noise(t + 0.05, 0.5, 0.2, 4000, 0.6); },
    flap(t) { for (let i = 0; i < 4; i++) noise(t + i * 0.05, 0.035, 0.18, 2200, 2); },
    ding(t) { tone('sine', 79, t, 0.3, 0.5); tone('sine', 75, t + 0.3, 0.45, 0.5); },
    train(t) { const f = noise(t, 2.6, 0.55, 220, 0.6, null, 'lowpass'); f.frequency.setValueAtTime(120, t); f.frequency.linearRampToValueAtTime(420, t + 1.2); f.frequency.linearRampToValueAtTime(140, t + 2.6); tone('sawtooth', 70, t + 1.6, 0.9, 0.05, null, 60); },
    swipe(t) { tone('square', 91, t, 0.07, 0.25); tone('square', 96, t + 0.08, 0.1, 0.25); },
    heart(t) { [76, 79, 83, 88].forEach((n, i) => tone('triangle', n, t + i * 0.09, 0.2, 0.5)); },
    moment(t) { [72, 76, 79, 76, 79, 84].forEach((n, i) => tone('square', n, t + i * 0.085, 0.13, 0.2)); tone('triangle', 48, t, 0.5, 0.5); tone('triangle', 55, t + 0.34, 0.4, 0.5); },
    sleep(t) { [72, 67, 64, 60].forEach((n, i) => tone('triangle', n, t + i * 0.22, 0.4, 0.45)); },
    levelup(t) { [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => tone('square', n, t + i * 0.06, 0.12, 0.2)); },
    bark(t) { tone('sawtooth', 62, t, 0.07, 0.3, null, 55); tone('sawtooth', 60, t + 0.12, 0.08, 0.3, null, 52); },
    meow(t) { tone('triangle', 80, t, 0.3, 0.4, null, 74); },
    splash(t) { noise(t, 0.35, 0.4, 2500, 0.5); },
    pour(t) { const f = noise(t, 0.5, 0.25, 1200, 3); f.frequency.linearRampToValueAtTime(2600, t + 0.5); },
    steam(t) { noise(t, 0.6, 0.3, 6000, 0.7, null, 'highpass'); },
    type(t) { noise(t, 0.02, 0.15, 3000, 3); },
    right(t) { tone('square', 79, t, 0.06, 0.2); tone('square', 86, t + 0.06, 0.1, 0.2); },
    wrong(t) { tone('sawtooth', 48, t, 0.18, 0.2); },
    cheer(t) { noise(t, 0.9, 0.3, 1800, 0.4); [72, 76, 79].forEach((n, i) => tone('square', n, t + i * 0.05, 0.4, 0.08)); },
    whoosh(t) { const f = noise(t, 0.5, 0.35, 400, 1); f.frequency.exponentialRampToValueAtTime(3000, t + 0.45); },
    jingle(t) { [79, 76, 79, 76, 79, 76, 74, 77, 79].forEach((n, i) => tone('triangle', n + 12, t + i * 0.16, 0.15, 0.3)); },
    clap(t) { noise(t, 0.05, 0.4, 1500, 1); },
    bell(t) { tone('sine', 84, t, 0.9, 0.4); tone('sine', 91, t, 0.6, 0.15); },
  };
  let lastStep = 0;
  A.sfx = function (name) {
    if (!ac || A.muted || ac.state !== 'running') return;
    const f = SFX[name]; if (!f) return;
    if (name === 'blip' || name === 'step') { const n = performance.now(); if (n - lastStep < 45) return; lastStep = n; }
    try { f(ac.currentTime + 0.005); } catch (e) { /* ignore */ }
  };

  // ambient loop (rain / train rumble)
  let ambName = null;
  A.amb = function (name, level) {
    if (!ac) return;
    if (name !== ambName) {
      if (ambNode) { try { ambNode.stop(); } catch (e) { /* ignore */ } ambNode = null; }
      ambName = name;
      if (name) {
        const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
        const f = ac.createBiquadFilter();
        if (name === 'rain') { f.type = 'highpass'; f.frequency.value = 2400; } else if (name === 'rumble') { f.type = 'lowpass'; f.frequency.value = 160; } else { f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = 0.3; }
        s.connect(f); f.connect(ambGain); s.start(); ambNode = s;
      }
    }
    ambGain.gain.setTargetAtTime(name ? level || 0.05 : 0, ac.currentTime, 0.4);
  };

  // ---------- music ----------
  // Each track: bpm, root (midi), scale, prog (chord roots as scale degrees), bars of melody (scale degrees per 8th; null = rest; '-' = hold)
  const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10], DOR = [0, 2, 3, 5, 7, 9, 10], MIX = [0, 2, 4, 5, 7, 9, 10], PEN = [0, 2, 4, 7, 9];
  const _ = null, H = '-';
  const TRACKS = {
    title: { bpm: 96, root: 60, scale: MAJ, prog: [0, 5, 3, 4], lead: 'square', arp: 1, drums: 1,
      mel: [[4, H, 2, 4, 7, H, 4, _], [5, H, 4, 2, 0, H, _, _], [3, H, 5, 7, 9, H, 7, 5], [4, H, H, _, 1, 2, 4, _], [7, H, 4, 7, 9, H, 7, _], [9, 7, 5, 4, 5, H, _, _], [3, 5, 7, 5, 3, H, 2, 0], [1, H, H, H, _, _, _, _]] },
    spring: { bpm: 104, root: 62, scale: MAJ, prog: [0, 3, 5, 4], lead: 'square', arp: 1, drums: 1,
      mel: [[0, 2, 4, H, 2, 4, 7, H], [5, H, 4, 2, 3, H, _, _], [5, 7, 9, H, 7, 5, 7, H], [4, H, 2, 1, 4, H, _, _], [7, H, 9, 7, 4, H, 2, H], [3, 5, 7, 5, 3, H, _, 0], [2, 4, 5, 7, 9, 7, 5, 4], [1, H, 4, H, 1, H, _, _]] },
    summer: { bpm: 112, root: 65, scale: MIX, prog: [0, 6, 3, 0], lead: 'square', arp: 2, drums: 2,
      mel: [[4, _, 4, 7, _, 4, 2, 0], [6, H, _, 4, 6, 8, H, _], [5, _, 5, 7, 5, 3, H, 0], [2, 4, H, _, _, _, 0, 2], [4, _, 4, 7, _, 9, 7, 4], [8, H, 6, 4, 6, H, _, _], [3, 5, 7, 5, 3, 5, 7, 9], [7, H, H, _, 4, H, _, _]] },
    fall: { bpm: 92, root: 57, scale: DOR, prog: [0, 3, 6, 4], lead: 'triangle', arp: 1, drums: 1,
      mel: [[4, H, 2, 0, 2, H, 4, H], [5, H, 3, H, 0, H, _, _], [6, H, 4, 6, 8, H, 6, 4], [4, H, H, _, 1, H, 2, H], [7, H, 4, 2, 4, H, 7, H], [5, 3, 5, 7, 5, H, _, _], [6, 8, 6, 4, 3, H, 1, H], [0, H, H, H, _, _, _, _]] },
    winter: { bpm: 80, root: 60, scale: MAJ, prog: [0, 2, 3, 4], lead: 'triangle', arp: 3, drums: 0,
      mel: [[4, H, 7, H, 9, H, 7, H], [9, H, 7, H, 4, H, _, _], [5, H, 7, H, 10, H, 9, 7], [8, H, H, H, _, _, 4, H], [7, H, 9, H, 11, H, 9, H], [9, H, 7, 4, 2, H, _, _], [3, H, 5, H, 7, H, 5, 3], [1, H, H, H, _, _, _, _]] },
    night: { bpm: 84, root: 58, scale: MIN, prog: [0, 5, 3, 4], lead: 'triangle', arp: 3, drums: 3,
      mel: [[_, _, 4, H, 2, H, 0, H], [_, _, 5, H, 4, H, 2, _], [_, _, 3, 5, 7, H, 5, H], [4, H, H, _, _, _, _, _], [_, _, 7, H, 4, H, 2, H], [_, 5, H, 7, 5, H, _, _], [3, H, 2, H, 0, H, -1, H], [-3, H, H, H, _, _, _, _]] },
    subway: { bpm: 126, root: 52, scale: MIN, prog: [0, 0, 5, 6], lead: 'square', arp: 0, drums: 4, bassDrive: 1,
      mel: [[_, _, _, _, 7, _, 6, 4], [_, _, _, _, _, _, _, _], [_, _, 7, _, 9, 7, _, 4], [_, _, _, _, _, _, _, _], [4, _, 4, 6, _, 7, _, _], [_, _, _, _, _, _, 2, 4], [5, _, _, 7, _, 5, 4, _], [_, _, _, _, _, _, _, _]] },
    bar: { bpm: 108, root: 55, scale: DOR, prog: [0, 3, 0, 4], lead: 'square', arp: 2, drums: 5, swing: 0.16,
      mel: [[0, _, 2, 4, _, 4, 6, _], [5, H, _, 3, 5, _, 2, _], [0, _, 2, 4, _, 7, 6, 4], [4, H, H, _, _, 1, 2, _], [7, _, 6, 4, _, 2, 4, _], [5, H, 7, 5, 3, _, _, _], [0, 2, 4, 2, 0, -1, -3, _], [1, H, H, _, _, _, _, _]] },
    museum: { bpm: 66, root: 60, scale: MAJ, prog: [0, 4, 5, 3], lead: 'sine', arp: 3, drums: 0,
      mel: [[4, H, H, H, 7, H, H, H], [8, H, H, H, 6, H, H, H], [9, H, H, H, 7, H, 5, H], [5, H, H, H, _, _, _, _], [7, H, H, H, 11, H, H, H], [8, H, 6, H, 4, H, H, H], [5, H, 7, H, 9, H, 7, H], [3, H, H, H, _, _, _, _]] },
    home: { bpm: 88, root: 65, scale: MAJ, prog: [0, 5, 1, 4], lead: 'triangle', arp: 1, drums: 0,
      mel: [[4, H, _, 2, 4, H, 7, H], [7, H, 5, H, 4, H, _, _], [3, H, _, 1, 3, H, 5, H], [4, H, H, _, 1, H, _, _], [4, H, _, 2, 4, H, 9, H], [7, H, 5, 7, 9, H, _, _], [8, H, 5, 3, 1, H, 3, H], [1, H, H, H, _, _, _, _]] },
    work: { bpm: 118, root: 60, scale: PEN, prog: [0, 3, 2, 4], lead: 'square', arp: 2, drums: 2,
      mel: [[0, 2, 4, _, 2, 4, 5, _], [3, _, 3, 5, _, 3, 2, _], [2, 4, 5, _, 4, 5, 7, _], [4, _, _, 2, _, 0, _, _], [5, 7, 5, _, 4, 5, 4, _], [3, _, 5, 7, _, 5, 3, _], [2, 4, 2, 0, 2, 4, 5, 7], [4, H, _, _, _, _, _, _]] },
    coney: { bpm: 120, root: 67, scale: MAJ, prog: [0, 0, 4, 4, 0, 3, 4, 0], lead: 'square', arp: 2, drums: 6, waltz: 1,
      mel: [[4, H, 2, 0, H, 2], [4, H, 7, H, H, _], [3, H, 1, -1, H, 1], [3, H, 6, H, H, _], [4, H, 2, 0, H, 4], [5, H, 7, 9, H, 7], [8, H, 6, 4, H, 1], [0, H, H, _, _, _]] },
    showtime: { bpm: 100, root: 50, scale: MIN, prog: [0, 0, 3, 4], lead: 'square', arp: 0, drums: 7, bassDrive: 2,
      mel: [[4, _, _, 4, _, 6, 4, _], [_, _, 2, _, 4, _, _, _], [5, _, _, 5, _, 7, 5, _], [4, _, 6, _, 7, _, 9, _]] },
    date: { bpm: 90, root: 63, scale: MAJ, prog: [0, 5, 3, 4], lead: 'triangle', arp: 1, drums: 3,
      mel: [[4, H, 7, H, 9, H, 7, 4], [5, H, 4, H, 2, H, _, _], [3, H, 5, H, 9, H, 7, 5], [4, H, H, _, 2, H, 1, H], [4, H, 7, H, 11, H, 9, 7], [9, H, 7, H, 5, H, _, _], [5, 7, 9, 7, 5, H, 3, H], [2, H, H, H, _, _, _, _]] },
  };
  let cur = null, want = null, timer = null, nextT = 0, step = 0, fadeG = null;
  function deg(tr, d) { const n = tr.scale.length; const o = Math.floor(d / n), i = ((d % n) + n) % n; return tr.root + tr.scale[i] + 12 * o; }
  function schedule() {
    if (!ac || !cur) return;
    const tr = TRACKS[cur], per = tr.waltz ? 6 : 8, spb = 60 / tr.bpm / 2;
    while (nextT < ac.currentTime + 0.25) {
      const bar = Math.floor(step / per), i = step % per, t = nextT + (tr.swing && i % 2 ? spb * tr.swing : 0);
      const chord = tr.prog[bar % tr.prog.length], bus = fadeG;
      // melody
      const m = tr.mel[bar % tr.mel.length][i];
      if (m !== null && m !== H) { let len = 1; const row = tr.mel[bar % tr.mel.length]; while (i + len < per && row[i + len] === H) len++; tone(tr.lead, deg(tr, m) + 12, t, spb * len * 0.92, tr.lead === 'square' ? 0.09 : 0.2, bus, null, 0.012); }
      // bass
      const b = deg(tr, chord) - 24;
      if (tr.bassDrive) { if (tr.bassDrive === 1 || [0, 3, 6].includes(i)) tone('triangle', b + (i % 4 === 3 ? 12 : 0), t, spb * 0.8, 0.34, bus); }
      else if (tr.waltz) { if (i === 0) tone('triangle', b, t, spb * 1.8, 0.34, bus); else if (i === 2 || i === 4) { tone('triangle', deg(tr, chord + 2) - 12, t, spb * 0.7, 0.14, bus); tone('triangle', deg(tr, chord + 4) - 12, t, spb * 0.7, 0.14, bus); } }
      else if (i === 0 || i === 4 || (i === 3 && bar % 2)) tone('triangle', i === 4 ? deg(tr, chord + 4) - 24 : b, t, spb * (i === 3 ? 0.8 : 2.6), 0.3, bus);
      // arp
      if (tr.arp === 1) { tone('square', deg(tr, chord + [0, 2, 4, 2][i % 4]), t, spb * 0.5, 0.035, bus); }
      else if (tr.arp === 2) { if (i % 2 === 1) { tone('square', deg(tr, chord + 2), t, spb * 0.35, 0.04, bus); tone('square', deg(tr, chord + 4), t, spb * 0.35, 0.04, bus); } }
      else if (tr.arp === 3) { tone('sine', deg(tr, chord + [0, 4, 7, 4, 9, 4, 7, 4][i % 8]) , t, spb * 1.6, 0.07, bus, null, 0.03); }
      // drums
      const d = tr.drums;
      if (d) {
        const kick = (v) => tone('sine', 48, t, 0.11, v || 0.5, bus, 30), hat = (v) => noise(t, 0.025, v || 0.06, 8000, 1, bus, 'highpass'), snare = (v) => noise(t, 0.09, v || 0.16, 1900, 0.8, bus);
        if (d === 1) { if (i === 0) kick(0.35); if (i === 4) snare(0.08); if (i % 2 === 0) hat(0.03); }
        else if (d === 2) { if (i === 0 || i === 5) kick(0.4); if (i === 2 || i === 6) snare(0.12); hat(i % 2 ? 0.03 : 0.05); }
        else if (d === 3) { if (i === 0) kick(0.3); if (i === 4) snare(0.06); if (i === 2 || i === 6) hat(0.03); }
        else if (d === 4) { if (i % 4 === 0) kick(0.5); hat(i % 2 ? 0.07 : 0.03); if (i === 4) snare(0.1); }
        else if (d === 5) { if (i === 0 || i === 3) kick(0.36); if (i === 2 || i === 6) snare(0.12); hat(i % 2 ? 0.06 : 0.03); }
        else if (d === 6) { if (i === 0) kick(0.4); if (i === 2 || i === 4) hat(0.05); }
        else if (d === 7) { if (i === 0 || i === 3 || i === 5) kick(0.6); if (i === 2 || i === 6) { snare(0.2); noise(t, 0.05, 0.2, 1500, 1, bus); } hat(0.05); }
      }
      nextT += spb; step++;
    }
  }
  A.music = function (name) {
    if (name === want && (cur === name || !ac)) return;
    want = name;
    if (!ac) return;
    if (fadeG) { const g = fadeG; g.gain.setTargetAtTime(0, ac.currentTime, 0.25); setTimeout(() => g.disconnect(), 1500); fadeG = null; }
    cur = name && TRACKS[name] ? name : null;
    if (timer) { clearInterval(timer); timer = null; }
    if (!cur) return;
    fadeG = ac.createGain(); fadeG.gain.value = 0; fadeG.gain.setTargetAtTime(1, ac.currentTime + 0.3, 0.5); fadeG.connect(musicBus);
    nextT = ac.currentTime + 0.35; step = 0;
    timer = setInterval(schedule, 80);
  };
  A.current = () => want;
})();
