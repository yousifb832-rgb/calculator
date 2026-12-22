// The rules. No DOM and no clock in here: time comes in as dt, luck comes in as rng,
// and what happened goes out through the bus. test/ plays whole lives on it in Node.
import { REALMS, STAGE4, NODES, ZONES, SLOTS, GRADES, EPITHETS, AFFIXES, RELICS, PILLS, EVENTS } from './data.js';

export const SAVE_V = 1;
export const LAST = 8;                       // the realm index of immortality
export const BAG = 24;
const NODE = Object.fromEntries(NODES.map(n => [n.id, n]));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const bus = [];
export const emit = (type, data) => { bus.push({ type, ...data }); };
export const drain = () => bus.splice(0);

export function fresh(name = 'سالك') {
  return {
    v: SAVE_V, name, realm: 0, stage: 0, chi: 0, stab: 0, demon: 0, insight: 0, focus: 0, idle: 0,
    pending: false, grades: [], points: 0, nodes: {}, stones: 0, herbs: 0, mats: {}, pills: {},
    inv: [], eq: { sword: null, robe: null, ring: null, bell: null }, uid: 1, array: 0,
    kills: ZONES.map(() => 0), bosses: ZONES.map(() => 0), injury: 0, boost: 0,
    dao: 0, lives: 1, meet: 70, event: null, seen: {}, junk: -1,
    stats: { played: 0, breaths: 0, perfect: 0, tries: 0, fails: 0, kills: 0, parries: 0, best: 0 },
    opts: { sound: true, easy: false, calm: false, auto: true },
    last: 0,
  };
}

// ---------- derived numbers ----------
export const power = (r, s) => 5 ** r * (1 + s * (r === 0 ? .15 : .4));
export const stoneScale = r => 4 ** Math.min(r, 7);

export function sums(S) {
  const t = { chi: 0, breath: 0, auto: 0, win: 0, chance: 0, grade: 0, atk: 0, crit: 0, critd: 0, cdr: 0, twin: 0, hp: 0, def: 0,
    heart: 0, guts: 0, stab: 0, steal: 0, mend: 0, keep: 0, stone: 0, spd: 0, herb: 0, luck: 0, trib: 0, fatk: 0, fhp: 0 };
  for (const id in S.nodes) for (const k in NODE[id]?.fx) t[k] += NODE[id].fx[k] * S.nodes[id];
  for (const k in S.eq) {
    const it = S.eq[k]; if (!it) continue;
    const m = mainStat(it); t[m.key] += m.val;
    for (const [a, v] of it.aff) t[a] += v;
  }
  return t;
}

export function mainStat(it) {
  const up = 1 + .1 * it.plus, g = it.g;
  if (it.slot === 'sword') return { key: 'fatk', val: 6 * 5 ** it.r * [1, 1.5, 2.2, 3.2, 4.6][g] * up, label: 'هجوم' };
  if (it.slot === 'robe') return { key: 'fhp', val: 60 * 5 ** it.r * [1, 1.5, 2.2, 3.2, 4.6][g] * up, label: 'حياة' };
  if (it.slot === 'ring') return { key: 'chi', val: ([8, 14, 22, 32, 45][g] + 2 * it.r) * up, label: '% تشي' };
  return { key: 'def', val: ([4, 6, 8, 11, 15][g]) * up, label: '% تخفيف ضرر' };
}

const RATE = [1, 6, 42, 300, 2200, 17000, 135000, 1.1e6, 1e7];
export function rates(S, t = sums(S)) {
  const r = S.realm, layer = 1 + S.stage * (r === 0 ? .12 : .35);
  const grades = 1 + S.grades.reduce((a, g) => a + g * .03, 0);
  const focus = 1 + S.focus * .08;
  const steady = RATE[r] * layer * (1 + t.chi / 100) * (1 + S.array * .1) * grades * (1 + S.dao * .25);
  const now = steady * focus * (S.boost > 0 ? 2 : 1) * (S.injury > 0 ? .5 : 1);
  return { steady, now, focus, grades };
}
// Seconds of bare production a layer asks for.
const NEED = [[14, 18, 22, 26, 30, 36, 42, 48, 56], 330, 1150, 3000, 7000, 14500, 30000, 56000];
export function need(S, r = S.realm, s = S.stage) {
  if (r >= LAST) return Infinity;
  const layer = 1 + s * (r === 0 ? .12 : .35);
  return RATE[r] * layer * (r === 0 ? NEED[0][s] : NEED[r] * (1 + s * .22));
}
export const atPeak = S => S.realm < LAST && S.stage === REALMS[S.realm].stages - 1;
export const isFull = S => atPeak(S) && S.chi >= need(S);
export const stageName = (r, s) => r === 0 ? `الطبقة ${s + 1} من 9` : r >= LAST ? 'بلا طبقات' : STAGE4[s];

