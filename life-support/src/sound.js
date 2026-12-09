// Every sound on the page is synthesised with Web Audio: the monitor beep, heart sounds, the iron
// lung's bellows, the dialysis pump, the defibrillator's charge and shock, the X-ray tube and the
// MRI's knocking. Nothing plays until the reader starts with sound.
export class Sound {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.beds = {};
    this.last = {};
    this.knockAt = 0;
    this.pumpAt = 0;
    this.alarmAt = 0;
  }

  ensure() {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    let ctx;
    try {
      ctx = new AC();
    } catch {
      return null; // audio refused: the page carries on silently
    }
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    this.master.connect(comp).connect(ctx.destination);
    // two seconds of white noise, shared by everything that hisses
    const n = ctx.sampleRate * 2;
    this.noise = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    // brown noise for the room tone
    this.brown = ctx.createBuffer(1, n, ctx.sampleRate);
    const b = this.brown.getChannelData(0);
    let v = 0;
    for (let i = 0; i < n; i++) {
      v = (v + (Math.random() * 2 - 1) * 0.02) * 0.998;
      b[i] = v * 3.5;
    }
    return ctx;
  }

  // Call from a click handler: browsers only let audio start after a gesture.
  async setEnabled(on) {
    this.enabled = on;
    const ctx = this.ensure();
    if (!ctx) return false;
    const now = ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    if (on) {
      try {
        await ctx.resume();
      } catch {
        return false;
      }
      this.startBeds();
      this.master.gain.linearRampToValueAtTime(0.85, now + 0.8);
    } else this.master.gain.linearRampToValueAtTime(0, now + 0.3);
    return true;
  }

  hide(hidden) {
    if (!this.ctx) return;
    if (hidden) this.ctx.suspend().catch(() => {});
    else if (this.enabled) this.ctx.resume().catch(() => {});
  }

  // ---------- one-shots ----------
  env(gain, at, a, hold, r, peak) {
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(peak, at + a);
    gain.gain.setValueAtTime(peak, at + a + hold);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + a + hold + r);
  }

  tone(freq, { type = 'sine', at = 0, a = 0.004, hold = 0.06, r = 0.08, peak = 0.2, to = null, dest = this.master } = {}) {
    const ctx = this.ctx;
    const t = ctx.currentTime + at;
    const o = ctx.createOscillator(), gn = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + a + hold + r);
    this.env(gn, t, a, hold, r, peak);
    o.connect(gn).connect(dest);
    o.start(t);
    o.stop(t + a + hold + r + 0.05);
  }

  hiss({ at = 0, a = 0.005, hold = 0.02, r = 0.2, peak = 0.3, type = 'lowpass', f = 800, q = 0.7, to = null, dest = this.master } = {}) {
    const ctx = this.ctx;
    const t = ctx.currentTime + at;
    const src = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), gn = ctx.createGain();
    src.buffer = this.noise;
    fl.type = type;
    fl.frequency.setValueAtTime(f, t);
    if (to) fl.frequency.exponentialRampToValueAtTime(to, t + a + hold + r);
    fl.Q.value = q;
    this.env(gn, t, a, hold, r, peak);
    src.connect(fl).connect(gn).connect(dest);
    src.start(t, Math.random());
    src.stop(t + a + hold + r + 0.05);
  }

  ok(name, gap) {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return false;
    const now = this.ctx.currentTime;
    if (now - (this.last[name] ?? -9) < gap) return false;
    this.last[name] = now;
    return true;
  }

  // the bedside monitor's beep on each heartbeat
  beep(vol = 1, paced = false) {
    if (vol <= 0 || !this.ok('beep', 0.15)) return;
    this.tone(paced ? 880 : 960, { hold: 0.07, r: 0.07, peak: 0.12 * vol });
    this.tone(paced ? 1760 : 1920, { hold: 0.05, r: 0.05, peak: 0.02 * vol });
  }

  // lub-dub, as heard through a stethoscope
  heart(vol = 1) {
    if (vol <= 0 || !this.ok('heart', 0.3)) return;
    this.tone(58, { a: 0.008, hold: 0.04, r: 0.12, peak: 0.55 * vol, to: 42 });
    this.hiss({ f: 160, r: 0.1, peak: 0.35 * vol });
    this.tone(72, { at: 0.3, a: 0.006, hold: 0.03, r: 0.09, peak: 0.42 * vol, to: 52 });
    this.hiss({ at: 0.3, f: 220, r: 0.08, peak: 0.25 * vol });
  }

  whoosh(vol = 1) {
    if (!this.ok('whoosh', 1.2)) return;
    this.hiss({ a: 0.5, hold: 0.1, r: 0.7, peak: 0.12 * vol, type: 'bandpass', f: 260, to: 2200, q: 1.2 });
  }

  // the defibrillator: rising whine while charging, then the shock
  shock() {
    if (!this.ok('shock', 0.5)) return;
    this.hiss({ a: 0.002, hold: 0.01, r: 0.5, peak: 0.9, f: 1400, to: 120 });
    this.tone(64, { a: 0.003, hold: 0.06, r: 0.5, peak: 0.9, to: 28 });
    this.tone(2400, { type: 'square', a: 0.001, hold: 0.004, r: 0.05, peak: 0.08 });
  }

  // the high-priority alarm while the heart is in fibrillation
  alarm() {
    if (!this.ok('alarm', 1.9)) return;
    [0, 0.16, 0.32, 0.72, 0.88].forEach((at, i) => this.tone(i < 3 ? 880 : 1046, { type: 'triangle', at, hold: 0.09, r: 0.05, peak: 0.07 }));
  }

  // ---------- beds: continuous sounds whose levels follow the page ----------
  startBeds() {
    const ctx = this.ctx;
    if (this.beds.room) return;
    const loop = (buf, filterType, f, q) => {
      const src = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), gn = ctx.createGain();
      src.buffer = buf;
      src.loop = true;
      fl.type = filterType;
      fl.frequency.value = f;
      fl.Q.value = q;
      gn.gain.value = 0;
      src.connect(fl).connect(gn).connect(this.master);
      src.start(0, Math.random());
      return { src, fl, gn };
    };
    this.beds.room = loop(this.brown, 'lowpass', 500, 0.5);
    this.beds.bellows = loop(this.noise, 'bandpass', 420, 0.9);
    this.beds.charge = (() => {
      const o = ctx.createOscillator(), o2 = ctx.createOscillator(), gn = ctx.createGain();
      o.type = 'triangle';
      o2.type = 'sine';
      o.frequency.value = 400;
      o2.frequency.value = 800;
      gn.gain.value = 0;
      o.connect(gn);
      o2.connect(gn);
      gn.connect(this.master);
      o.start();
      o2.start();
      return { o, o2, gn };
    })();
    this.beds.rotor = (() => {
      const o = ctx.createOscillator(), gn = ctx.createGain(), fl = ctx.createBiquadFilter();
      o.type = 'sawtooth';
      o.frequency.value = 30;
      fl.type = 'lowpass';
      fl.frequency.value = 600;
      gn.gain.value = 0;
      o.connect(fl).connect(gn).connect(this.master);
      o.start();
      return { o, gn, fl };
    })();
    this.beds.buzz = loop(this.noise, 'highpass', 3000, 0.5);
  }

  set(bed, param, value, tc = 0.08) {
    const b = this.beds[bed];
    if (!b) return;
    const p = param.split('.').reduce((o, k) => o[k], b);
    p.setTargetAtTime(value, this.ctx.currentTime, tc);
  }

  // Called every frame with what's on screen.
  frame(st) {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running' || !this.beds.room) return;
    const ctx = this.ctx, now = ctx.currentTime;
    this.set('room', 'gn.gain', 0.05 * st.room);
    this.set('room', 'fl.frequency', 260 + 500 * st.room);
    // iron lung: air rushing in as the bellows open
    this.set('bellows', 'gn.gain', st.bellows * 0.16 * Math.max(0, st.breath));
    this.set('bellows', 'fl.frequency', 300 + 260 * Math.max(0, st.breath));
    // defibrillator charge whine, then a steady "ready" tone
    const c = st.charge;
    this.set('charge', 'gn.gain', c > 0.01 ? (c >= 0.99 ? 0.05 * (Math.sin(now * 2 * Math.PI * 4) > 0 ? 1 : 0.15) : 0.035 + c * 0.03) : 0, 0.02);
    this.set('charge', 'o.frequency', 380 + c * 2200, 0.03);
    this.set('charge', 'o2.frequency', 760 + c * 4400, 0.03);
    // X-ray tube: the anode spinning up, then the exposure buzz
    this.set('rotor', 'gn.gain', st.spin * 0.05);
    this.set('rotor', 'o.frequency', 30 + st.spin * 150);
    this.set('buzz', 'gn.gain', st.fire * 0.06);
    // the dialysis roller pump, a soft double click about once a second
    if (st.pump > 0.02 && now > this.pumpAt) {
      this.pumpAt = now + 0.82;
      this.hiss({ at: 0.02, f: 900, r: 0.05, peak: 0.12 * st.pump, type: 'bandpass', q: 3 });
      this.tone(95, { at: 0.02, hold: 0.05, r: 0.18, peak: 0.12 * st.pump, to: 70 });
      this.hiss({ at: 0.2, f: 700, r: 0.04, peak: 0.07 * st.pump, type: 'bandpass', q: 3 });
    }
    // the MRI's knocking: bursts of square-wave raps, like a scan sequence
    if (st.mri > 0.02 && now > this.knockAt) {
      const step = 0.118;
      for (let i = 0; i < 16; i++) {
        if (i % 8 >= 6) continue;
        const f = i % 2 ? 620 : 840;
        this.tone(f, { type: 'square', at: i * step, a: 0.002, hold: 0.012, r: 0.05, peak: 0.05 * st.mri });
        this.hiss({ at: i * step, a: 0.001, hold: 0.004, r: 0.03, peak: 0.08 * st.mri, type: 'bandpass', f: 2400, q: 2 });
      }
      this.knockAt = now + 16 * step + 0.3;
    }
  }
}
