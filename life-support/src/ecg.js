// The bedside monitor: a heart signal synthesised from the rhythm we're in, drawn as a sweeping
// trace with an erase gap, like a real monitor. Each heartbeat it reports drives the beep and the 3D.
const RATE = 500; // samples a second; fast enough to catch a pacing spike
const KEEP = 12; // seconds of signal kept
const N = RATE * KEEP;

const g = (t, mu, sd, a) => a * Math.exp(-0.5 * ((t - mu) / sd) ** 2);
// one normal beat, R wave at t = 0
const sinusShape = (t) => g(t, -0.165, 0.024, 0.11) + g(t, -0.03, 0.009, -0.1) + g(t, 0, 0.011, 1) + g(t, 0.027, 0.011, -0.26) + g(t, 0.25, 0.048, 0.27);
// a wide beat from the ventricles: an escape beat, or one set off by the pacemaker
const wideShape = (t) => g(t, 0, 0.034, 0.82) + g(t, 0.075, 0.034, -0.42) + g(t, 0.34, 0.075, -0.22);
const pWave = (t) => g(t, 0, 0.026, 0.12);
const spike = (t) => g(t, -0.045, 0.0024, 1.25);

export class Monitor {
  constructor() {
    this.buf = new Float32Array(N);
    this.respBuf = new Float32Array(N);
    this.t = 0; // time of the last sample written
    this.kind = 'sinus';
    this.hr = 72;
    this.target = 72;
    this.beats = []; // recent beat times (R peaks) with their shapes
    this.next = 0.4; // next beat
    this.nextP = 0.2; // next P wave, for heart block
    this.events = [];
    this.vf = { a: 0, ph: [0, 1.3, 2.1], f: [4.6, 6.1, 7.3] };
    this.shockAt = -1;
    this.breath = 3.75;
  }

  // Changes take effect from the next beat, so the trace never jumps.
  setRhythm(kind, hr) {
    if (kind === 'sinus' || kind === 'paced') this.target = hr;
    if (kind === this.kind) return;
    if (kind === 'vf') this.shockAt = -1;
    this.kind = kind;
    if (kind === 'vf') this.next = Infinity;
    else if (this.next === Infinity) this.next = this.t + 0.35;
    if (kind === 'block') this.nextP = this.t + 0.1;
  }

  shock(t) {
    this.kind = 'shock';
    this.shockAt = t;
    this.next = t + 1.5; // a pause, then the heart's own beat comes back
    this.hr = 108;
    this.target = 84;
  }

  get rate() {
    if (this.kind === 'vf') return null;
    if (this.shockAt >= 0 && this.t - this.shockAt < 1.5) return 0;
    if (this.kind === 'block') return 34;
    return Math.round(this.hr);
  }

  sample(ts) {
    let v = 0;
    for (const b of this.beats) {
      const d = ts - b.t;
      if (d > -0.3 && d < 0.7) v += b.shape(d);
    }
    if (this.kind === 'vf') {
      const f = this.vf;
      f.a += (0.62 - f.a) * 0.002;
      const wob = 0.65 + 0.35 * Math.sin(ts * 1.3) * Math.sin(ts * 0.47 + 1);
      v += f.a * wob * (0.5 * Math.sin(2 * Math.PI * f.f[0] * ts + f.ph[0]) + 0.3 * Math.sin(2 * Math.PI * f.f[1] * ts + f.ph[1] + Math.sin(ts * 2.1)) + 0.2 * Math.sin(2 * Math.PI * f.f[2] * ts + f.ph[2]));
      f.f[0] = 4.6 + Math.sin(ts * 0.31) * 0.8;
    } else this.vf.a *= 0.995;
    if (this.shockAt >= 0) {
      const d = ts - this.shockAt;
      // the shock throws the trace off the scale, then it settles back to a flat line
      if (d >= 0 && d < 0.9) v += d < 0.02 ? 2.4 : -1.6 * Math.exp(-d * 5) + 0.9 * Math.exp(-d * 9);
    }
    return v + (Math.random() - 0.5) * 0.012;
  }