export function fighter(S, t = sums(S)) {
  const p = power(Math.min(S.realm, 8), S.stage), d = 1 + S.dao * .1;
  return {
    hp: (100 * p + t.fhp) * (1 + t.hp / 100) * d,
    atk: (10 * p + t.fatk) * (1 + t.atk / 100) * d,
    int: 1.1 / (1 + t.spd / 100 + (S.realm >= 6 ? .25 : 0)),
    crit: 5 + t.crit, critd: 150 + t.critd, def: Math.min(60, t.def), steal: t.steal, twin: t.twin,
    cdr: Math.min(50, t.cdr), guts: t.guts > 0, win: 1 + t.win / 100, trib: Math.min(60, t.trib),
  };
}

// ---------- cultivation ----------
export function addChi(S, amount) {
  if (S.realm >= LAST) { S.chi += amount; return; }
  S.chi += amount;
  for (;;) {
    const n = need(S);
    if (S.chi < n) return;
    if (atPeak(S)) { S.chi = n; if (!S.seen.full) { S.seen.full = 1; emit('elder', { key: 'full' }); } return; }
    S.chi -= n; S.stage++; S.points++;
    emit('stage', { realm: S.realm, stage: S.stage });
  }
}

export function tick(S, dt, rng = Math.random) {
  const t = sums(S);
  S.stats.played += dt;
  addChi(S, rates(S, t).now * dt);
  if (isFull(S)) S.stab = Math.min(1, S.stab + dt / 100 * (1 + t.stab / 100));
  const mend = 1 + t.mend / 100;
  if (S.injury > 0) S.injury = Math.max(0, S.injury - dt * mend);
  if (S.boost > 0) S.boost = Math.max(0, S.boost - dt);
  S.demon = Math.max(0, S.demon - dt * .015);
  S.idle += dt;
  if (S.idle > 9 && S.focus > 0) { S.focus--; S.idle = 6; }
  if (t.auto || S.realm >= 3) { S.selfBreath = (S.selfBreath || 0) + dt; if (S.selfBreath > 5) { S.selfBreath = 0; emit('selfbreath', { gain: breath(S, 'auto', t) }); } }
  if (!S.event && S.realm < LAST && (S.realm > 0 || S.stage > 2)) {
    S.meet -= dt;
    if (S.meet <= 0) {
      S.meet = 130 + rng() * 110;
      let i = Math.floor(rng() * EVENTS.length);
      if (i === S.lastEvent) i = (i + 1) % EVENTS.length;
      S.lastEvent = i; S.event = { i }; emit('meet', { i });
    }
  }
}

// kind: perfect | good | weak | auto. Returns the chi gained.
export function breath(S, kind, t = sums(S)) {
  const sec = { perfect: 5, good: 2.4, weak: .7, auto: 2 }[kind];
  const gain = rates(S, t).now * sec * (kind === 'auto' ? 1 : 1 + t.breath / 100);
  if (kind !== 'auto') {
    S.stats.breaths++; S.idle = 0;
    if (kind === 'perfect') { S.stats.perfect++; S.focus = Math.min(10, S.focus + 1); if (isFull(S)) S.stab = Math.min(1, S.stab + .03 * (1 + t.stab / 100)); }
    else if (kind === 'weak') S.focus = Math.max(0, S.focus - 2);
  }
  addChi(S, gain);
  return gain;
}

export function away(S, seconds) {
  const cap = (S.realm >= 5 ? 24 : 10) * 3600, sec = Math.min(seconds, cap), eff = S.realm >= 3 ? 1 : .5;
  const from = [S.realm, S.stage], before = S.points;
  S.focus = 0;
  let got = 0;
  for (let i = 0; i < 200; i++) { const g = rates(S).steady * eff * sec / 200; got += g; addChi(S, g); }
  if (isFull(S)) S.stab = Math.min(1, S.stab + sec / 1500);
  S.injury = Math.max(0, S.injury - sec); S.boost = Math.max(0, S.boost - sec); S.demon = Math.max(0, S.demon - sec * .015);
  drain();
  return { sec, capped: seconds > cap, chi: got, stages: S.points - before, from, eff };
}

