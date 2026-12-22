// Every sound is made here: plucked strings, a drone, breath, bells and thunder.
const SCALE = [0, 2, 4, 7, 9];                                  // gong, shang, jue, zhi, yu
const note = i => 146.83 * 2 ** ((SCALE[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5)) / 12);

export function createAudio() {
  let ctx, out, verb, drone, on = false, next = 0, walk = 5, mood = 0, noiseBuf, breathN;
  const strings = {};
  const G = v => { const g = ctx.createGain(); g.gain.value = v; return g; };
  const env = (g, t, a, v, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  function boot() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    ctx = new AC(); const sr = ctx.sampleRate;
    out = G(0); const comp = ctx.createDynamicsCompressor(); out.connect(comp); comp.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, sr * 2, sr); const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const ir = ctx.createBuffer(2, sr * 3.2, sr);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.2; }
    verb = ctx.createConvolver(); verb.buffer = ir; const wet = G(.32); verb.connect(wet); wet.connect(out);
    drone = G(.05); const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; drone.connect(lp); lp.connect(out); lp.connect(verb);
    [73.42, 110, 73.9, 146.83].forEach((f, i) => { const o = ctx.createOscillator(); o.type = i > 2 ? 'sine' : 'triangle'; o.frequency.value = f; const g = G([.5, .3, .4, .12][i]); o.connect(g); g.connect(drone); o.start(); });
    return true;
  }
  // Karplus-Strong: a burst of noise going round a short, slightly deaf loop.
  function string(f) {
    const k = Math.round(f); if (strings[k]) return strings[k];
    const sr = ctx.sampleRate, n = Math.floor(sr * 2.4), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), p = Math.round(sr / f);
    let last = 0; for (let i = 0; i < p; i++) { const w = Math.random() * 2 - 1; last = last * .55 + w * .45; d[i] = last; }
    for (let i = p; i < n; i++) d[i] = (d[i - p] + d[i - p + 1]) * .49825;
    for (let i = 0; i < n; i++) d[i] *= 1 - i / n;
    return strings[k] = b;
  }
  const pluck = (i, v = .3, at = 0) => { if (!on) return; const s = ctx.createBufferSource(); s.buffer = string(note(i)); const g = G(v); s.connect(g); g.connect(out); g.connect(verb); s.start(ctx.currentTime + at); };
  const noise = (t, dur, type, f0, f1, v, a = .01, q = .7) => { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); const g = G(0); env(g, t, a, v, dur); s.connect(f); f.connect(g); g.connect(out); g.connect(verb); s.start(t, Math.random()); s.stop(t + dur + a + .1); };
  const tone = (t, f, dur, v, type = 'sine', to = f, a = .005) => { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + dur); const g = G(0); env(g, t, a, v, dur); o.connect(g); g.connect(out); g.connect(verb); o.start(t); o.stop(t + dur + a + .1); };
  const bell = (t, f, v, dur = 2.4) => [1, 2.01, 2.76, 5.4].forEach((m, i) => tone(t, f * m, dur / (1 + i * .8), v / (1 + i * 1.3)));
  const S = {
    breathIn() { const t = ctx.currentTime; S.breathOut(); const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(260, t); f.frequency.linearRampToValueAtTime(1150, t + 1.8); const g = G(0); g.gain.linearRampToValueAtTime(.075, t + 1.7); s.connect(f); f.connect(g); g.connect(out); s.start(); breathN = { s, g }; },
    breathOut() { if (!breathN) return; const { s, g } = breathN, t = ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .09); s.stop(t + .6); breathN = null; },
    perfect(n = 0) { pluck(5 + n, .42); pluck(9 + n, .24, .05); },
    good() { pluck(5, .22); }, weak() { pluck(1, .14); },
    stage() { [5, 7, 9, 10, 12].forEach((n, i) => pluck(n, .3, i * .07)); bell(ctx.currentTime, 587, .05); },
    click() { pluck(8, .1); }, open() { pluck(6, .3); pluck(11, .25, .08); pluck(13, .2, .16); },
    coin() { pluck(12, .16); pluck(14, .13, .05); }, deny() { tone(ctx.currentTime, 130, .16, .08, 'triangle', 98); },
    hit() { const t = ctx.currentTime; noise(t, .09, 'bandpass', 900, 260, .34); tone(t, 150, .1, .2, 'triangle', 60); },
    crit() { const t = ctx.currentTime; noise(t, .16, 'bandpass', 2400, 320, .6); tone(t, 190, .2, .34, 'triangle', 48); },
    hurt() { const t = ctx.currentTime; tone(t, 100, .22, .5, 'sine', 42); noise(t, .12, 'lowpass', 700, 140, .5); },
    parry() { const t = ctx.currentTime; bell(t, 1174, .14, 1.3); bell(t, 1760, .06, .8); noise(t, .05, 'highpass', 3000, 6000, .16); },
    sword() { noise(ctx.currentTime, .15, 'bandpass', 5200, 1300, .2, .01, 3); },
    kill() { const t = ctx.currentTime; noise(t, .8, 'bandpass', 500, 3600, .09, .06); pluck(7, .22, .1); pluck(10, .18, .2); },
    thunder(big) { const t = ctx.currentTime; noise(t, .14, 'highpass', 1400, 4200, big ? .7 : .42, .002); noise(t, big ? 3 : 1.7, 'lowpass', 1500, 80, big ? 1.9 : 1.1, .01); tone(t, 62, 1.1, big ? .6 : .4, 'sine', 30); },
    charge() { tone(ctx.currentTime, 220, .9, .035, 'triangle', 440, .5); },
    whisper() { const t = ctx.currentTime; noise(t, .7, 'bandpass', 1900, 700, .09, .25, 5); tone(t, 98, .8, .06, 'sawtooth', 92, .3); },
    roll(k) { tone(ctx.currentTime, 80 + 60 * k, .13, .5, 'sine', 50); },
    fail() { const t = ctx.currentTime; bell(t, 92, .2, 3); noise(t, 1.1, 'lowpass', 1600, 90, .6); [7, 5, 4, 2, 0].forEach((n, i) => pluck(n, .22, .15 + i * .11)); },
    realm() { const t = ctx.currentTime; bell(t, 110, .2, 5); bell(t + .02, 220, .1, 4); [0, 2, 4, 5, 7, 9, 10, 12, 14, 15].forEach((n, i) => pluck(n, .32, .15 + i * .085)); },
    meet() { pluck(9, .22); pluck(7, .22, .16); pluck(11, .22, .32); },
  };
  const api = {
    get on() { return on; },
    set(v) {
      if (v && !ctx && !boot()) return; if (!ctx) return;
      on = v; if (v) ctx.resume(); out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(v ? .8 : 0, ctx.currentTime, .15);
    },
    hush(v) { if (ctx) v ? ctx.suspend() : on && ctx.resume(); },
    mood(m) { mood = m; },                                       // 0 calm, 1 fight, 2 storm
    update(t) {
      if (!on || ctx.state !== 'running' || t < next) return;
      drone.gain.setTargetAtTime([.05, .07, .1][mood], ctx.currentTime, 1.5);
      if (mood === 2) { next = t + 1.2; tone(ctx.currentTime, 55, .5, .16, 'sine', 48, .02); return; }
      walk = Math.max(1, Math.min(13, walk + Math.floor(Math.random() * 5) - 2));
      pluck(walk, .1 + Math.random() * .08); if (Math.random() < .4) pluck(walk + 2, .08, .18); if (Math.random() < .2) pluck(walk - 5, .1, .36);
      next = t + (mood ? .7 + Math.random() * .8 : 1.6 + Math.random() * 3.4);
    },
  };
  for (const k in S) api[k] = (...a) => { if (on && ctx) try { S[k](...a); } catch { /* a missed note is not worth a crash */ } };
  return api;
}
