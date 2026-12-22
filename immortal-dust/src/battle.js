// Everything that is about timing a ring: breathing, fighting, and heaven's lightning.
import { ZONES, TECHS, REALMS, WHISPERS } from './data.js';
import { fighter, power, sums } from './engine.js';

export const PERFECT = .11, GOOD = .25;      // seconds either side of the exact moment
const slack = S => S.opts.easy ? 1.6 : 1;

// Hold to breathe in, let go when the ring meets the gold line.
export class Breath {
  constructor() { this.t = 0; this.on = false; this.T = 1.7; }
  start() { this.on = true; this.t = 0; }
  update(dt) { if (this.on) { this.t += dt; if (this.t > this.T + .75) return this.stop(1); } return null; }
  stop(win) {
    if (!this.on) return null;
    this.on = false;
    const off = Math.abs(this.t - this.T);
    if (this.t < .12) return 'weak';
    return off <= (PERFECT + .03) * win ? 'perfect' : off <= (GOOD + .07) * win ? 'good' : 'weak';
  }
  get win() { return 1; }
}
export const breathWin = S => (1 + sums(S).win / 100) * slack(S);

export class Fight {
  constructor(S, z, boss, rng = Math.random) {
    this.S = S; this.z = z; this.rng = rng; this.ev = []; this.over = null; this.time = 0;
    const f = fighter(S);
    this.p = { ...f, max: f.hp, next: .6, shield: 0, shieldT: 0, guts: f.guts };
    this.win = f.win * slack(S); this.cd = TECHS.map(() => 1.5); this.queue = [];
    this.spawn(boss);
  }
  spawn(boss) {
    const Z = ZONES[this.z], i = Math.floor(this.rng() * 3), [name, cloud, size, color] = boss ? Z.boss : Z.foes[i];
    const k = 5 ** this.z * (1 + .22 * this.z), hp = 60 * k * (boss ? 9 : 1 + .3 * i);
    this.boss = boss;
    this.e = { name, cloud, size, color, hp, max: hp, atk: 6 * 5 ** this.z * (1 + .4 * this.z) * (boss ? 1.7 : 1 + .2 * i), int: boss ? 1.45 : 1.75, next: 1.6, n: 0, stun: 0 };
    this.ring = null; this.over = null;
    this.ev.push({ t: 'spawn' });
  }
  // Fresh numbers after gear or meridians change mid-hunt.
  refresh() {
    const f = fighter(this.S), k = this.p.hp / this.p.max, keep = this.p;
    this.p = { ...f, max: f.hp, hp: f.hp * k, next: keep.next, shield: keep.shield, shieldT: keep.shieldT, guts: keep.guts && f.guts };
    this.win = f.win * slack(this.S);
  }
  hit(mult, tag) {
    if (this.over) return;
    const crit = this.rng() * 100 < this.p.crit, d = this.p.atk * mult * (.9 + this.rng() * .2) * (crit ? this.p.critd / 100 : 1);
    this.e.hp -= d; if (this.p.steal) this.heal(d * this.p.steal / 100);
    this.ev.push({ t: 'hit', d, crit, tag });
    if (this.e.hp <= 0) { this.e.hp = 0; this.over = 'win'; this.ring = null; this.queue.length = 0; this.ev.push({ t: 'win' }); }
  }
  heal(v) { this.p.hp = Math.min(this.p.max, this.p.hp + v); }
  hurt(d, tag) {
    if (this.over) return;
    d *= 1 - this.p.def / 100;
    if (this.p.shield > 0) { const a = Math.min(d, this.p.shield); this.p.shield -= a; d -= a; if (d <= 0) { this.ev.push({ t: 'shield' }); return; } }
    this.p.hp -= d; this.ev.push({ t: 'hurt', d, tag });
    if (this.p.hp <= 0) {
      if (this.p.guts) { this.p.guts = false; this.p.hp = this.p.max * .25; this.ev.push({ t: 'guts' }); return; }
      this.p.hp = 0; this.over = 'lose'; this.ring = null; this.queue.length = 0; this.ev.push({ t: 'lose' });
    }
  }
  update(dt, auto) {
    if (this.over) return;
    this.time += dt;
    const { p, e } = this;
    for (let i = 0; i < 4; i++) this.cd[i] = Math.max(0, this.cd[i] - dt);
    if (p.shieldT > 0 && (p.shieldT -= dt) <= 0) p.shield = 0;
    for (const q of this.queue) q.in -= dt;
    while (this.queue.length && this.queue[0].in <= 0) { const q = this.queue.shift(); this.hit(q.m, q.tag); if (this.over) return; }
    if ((p.next -= dt) <= 0) { p.next += p.int; this.hit(1); if (this.over) return; if (this.rng() * 100 < p.twin) this.queue.unshift({ in: .12, m: 1, tag: 'twin' }); }
    if (auto) for (let i = 3; i >= 0; i--) if (this.ready(i) && (i !== 1 || p.hp < p.max * .75) && this.time > (this.next || 1)) { this.cast(i); this.next = this.time + 1.1; break; }
    if (e.stun > 0) { e.stun -= dt; return; }
    if (this.ring) {
      this.ring.t += dt;
      if (this.ring.t > this.ring.T + GOOD * this.win) { this.ring = null; this.hurt(e.atk * 3, 'heavy'); }
      return;
    }
    if ((e.next -= dt) <= 0) {
      e.next = e.int; e.n++;
      if (e.n % (this.boss ? 3 : 4) === 0) { this.ring = { t: 0, T: this.boss ? 1.05 : 1.25, kind: 'gold' }; this.ev.push({ t: 'charge' }); }
      else this.hurt(e.atk * (.85 + this.rng() * .3));
    }
  }
  tap() {
    if (!this.ring || this.over) return null;
    const off = this.ring.T - this.ring.t, a = Math.abs(off);
    if (off > GOOD * this.win * 1.9) return null;           // far too soon: ignored, not punished
    this.ring = null;
    if (a <= PERFECT * this.win) { this.e.stun = 1.3; this.ev.push({ t: 'parry', kind: 'perfect' }); this.hit(2.5, 'parry'); return 'perfect'; }
    if (a <= GOOD * this.win) { this.ev.push({ t: 'parry', kind: 'good' }); this.hurt(this.e.atk * .9); return 'good'; }
    this.hurt(this.e.atk * 3, 'heavy'); return 'miss';
  }
  ready(i) { return !this.over && this.S.realm >= TECHS[i].realm && this.cd[i] <= 0; }
  cast(i) {
    if (!this.ready(i)) return false;
    this.cd[i] = TECHS[i].cd * (1 - this.p.cdr / 100);
    this.ev.push({ t: 'cast', i });
    if (i === 0) this.queue.push({ in: .18, m: 3, tag: 'tech' });
    if (i === 1) { this.p.shield = this.p.max * .35; this.p.shieldT = 6; }
    if (i === 2) for (let k = 0; k < 9; k++) this.queue.push({ in: .25 + k * .09, m: .8, tag: 'sword' });
    if (i === 3) this.queue.push({ in: .8, m: 15, tag: 'palm' });
    this.queue.sort((a, b) => a.in - b.in);
    return true;
  }
  events() { return this.ev.splice(0); }
}