// ---------- breakthrough ----------
export function chance(S, t = sums(S)) {
  const parts = [{ label: 'صعوبة الحاجز', v: REALMS[S.realm]?.base ?? 0 }];
  const add = (label, v, hint) => parts.push({ label, v, hint });
  add('توطيد الأساس', S.stab * 15, 'ابقَ عند الذروة بعد الامتلاء، أو تنفّس بإتقان');
  if (t.chance) add('المسارات والكنوز', t.chance);
  add('حبّة كسر الحاجز', S.pills.break ? 12 : 0, 'تُصنع في المرجل');
  add('مادة الزعيم', S.mats[S.realm] ? 10 : 0, `اهزم زعيم ${ZONES[Math.min(S.realm, 7)].name}`);
  if (S.insight) add('دروس الفشل', S.insight);
  if (S.demon >= 1) add('شيطان القلب', -S.demon * .25);
  const total = clamp(parts.reduce((a, p) => a + p.v, 0), 3, 98);
  return { total, parts };
}

export function attempt(S, rng = Math.random) {
  if (!isFull(S) || S.pending) return null;
  const t = sums(S), c = chance(S, t).total, roll = rng() * 100, ok = roll < c;
  S.stats.tries++;
  if (S.pills.break) S.pills.break--;
  delete S.mats[S.realm];
  if (ok) { S.pending = true; return { ok, chance: c, roll }; }
  S.stats.fails++;
  const lost = S.chi * (t.keep ? .2 : .4), deviate = rng() < .2;
  S.chi -= lost; S.stab = 0; S.insight = Math.min(30, S.insight + 6); S.focus = 0;
  addDemon(S, deviate ? 24 : 13, t); S.injury = Math.max(S.injury, 45);
  return { ok, chance: c, roll, lost, deviate };
}
export function addDemon(S, v, t = sums(S)) {
  S.demon = clamp(S.demon + (v > 0 ? v * (1 - Math.min(80, t.heart) / 100) : v), 0, 100);
  if (S.demon > 45 && !S.seen.demon) { S.seen.demon = 1; emit('elder', { key: 'demon' }); }
}

export function tribLost(S) {
  const t = sums(S), lost = S.chi * (t.keep ? .25 : .5);
  S.pending = false; S.chi -= lost; S.stab = 0; S.insight = Math.min(30, S.insight + 8); S.injury = Math.max(S.injury, 60);
  addDemon(S, 8, t);
  return { lost };
}
export function tribWon(S, grade) {
  S.pending = false;
  S.grades[S.realm] = grade; S.stats.best = Math.max(S.stats.best, grade);
  S.realm++; S.stage = 0; S.chi = 0; S.stab = 0; S.insight = 0; S.points += 3 + (grade >= 8 ? 1 : 0);
  S.demon = Math.max(0, S.demon - 30); S.injury = 0; S.seen.full = S.seen.full ? 1 : 0;
  emit('realm', { realm: S.realm, grade });
}

export const daoFor = S => 1 + Math.floor(S.grades.reduce((a, g) => a + g, 0) / 18) + (S.realm >= LAST ? 2 : 0);
export function reborn(S) {
  const n = fresh(S.name);
  Object.assign(n, { dao: S.dao + daoFor(S), lives: S.lives + 1, opts: S.opts, stats: S.stats, seen: S.seen });
  return n;
}

// ---------- meridians ----------
export function canOpen(S, id) {
  const n = NODE[id], have = S.nodes[id] || 0;
  if (have >= n.max) return 'max';
  if (n.from && !S.nodes[n.from]) return 'locked';
  if (n.max === 1 && n.from && S.nodes[n.from] < NODE[n.from].max) return 'parent';
  return S.points > 0 ? 'ok' : 'points';
}
export function openNode(S, id) {
  if (canOpen(S, id) !== 'ok') return false;
  S.points--; S.nodes[id] = (S.nodes[id] || 0) + 1; return true;
}
export const respecCost = S => Math.round(40 * stoneScale(S.realm));
export function respec(S) {
  const c = respecCost(S), back = Object.values(S.nodes).reduce((a, b) => a + b, 0);
  if (S.stones < c || !back) return false;
  S.stones -= c; S.points += back; S.nodes = {}; return true;
}