  schedule(ts) {
    const k = this.kind;
    if (k === 'block') {
      // complete heart block: the atria keep time, the ventricles beat slowly on their own
      while (this.nextP <= ts + 0.3) {
        this.beats.push({ t: this.nextP, shape: pWave, quiet: true });
        this.nextP += 60 / 82;
      }
    }
    while (this.next <= ts + 0.3) {
      const t = this.next;
      let shape = sinusShape, kind = 'beat';
      if (k === 'block') shape = wideShape;
      else if (k === 'paced') {
        shape = (d) => spike(d) + wideShape(d - 0.012);
        kind = 'paced';
      }
      this.beats.push({ t, shape, kind });
      // the rate drifts toward its target, with a little breathing variation
      this.hr += (this.target - this.hr) * 0.25;
      const hr = k === 'block' ? 34 : this.hr;
      this.next = t + (60 / hr) * (k === 'paced' ? 1 : 1 + Math.sin(t * 1.7) * 0.025);
    }
    if (this.beats.length > 24) this.beats.splice(0, this.beats.length - 24);
  }

  // Write samples up to time `now`; return the beats that landed since the last call.
  update(now) {
    if (!this.t) this.t = now - 0.01;
    if (now - this.t > 2) this.t = now - 2; // after a hidden tab, don't synthesise minutes of signal
    this.schedule(now);
    const out = [];
    const i0 = Math.ceil(this.t * RATE), i1 = Math.floor(now * RATE);
    for (let i = i0; i <= i1; i++) {
      const ts = i / RATE;
      const j = ((i % N) + N) % N;
      this.buf[j] = this.sample(ts);
      // same curve as the iron lung's bellows: a quicker breath in, a slower breath out
      const ph = (((ts % this.breath) + this.breath) % this.breath) / this.breath;
      const k = ph < 0.42 ? ph / 0.42 : 1 - (ph - 0.42) / 0.58;
      this.respBuf[j] = k * k * (3 - 2 * k) * 2 - 1;
    }
    for (const b of this.beats) if (!b.quiet && !b.told && b.t <= now) {
      b.told = true;
      if (now - b.t < 0.5) out.push(b.kind);
    }
    this.t = now;
    return out;
  }

  value(ts, which = this.buf) {
    const i = Math.floor(ts * RATE);
    return which[((i % N) + N) % N];
  }

  // Draw the sweep into the 2D context. band: { x, y (baseline), w, h (half-height for 1 mV) }.
  draw(ctx, band, { color, dur, now, glow = true, resp = 0, respColor = '#f4d35e', width = 2 }) {
    const { x: x0, y: y0, w, h } = band;
    if (w < 4) return;
    const headX = ((now % dur) / dur) * w;
    const gap = Math.max(10, w * 0.035);
    const step = dur / w; // seconds per pixel
    const path = (which, scale, yb) => {
      ctx.beginPath();
      let pen = false;
      for (let x = 0; x <= w; x++) {
        const ahead = x - headX;
        if (ahead > 0 && ahead < gap) {
          pen = false;
          continue;
        }
        // time shown at this column: just behind the head, or one sweep earlier
        const ts = x <= headX ? now - (headX - x) * step : now - (w - x + headX) * step;
        let lo = Infinity, hi = -Infinity, iLo = 0, iHi = 0;
        const a = Math.floor(ts * RATE), b = Math.max(a, Math.floor((ts + step) * RATE) - 1);
        for (let i = a; i <= b; i++) {
          const v = which[((i % N) + N) % N];
          if (v < lo) (lo = v), (iLo = i);
          if (v > hi) (hi = v), (iHi = i);
        }
        const px = x0 + x;
        const first = iLo <= iHi ? lo : hi, second = iLo <= iHi ? hi : lo;
        if (!pen) {
          ctx.moveTo(px, yb - first * scale);
          pen = true;
        } else ctx.lineTo(px, yb - first * scale);
        if (second !== first) ctx.lineTo(px + 0.5, yb - second * scale);
      }
    };
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (resp > 0.01) {
      ctx.globalAlpha = resp;
      path(this.respBuf, h * 0.22, y0 + h * 0.62);
      ctx.strokeStyle = respColor;
      ctx.lineWidth = width * 0.8;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    path(this.buf, h, y0);
    if (glow) {
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.16;
      ctx.lineWidth = width * 4;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
    // the bright write head
    const hv = this.value(now);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x0 + headX, y0 - hv * h, width * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}