export class Trib {
  constructor(S, rng = Math.random) {
    this.S = S; this.rng = rng; this.ev = []; this.hp = 100; this.over = null; this.score = 0; this.done = 0; this.combo = 0;
    const f = fighter(S), r = S.realm, expect = 100 * power(r, r === 0 ? 8 : 3) * (1.45 + r * .3);
    this.win = f.win * slack(S); this.guts = f.guts;
    this.dmg = 30 * Math.min(1.5, Math.max(.62, expect / f.hp)) * (1 - f.trib / 100);
    this.n = REALMS[r].strikes; this.list = [];
    for (let i = 0; i < this.n; i++) {
      const last = i === this.n - 1;
      let kind = 'gold';
      if (!last && i > 0 && r >= 1 && rng() < (r === 1 ? .22 : .28) && this.list[i - 1].kind !== 'demon') kind = 'demon';
      const T = (1.55 - r * .075) * (last ? .9 : .92 + rng() * .22), gap = i === 0 ? 1.4 : r >= 2 && rng() < .32 ? .38 : .75 + rng() * .55;
      this.list.push({ kind, T, gap, last });
    }
    if (r === 1 && !this.list.some(s => s.kind === 'demon')) this.list[2].kind = 'demon';
    this.i = 0; this.wait = this.list[0].gap; this.ring = null;
  }
  update(dt) {
    if (this.over) return;
    if (this.ring) {
      this.ring.t += dt;
      const R = this.ring;
      if (R.kind === 'demon') { if (R.t > R.T + .12) this.resolve('resist'); }
      else if (R.t > R.T + GOOD * this.win) this.resolve('miss');
      return;
    }
    if ((this.wait -= dt) <= 0) {
      const s = this.list[this.i];
      this.ring = { ...s, t: 0, whisper: s.kind === 'demon' ? WHISPERS[Math.floor(this.rng() * WHISPERS.length)] : '' };
      this.ev.push({ t: 'ring', kind: s.kind, last: s.last });
    }
  }
  tap() {
    const R = this.ring; if (!R || this.over) return null;
    if (R.kind === 'demon') { if (R.t < .22) return null; return this.resolve('fooled'); }
    const off = R.T - R.t, a = Math.abs(off);
    if (off > GOOD * this.win * 2.2) return null;
    return this.resolve(a <= PERFECT * this.win ? 'perfect' : a <= GOOD * this.win ? 'good' : 'miss');
  }
  resolve(kind) {
    const R = this.ring; this.ring = null;
    let d = { perfect: 0, resist: 0, good: .32, miss: 1, fooled: .9 }[kind] * this.dmg * (R.last ? 1.35 : 1);
    if (kind === 'miss' && this.S.pills.talis) { this.S.pills.talis--; kind = 'talis'; d = 0; }
    this.score += { perfect: 1, resist: 1, good: .6, talis: .4, miss: 0, fooled: 0 }[kind];
    this.combo = kind === 'perfect' || kind === 'resist' ? this.combo + 1 : 0;
    this.done++; this.hp -= d;
    if (kind === 'perfect') this.hp = Math.min(100, this.hp + 3);
    if (this.hp <= 0 && this.guts) { this.guts = false; this.hp = 25; this.ev.push({ t: 'guts' }); }
    this.ev.push({ t: 'strike', kind, d, last: R.last });
    if (this.hp <= 0) { this.hp = 0; this.over = 'lose'; this.ev.push({ t: 'lose' }); return kind; }
    if (++this.i >= this.n) { this.over = 'win'; this.ev.push({ t: 'win' }); return kind; }
    this.wait = this.list[this.i].gap;
    return kind;
  }
  get grade() {
    const g = Math.round(1 + 8 * (.78 * this.score / this.n + .22 * this.hp / 100));
    return Math.min(9, g + (sums(this.S).grade ? 1 : 0));
  }
  events() { return this.ev.splice(0); }
}