// ---------- treasures ----------
const WEIGHT = [60, 27, 9.5, 3, .5];
export function rollItem(S, r, rng = Math.random, bonus = 0, min = 0) {
  const luck = 1 + (sums(S).luck / 100) + bonus;
  const top = r < 2 ? 2 : r < 4 ? 3 : 4, w = WEIGHT.map((x, i) => i < min || i > top ? 0 : x * luck ** (i * .6));
  let x = rng() * w.reduce((a, b) => a + b, 0), g = 0;
  while (g < 4 && (x -= w[g]) > 0) g++;
  const slot = Object.keys(SLOTS)[Math.floor(rng() * 4)], pool = Object.keys(AFFIXES), aff = [];
  for (let i = 0; i < g; i++) {
    const k = pool.splice(Math.floor(rng() * pool.length), 1)[0], [lo, hi] = AFFIXES[k][1];
    aff.push([k, Math.round((lo + rng() * (hi - lo)) * (1 + g * .12) * 10) / 10]);
  }
  return { id: S.uid++, slot, g, r, plus: 0, aff, name: `${SLOTS[slot].noun} ${EPITHETS[Math.floor(rng() * EPITHETS.length)]}` };
}
export function relic(S, key, r) {
  const d = RELICS[key];
  return { id: S.uid++, slot: d.slot, g: 4, r, plus: 0, aff: Object.entries(d.aff), name: d.name, relic: key };
}
export const scrapValue = it => Math.round(9 * stoneScale(it.r) * [1, 2, 4, 9, 20][it.g] * (1 + it.plus * .25));
export function gain(S, it) {
  if (it.g <= S.junk && !it.relic) { S.stones += scrapValue(it); emit('scrap', { it }); return false; }
  if (S.inv.length >= BAG) {
    const worst = S.inv.filter(x => !x.relic).sort((a, b) => scrapValue(a) - scrapValue(b))[0];
    if (!it.relic && (!worst || scrapValue(worst) >= scrapValue(it))) { S.stones += scrapValue(it); emit('scrap', { it }); return false; }
    if (worst) scrap(S, worst.id);
  }
  S.inv.push(it); emit('item', { it }); return true;
}
export function equip(S, id) {
  const i = S.inv.findIndex(x => x.id === id); if (i < 0) return false;
  const it = S.inv[i], old = S.eq[it.slot];
  S.inv.splice(i, 1); if (old) S.inv.splice(i, 0, old); S.eq[it.slot] = it; return true;
}
export function takeOff(S, slot) {
  if (!S.eq[slot] || S.inv.length >= BAG) return false;
  S.inv.push(S.eq[slot]); S.eq[slot] = null; return true;
}
export function scrap(S, id) {
  const i = S.inv.findIndex(x => x.id === id); if (i < 0) return 0;
  const v = scrapValue(S.inv[i]); S.inv.splice(i, 1); S.stones += v; return v;
}
export const find = (S, id) => S.inv.find(x => x.id === id) || Object.values(S.eq).find(x => x && x.id === id);
export const refineCost = it => Math.round(14 * stoneScale(it.r) * (it.plus + 1) * [1, 1.3, 1.7, 2.3, 3][it.g]);
export const refineOdds = it => [100, 95, 88, 78, 68, 58, 48, 38, 28][it.plus] ?? 0;
export function refine(S, id, rng = Math.random) {
  const it = find(S, id); if (!it || it.plus >= 9 || S.stones < refineCost(it)) return null;
  S.stones -= refineCost(it);
  if (rng() * 100 < refineOdds(it)) { it.plus++; return 'ok'; }
  if (it.plus >= 5) { it.plus--; return 'drop'; }
  return 'fail';
}
// A rough worth, only for the "better than yours" arrow.
export function worth(it) {
  if (!it) return 0;
  const W = { atk: 1, hp: .8, chi: 1.6, crit: 2, critd: .5, stone: .4, luck: .35, heart: .5, trib: .7, win: .9, chance: 4, spd: 1.4 };
  const m = mainStat(it), base = m.key === 'fatk' || m.key === 'fhp' ? 100 * Math.log2(1 + m.val) : m.val * 8;
  return base + it.aff.reduce((a, [k, v]) => a + v * W[k], 0);
}

