/* ============================================================
   Sound effects — synthesised live with the Web Audio API.
   No audio files, no dependencies, works offline.

   Sounds: click (soft tap), nav (page change), success (chime),
           delete (pop), error (gentle notice).
   Preference: localStorage key 'moneyflow.sound' ('1' on, '0' off),
   ON by default. It is separate from all financial data keys.

   Browser rules handled:
   - The audio context is created and resumed only inside a user
     gesture (tap / key), and unlocked with a silent buffer for iOS.
   - A sound that cannot start right away is dropped, never queued
     to play late.
   - iOS: audio session set to "ambient" so the ringer/silent switch
     is respected and the user's music is not interrupted.
   - The context is suspended while the app is hidden.
   Overlap rules:
   - The same sound never plays twice within its minimum gap.
   - A tap sound is deferred by one tick and dropped when the action
     produces its own sound (save, delete, error, page change).
   - Result sounds (success, delete, error) fade out any tap or nav
     sound under them; taps never play over a result sound.
   ============================================================ */
const Sound = (() => {
  const KEY = 'moneyflow.sound';
  const AC = window.AudioContext || window.webkitAudioContext;
  const GAP = { click: 45, nav: 110, success: 220, delete: 220, error: 300 }; // ms between repeats
  const MAJOR = { success: true, delete: true, error: true };
  const MAX_VOICES = 4;
  let ctx = null, bus = null, noise = null, pendingTap = null, enabled = true;
  const voices = new Set();
  const lastAt = {};

  try { enabled = localStorage.getItem(KEY) !== '0'; } catch (e) { enabled = true; }
  try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) { }

  /* Master chain: soft compressor keeps every sound smooth and at a consistent level. */
  function masterChain(c) {
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -18; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = 0.002; comp.release.value = 0.12;
    const out = c.createGain(); out.gain.value = 0.9;
    comp.connect(out); out.connect(c.destination);
    return comp;
  }
  function ensure() {
    if (ctx || !AC) return ctx;
    try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { try { ctx = new AC(); } catch (e2) { return null; } }
    bus = masterChain(ctx);
    return ctx;
  }
  function noiseBuffer(c) {
    if (c === ctx && noise) return noise;
    const n = Math.floor(c.sampleRate * 0.05), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    if (c === ctx) noise = b;
    return b;
  }

  /* One enveloped oscillator. o: {t, f, f2?, glide?, a?, d, v, type?, lp?} */
  function tone(c, dest, o) {
    const a = o.a || 0.004, osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, o.t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, o.t + (o.glide || o.d));
    g.gain.setValueAtTime(0.0001, o.t);
    g.gain.exponentialRampToValueAtTime(o.v, o.t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, o.t + a + o.d);
    let src = osc;
    if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; f.Q.value = 0.5; osc.connect(f); src = f; }
    src.connect(g); g.connect(dest);
    osc.start(o.t); osc.stop(o.t + a + o.d + 0.03);
  }
  /* A tiny burst of band-passed noise for a tactile "touch". o: {t, f, q, d, v} */
  function breath(c, dest, o) {
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = noiseBuffer(c); f.type = 'bandpass'; f.frequency.value = o.f; f.Q.value = o.q;
    g.gain.setValueAtTime(0.0001, o.t);
    g.gain.exponentialRampToValueAtTime(o.v, o.t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, o.t + 0.002 + o.d);
    s.connect(f); f.connect(g); g.connect(dest);
    s.start(o.t); s.stop(o.t + 0.002 + o.d + 0.02);
  }

  /* Sound recipes. Each schedules its notes from time t and returns when it ends. */
  const RECIPES = {
    click(c, d, t) {   // soft, satisfying tap
      tone(c, d, { t, f: 1250, f2: 820, glide: 0.035, d: 0.045, v: 0.24 });
      breath(c, d, { t, f: 3200, q: 1.2, d: 0.018, v: 0.05 });
      return t + 0.08;
    },
    nav(c, d, t) {     // airy upward glide between pages
      tone(c, d, { t, f: 520, f2: 760, glide: 0.09, a: 0.012, d: 0.11, v: 0.13, type: 'triangle', lp: 2400 });
      tone(c, d, { t: t + 0.035, f: 1040, f2: 1520, glide: 0.08, a: 0.01, d: 0.09, v: 0.05 });
      return t + 0.17;
    },
    success(c, d, t) { // bright C–E–G chime with a soft bell overtone
      [1046.5, 1318.5, 1568].forEach((f, i) => {
        const s = t + i * 0.07;
        tone(c, d, { t: s, f, a: 0.006, d: 0.42 - i * 0.05, v: 0.085 });
        tone(c, d, { t: s, f: f * 2.01, d: 0.18, v: 0.018 });
      });
      return t + 0.62;
    },
    delete(c, d, t) {  // subtle bubble pop
      tone(c, d, { t, f: 720, f2: 190, glide: 0.075, a: 0.003, d: 0.09, v: 0.34 });
      breath(c, d, { t, f: 1800, q: 0.9, d: 0.012, v: 0.05 });
      return t + 0.14;
    },
    error(c, d, t) {   // gentle two-step descending notice
      tone(c, d, { t, f: 523.25, a: 0.01, d: 0.13, v: 0.08, type: 'triangle', lp: 1800 });
      tone(c, d, { t: t + 0.11, f: 392, a: 0.01, d: 0.2, v: 0.08, type: 'triangle', lp: 1600 });
      return t + 0.36;
    }
  };

  function fade(v) {
    if (!ctx || v.faded) return;
    v.faded = true;
    try { v.g.gain.cancelScheduledValues(ctx.currentTime); v.g.gain.setValueAtTime(v.g.gain.value, ctx.currentTime); v.g.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.015); } catch (e) { }
    v.end = Math.min(v.end, ctx.currentTime + 0.02);
  }
  function cleanup(v) { voices.delete(v); try { v.g.disconnect(); } catch (e) { } }

  function start(name) {
    const c = ctx, now = performance.now();
    if (now - (lastAt[name] || 0) < GAP[name]) return;                                   // no duplicate
    if (!MAJOR[name]) for (const v of voices) if (v.major && !v.faded && v.end > c.currentTime) return; // never over a result
    lastAt[name] = now;
    for (const v of voices) if (v.name === name || (MAJOR[name] && !v.major)) fade(v);
    if (voices.size >= MAX_VOICES) fade(voices.values().next().value);
    const g = c.createGain(); g.connect(bus);
    const t = c.currentTime + 0.005, end = RECIPES[name](c, g, t);
    const v = { name, major: !!MAJOR[name], g, end, faded: false };
    voices.add(v);
    setTimeout(() => cleanup(v), Math.max(0, end - c.currentTime) * 1000 + 120);
  }

  function play(name) {
    if (!enabled || !RECIPES[name]) return;
    if (name !== 'click' && pendingTap) { clearTimeout(pendingTap); pendingTap = null; } // the action's own sound replaces the tap
    const c = ensure(); if (!c || c.state === 'closed') return;
    if (c.state === 'running') { start(name); return; }
    // Suspended (or "interrupted" on iOS): try to resume; play only if it happens almost at once.
    const asked = performance.now();
    c.resume().then(() => { if (enabled && c.state === 'running' && performance.now() - asked < 150) start(name); }).catch(() => { });
  }

  /* Button tap: deferred one tick so it is dropped if the action makes its own sound. */
  function tap() {
    if (!enabled) return;
    clearTimeout(pendingTap);
    pendingTap = setTimeout(() => { pendingTap = null; play('click'); }, 0);
  }

  /* Unlock audio inside a real user gesture (required by iOS Safari and Chrome autoplay rules). */
  function unlock() {
    const c = ensure(); if (!c) return;
    if (c.state !== 'running') c.resume().catch(() => { });
    try { const b = c.createBuffer(1, 1, c.sampleRate), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); } catch (e) { }
  }
  ['pointerdown', 'touchend', 'keydown', 'click'].forEach(ev => document.addEventListener(ev, () => {
    if (enabled && (!ctx || ctx.state !== 'running')) unlock();
  }, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) { for (const v of voices) fade(v); ctx.suspend().catch(() => { }); }
  });

  function setEnabled(on) {
    enabled = !!on;
    try { localStorage.setItem(KEY, enabled ? '1' : '0'); } catch (e) { }
    if (!enabled) {
      clearTimeout(pendingTap); pendingTap = null;
      for (const v of voices) fade(v);
      if (ctx) ctx.suspend().catch(() => { });
    } else { unlock(); }
  }

  /* Offline render of one sound, for automated checks (level, length). */
  async function render(name, rate) {
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    rate = rate || 44100;
    const c = new OAC(1, Math.ceil(rate * 1.0), rate), b = masterChain(c), end = RECIPES[name](c, b, 0);
    return { buffer: await c.startRendering(), end };
  }

  return { play, tap, setEnabled, render, isEnabled: () => enabled, supported: !!AC, KEY, names: Object.keys(RECIPES) };
})();
