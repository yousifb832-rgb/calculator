// Web Audio: one looping ambient bed through a low-pass filter, plus one-shot effects.
export class Sound {
  constructor() {
    this.ctx = null;
    this.buffers = {};
    this.enabled = false;
    this.ambient = null;
    this.lastPlayed = {};
  }

  ensure() {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    const ctx = (this.ctx = new AC());
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(ctx.destination);
    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = 14000;
    this.filter.Q.value = 0.4;
    this.ambGain = ctx.createGain();
    this.ambGain.gain.value = 0.55;
    this.filter.connect(this.ambGain).connect(this.master);
    return ctx;
  }

  async add(name, bytes) {
    const ctx = this.ensure();
    if (!ctx) return;
    try {
      this.buffers[name] = await new Promise((ok, fail) => ctx.decodeAudioData(bytes.slice(0), ok, fail));
      if (name === 'ambient' && this.enabled) this.startAmbient();
    } catch {
      /* an undecodable file just stays silent */
    }
  }

  // Call from a click handler: browsers only allow audio to start after a gesture.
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
      this.startAmbient();
      this.master.gain.linearRampToValueAtTime(0.9, now + 1.2);
    } else {
      this.master.gain.linearRampToValueAtTime(0, now + 0.4);
    }
    return true;
  }

  startAmbient() {
    if (this.ambient || !this.buffers.ambient || !this.ctx) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffers.ambient;
    src.loop = true;
    src.loopStart = 0.05;
    src.loopEnd = src.buffer.duration - 0.05;
    src.connect(this.filter);
    src.start(0, 0.05);
    this.ambient = src;
  }

  play(name, { gain = 1, rate = 1, gap = 0.25, delay = 0 } = {}) {
    if (!this.enabled || !this.ctx || !this.buffers[name]) return;
    const now = this.ctx.currentTime;
    if (now - (this.lastPlayed[name] || -9) < gap) return;
    this.lastPlayed[name] = now;
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffers[name];
    src.playbackRate.value = rate;
    const g = this.ctx.createGain();
    g.gain.value = gain;
    src.connect(g).connect(this.master);
    src.start(now + delay);
  }

  cutoff(hz) {
    if (!this.ctx) return;
    this.filter.frequency.setTargetAtTime(hz, this.ctx.currentTime, 0.6);
  }

  // Go quiet while the tab is hidden; pick up again when it comes back.
  hide(hidden) {
    if (!this.ctx) return;
    if (hidden) this.ctx.suspend().catch(() => {});
    else if (this.enabled) this.ctx.resume().catch(() => {});
  }
}