// ---------- stones and herbs ----------
export const arrayCost = S => Math.round(16 * 1.42 ** S.array);
export function upArray(S) { const c = arrayCost(S); if (S.stones < c) return false; S.stones -= c; S.array++; return true; }
export const pillCost = (S, p) => ({ herbs: p.herbs, stones: Math.round(p.stones * stoneScale(S.realm)) });
export function brew(S, id) {
  const p = PILLS.find(x => x.id === id), c = pillCost(S, p);
  if (S.herbs < c.herbs || S.stones < c.stones) return false;
  if (p.max && (S.pills[id] || 0) >= p.max) return false;
  if (id === 'calm' && S.demon < 1) return false;
  if (id === 'mend' && S.injury <= 0) return false;
  S.herbs -= c.herbs; S.stones -= c.stones;
  if (id === 'calm') S.demon = Math.max(0, S.demon - 35);
  else if (id === 'chi') S.boost += 180;
  else if (id === 'mend') S.injury = 0;
  else S.pills[id] = (S.pills[id] || 0) + 1;
  return true;
}

// ---------- the wild ----------
export const zoneOpen = (S, z) => z <= S.realm && z < ZONES.length;
export const BOSS_AT = 10;
export const bossReady = (S, z) => S.kills[z] >= BOSS_AT;
export function spoils(S, z, boss, rng = Math.random) {
  const t = sums(S), k = stoneScale(z), dbl = S.realm >= 5 ? 2 : 1, out = { items: [] };
  out.stones = Math.round(4 * k * (.8 + rng() * .5) * (boss ? 14 : 1) * (1 + t.stone / 100) * dbl);
  out.herbs = Math.round((boss ? 6 : rng() < .5 ? 1 + Math.floor(rng() * 2) : 0) * (1 + t.herb / 100) * dbl);
  S.stones += out.stones; S.herbs += out.herbs; S.stats.kills++;
  if (boss) {
    const first = !S.bosses[z];
    S.bosses[z]++; S.kills[z] = 0; S.mats[z] = 1; out.mat = true;
    if (first) { S.points++; out.point = true; out.items.push(relic(S, ZONES[z].relic, z)); }
    else out.items.push(rollItem(S, z, rng, .6, 1));
  } else {
    S.kills[z]++;
    if (rng() < .2) out.items.push(rollItem(S, z, rng));
  }
  out.items.forEach(it => gain(S, it));
  return out;
}

// ---------- chance meetings ----------
export function choose(S, c, rng = Math.random) {
  if (!S.event) return null;
  const k = stoneScale(S.realm), [text, fx] = EVENTS[S.event.i].c[c][1](rng(), k), got = [];
  S.event = null;
  if (fx.stones) { const v = fx.stones < 0 ? -Math.min(S.stones, -fx.stones) : fx.stones; S.stones += v; got.push(['stones', v]); }
  if (fx.herbs) { S.herbs += fx.herbs; got.push(['herbs', fx.herbs]); }
  if (fx.points) { S.points += fx.points; got.push(['points', fx.points]); }
  if (fx.demon) { addDemon(S, fx.demon); got.push(['demon', fx.demon]); }
  if (fx.injury) { S.injury = Math.max(0, S.injury + fx.injury); got.push(['injury', fx.injury]); }
  if (fx.boost) { S.boost += fx.boost; got.push(['boost', fx.boost]); }
  if (fx.stab) { S.stab = Math.min(1, S.stab + fx.stab); got.push(['stab', fx.stab]); }
  if (fx.chi) { const g = rates(S).steady * fx.chi; addChi(S, g); got.push(['chi', g]); }
  if (fx.item) { const it = rollItem(S, S.realm, rng, fx.item, 1); gain(S, it); got.push(['item', it]); }
  return { text, got };
}

