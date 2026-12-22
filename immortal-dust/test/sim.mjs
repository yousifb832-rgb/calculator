// A bot plays whole lives, to check the pace and that no realm is a wall.
// node test/sim.mjs [lives] [accuracy 0..1]
import * as E from '../src/engine.js';
import { Fight, Trib } from '../src/battle.js';
import { REALMS, NODES, PILLS } from '../src/data.js';

const lives = +process.argv[2] || 12, skill = +(process.argv[3] ?? .55);
function seeded(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const order = ['qihai', 'zhongwan', 'shanzhong', 'qihai', 'qihai', 'shanzhong', 'shanzhong', 'jianjing', 'yintang', 'qihai', 'qihai', 'shenting', 'shenting', 'shenting', 'jianjing', 'yunmen', 'jianjing', 'huantiao', 'yintang', 'yintang', 'baihui', 'tiantu'];

function shop(S, rng) {
  for (const id of order) while (S.points > 0 && (S.nodes[id] || 0) < order.filter(x => x === id).length && E.canOpen(S, id) === 'ok') E.openNode(S, id);
  if (S.points > 6) for (const n of NODES) if (E.canOpen(S, n.id) === 'ok') { E.openNode(S, n.id); break; }
  for (const it of [...S.inv]) if (E.worth(it) > E.worth(S.eq[it.slot])) E.equip(S, it.id);
  for (const it of [...S.inv]) E.scrap(S, it.id);
  if (S.demon > 30) E.brew(S, 'calm');
  if (E.isFull(S)) E.brew(S, 'break');
  while (S.stones > E.arrayCost(S) * 1.6) E.upArray(S);
  for (const k in S.eq) { const it = S.eq[k]; if (it && it.plus < 5 && S.stones > E.refineCost(it) * 3) E.refine(S, it.id, rng); }
}
function hunt(S, secs, rng, log) {
  let z = Math.min(S.realm, 7); if (S.eq.sword === null && z > 0) z--;
  let t = 0; const F = new Fight(S, z, E.bossReady(S, z), rng);
  while (t < secs) {
    F.update(.05, true); E.tick(S, .05, rng); t += .05;
    if (F.ring && Math.abs(F.ring.t - F.ring.T) < .03 && !F.ring.seen) { F.ring.seen = 1; const x = rng(); if (x < skill * .7) F.tap(); else if (x > skill + .3) F.ring.t += .5; }
    F.events();
    if (F.over === 'win') { E.spoils(S, z, F.boss, rng); F.heal(F.p.max * .3); t += 1.2; F.spawn(E.bossReady(S, z)); }
    if (F.over === 'lose') { S.injury = Math.max(S.injury, 25); log.deaths[S.realm]++; break; }
  }
  return t;
}
const all = [], tries = REALMS.map(() => 0), grades = [], strikes = [], deaths = REALMS.map(() => 0), tl = REALMS.map(() => 0);
for (let L = 0; L < lives; L++) {
  const rng = seeded(100 + L), S = E.fresh(), log = { deaths }; let t = 0; const marks = [];
  while (S.realm < E.LAST && t < 40 * 3600) {
    shop(S, rng);
    // a minute of breathing, then two of hunting; a real player drifts between the two
    for (let i = 0; i < 24; i++) { for (let k = 0; k < 25; k++) E.tick(S, .1, rng); t += 2.5; const x = rng(); E.breath(S, x < skill ? 'perfect' : x < skill + .3 ? 'good' : 'weak'); if (S.event) E.choose(S, rng() < .5 ? 0 : 1, rng); }
    if (S.realm > 0 || S.stage >= 1) t += hunt(S, S.realm === 0 ? 40 : 60, rng, log);
    E.drain();
    if (E.isFull(S) && S.stab > .8) {
      shop(S, rng); tries[S.realm]++;
      const a = E.attempt(S, rng); t += 8;
      if (a.ok) {
        const T = new Trib(S, rng);
        while (!T.over) { T.update(.02); t += .02; if (T.ring && T.ring.kind !== 'demon' && !T.ring.seen && T.ring.t >= T.ring.T - .01) { T.ring.seen = 1; const x = rng(); if (x < skill) T.tap(); else if (x < skill + .3) { T.ring.t += .17; T.tap(); } } else if (T.ring?.kind === 'demon' && T.ring.t > .4 && !T.ring.seen) { T.ring.seen = 1; if (rng() < .15) T.tap(); } }
        if (T.over === 'win') { grades.push(T.grade); E.tribWon(S, T.grade); marks.push(t); } else { tl[S.realm]++; E.tribLost(S); }
      }
    }
  }
  all.push(marks);
  if (L === 0) console.log('one life ends with', { array: S.array, stones: E.fmt(S.stones), herbs: S.herbs, points: S.points, nodes: Object.values(S.nodes).reduce((a, b) => a + b, 0), chi: E.fmt(E.rates(S).steady), dao: E.daoFor(S), eq: Object.values(S.eq).map(i => i && `${i.name}+${i.plus} g${i.g} r${i.r}`) });
}
const med = a => a.sort((x, y) => x - y)[Math.floor(a.length / 2)];
console.log('realm | minutes in it (median) | tries per life | lost to lightning | hunt deaths');
for (let r = 0; r < 8; r++) console.log(r, REALMS[r].name.padEnd(16), (med(all.filter(m => m[r]).map(m => (m[r] - (m[r - 1] || 0)) / 60)) ?? NaN).toFixed(1), (tries[r] / lives).toFixed(2), (tl[r] / lives).toFixed(2), (deaths[r] / lives).toFixed(1));
console.log('total hours', (med(all.filter(m => m[7]).map(m => m[7])) / 3600)?.toFixed(2), 'finished', all.filter(m => m[7]).length, '/', lives, 'mean grade', (grades.reduce((a, b) => a + b, 0) / grades.length).toFixed(2));