// ---------- saves ----------
const num = (v, d, lo = 0, hi = 1e300) => typeof v === 'number' && Number.isFinite(v) ? clamp(v, lo, hi) : d;
const goodItem = it => it && SLOTS[it.slot] && GRADES[it.g] && Array.isArray(it.aff);
function cleanItem(it) {
  if (!goodItem(it)) return null;
  return { id: num(it.id, 0), slot: it.slot, g: it.g, r: num(it.r, 0, 0, 8), plus: num(it.plus, 0, 0, 9),
    aff: it.aff.filter(a => Array.isArray(a) && AFFIXES[a[0]]).map(a => [a[0], num(a[1], 1, 0, 200)]),
    name: String(it.name || '').replace(/[<>&"]/g, '').slice(0, 60), ...(RELICS[it.relic] ? { relic: it.relic } : {}) };
}
// Reads any object into a state the game can run on: unknown or broken fields fall back.
export function revive(o) {
  if (!o || typeof o !== 'object' || !('realm' in o)) return null;
  const S = fresh(String(o.name || 'سالك').replace(/[<>&"]/g, '').slice(0, 18));
  S.realm = Math.floor(num(o.realm, 0, 0, LAST));
  S.stage = Math.floor(num(o.stage, 0, 0, REALMS[S.realm].stages - 1));
  for (const k of ['chi', 'stones', 'herbs', 'injury', 'boost', 'last', 'focus', 'lives', 'dao', 'uid', 'array', 'points']) S[k] = num(o[k], S[k]);
  S.stab = num(o.stab, 0, 0, 1); S.demon = num(o.demon, 0, 0, 100); S.insight = num(o.insight, 0, 0, 30); S.meet = num(o.meet, 60, 0, 600);
  S.focus = Math.min(10, S.focus); S.junk = num(o.junk, -1, -1, 2);
  S.grades = (Array.isArray(o.grades) ? o.grades : []).slice(0, S.realm).map(g => num(g, 1, 1, 9));
  for (const n of NODES) { const v = Math.floor(num(o.nodes?.[n.id], 0, 0, n.max)); if (v) S.nodes[n.id] = v; }
  S.kills = S.kills.map((_, i) => num(o.kills?.[i], 0)); S.bosses = S.bosses.map((_, i) => num(o.bosses?.[i], 0));
  for (const i in o.mats || {}) if (ZONES[i] && o.mats[i]) S.mats[i] = 1;
  for (const p of PILLS) { const v = num(o.pills?.[p.id], 0, 0, p.max || 99); if (v) S.pills[p.id] = v; }
  S.inv = (Array.isArray(o.inv) ? o.inv : []).map(cleanItem).filter(Boolean).slice(0, BAG);
  for (const k in S.eq) { const it = cleanItem(o.eq?.[k]); if (it && it.slot === k) S.eq[k] = it; }
  S.uid = Math.max(S.uid, 1, ...S.inv.map(i => i.id + 1), ...Object.values(S.eq).map(i => i ? i.id + 1 : 0));
  for (const k in S.stats) S.stats[k] = num(o.stats?.[k], 0);
  for (const k in S.opts) if (typeof o.opts?.[k] === 'boolean') S.opts[k] = o.opts[k];
  for (const k in o.seen || {}) if (/^\w{1,20}$/.test(k)) S.seen[k] = o.seen[k] ? 1 : 0;
  if (o.event && EVENTS[o.event.i]) S.event = { i: o.event.i };
  S.pending = !!o.pending && atPeak(S);
  if (S.pending) S.chi = need(S);
  return S;
}
const b64 = { to: s => btoa(String.fromCharCode(...new TextEncoder().encode(s))), from: s => new TextDecoder().decode(Uint8Array.from(atob(s), c => c.charCodeAt(0))) };
export const toCode = S => 'DUST1.' + b64.to(JSON.stringify(S));
export function fromCode(c) { try { const m = String(c).trim().match(/^DUST1\.([A-Za-z0-9+/=\s]+)$/); return m ? revive(JSON.parse(b64.from(m[1].replace(/\s/g, '')))) : null; } catch { return null; } }

const UNITS = ['', ' ألف', ' مليون', ' مليار', ' تريليون', ' كوادريليون'];
export function fmt(n) {
  if (!Number.isFinite(n)) return '∞';
  const s = n < 0 ? '−' : ''; n = Math.abs(n);
  if (n < 10 && n % 1) return s + (Math.round(n * 10) / 10);
  if (n < 1000) return s + Math.round(n);
  let u = 0; while (n >= 999.5 && u < UNITS.length - 1) { n /= 1000; u++; }
  if (n >= 1e4) return s + n.toExponential(1) + UNITS[u];
  return s + (n < 10 ? n.toFixed(2) : n < 100 ? n.toFixed(1) : Math.round(n)) + UNITS[u];
}
export function clock(sec) {
  sec = Math.max(0, Math.round(sec));
  const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
}
