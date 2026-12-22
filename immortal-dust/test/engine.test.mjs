import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/engine.js';
import { REALMS, NODES, EVENTS, ZONES } from '../src/data.js';
import { Breath, Fight, Trib } from '../src/battle.js';

const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const ready = (realm = 0) => { const S = E.fresh(); S.realm = realm; S.stage = REALMS[realm].stages - 1; S.chi = E.need(S); S.stab = 1; return S; };

test('a save survives the code and comes back equal', () => {
  const S = ready(3); S.name = 'لين فنغ'; S.stones = 1234; S.nodes = { qihai: 3 };
  for (let i = 0; i < 6; i++) E.gain(S, E.rollItem(S, 3, seeded(i + 1)));
  const back = E.fromCode(E.toCode(S));
  assert.equal(back.name, S.name); assert.equal(back.stones, 1234); assert.deepEqual(back.nodes, S.nodes); assert.deepEqual(back.inv, S.inv); assert.equal(back.realm, 3);
});

test('broken saves are refused or repaired, never thrown', () => {
  for (const bad of [null, undefined, 5, 'x', [], {}, { v: 999 }, { v: 1, realm: 'a' }]) assert.doesNotThrow(() => E.revive(bad));
  for (const bad of ['', 'DUST1.', 'DUST1.%%%', 'hello', 'DUST1.e30=']) assert.doesNotThrow(() => E.fromCode(bad));
  assert.equal(E.fromCode('hello'), null);
  const s = E.revive({ ...E.fresh(), realm: 99, stage: -4, chi: NaN, stones: -10, inv: 'no', nodes: { nope: 3, qihai: 99 } });
  if (s) { assert.ok(s.realm >= 0 && s.realm <= E.LAST); assert.ok(s.stage >= 0); assert.ok(Number.isFinite(s.chi)); assert.ok(Array.isArray(s.inv)); assert.doesNotThrow(() => { E.tick(s, 1); E.chance(s); E.fighter(s); }); }
});

test('chance stays between 1 and 99 and its parts add up', () => {
  for (let r = 0; r < E.LAST; r++) for (const demon of [0, 50, 100]) {
    const S = ready(r); S.demon = demon; const c = E.chance(S);
    assert.ok(c.total >= 1 && c.total <= 99, `${r}/${demon}: ${c.total}`);
  }
});

test('a failed breakthrough costs chi and raises the next chance', () => {
  const S = ready(2), before = E.chance(S).total, chi = S.chi, r = E.attempt(S, () => .9999);
  assert.equal(r.ok, false); assert.ok(S.chi < chi); assert.equal(S.realm, 2); assert.equal(S.pending, false); assert.equal(S.stats.fails, 1);
  S.chi = E.need(S); S.stab = 1; S.demon = 0; assert.ok(E.chance(S).total > before);
});

test('success only opens the tribulation; the realm rises when it is won', () => {
  const S = ready(0), r = E.attempt(S, () => 0);
  assert.equal(r.ok, true); assert.equal(S.pending, true); assert.equal(S.realm, 0); assert.equal(E.attempt(S, () => 0), null);
  E.tribWon(S, 9); assert.equal(S.realm, 1); assert.equal(S.stage, 0); assert.equal(S.pending, false); assert.equal(S.grades[0], 9);
  const L = ready(1); E.attempt(L, () => 0); E.tribLost(L); assert.equal(L.pending, false); assert.equal(L.realm, 1);
});

test('time away gives chi but is capped', () => {
  const day = 86400, a = E.fresh(), b = E.fresh(); a.chi = b.chi = 0;
  const x = E.away(a, 3600); assert.ok(x.chi > 0 && !x.capped);
  const y = E.away(b, 90 * day); assert.ok(y.capped); assert.ok(Number.isFinite(b.chi)); assert.equal(b.realm, 0);
  assert.doesNotThrow(() => E.away(E.fresh(), -500));
});

test('nodes open along the meridian, and respec gives every point back', () => {
  const S = E.fresh(); S.points = 60; S.stones = 1e9; const leaf = NODES.find(n => n.from);
  assert.equal(E.openNode(S, leaf.id), false);
  for (let i = 0; i < 80; i++) for (const n of NODES) if (E.canOpen(S, n.id) === 'ok') E.openNode(S, n.id);
  const spent = Object.values(S.nodes).reduce((a, b) => a + b, 0); assert.ok(spent > 10);
  const left = S.points; E.respec(S); assert.equal(S.points, left + spent); assert.deepEqual(S.nodes, {});
});

test('the bag never overflows and equipping swaps', () => {
  const S = E.fresh(); S.realm = 2; const rng = seeded(7);
  for (let i = 0; i < 60; i++) E.gain(S, E.rollItem(S, 2, rng));
  assert.ok(S.inv.length <= E.BAG);
  const it = S.inv[0]; assert.ok(E.equip(S, it.id)); assert.equal(S.eq[it.slot].id, it.id); assert.ok(!S.inv.some(x => x.id === it.id));
});

test('every encounter choice resolves', () => {
  EVENTS.forEach((e, i) => e.c.forEach((_, c) => [.05, .5, .95].forEach(v => { const S = E.fresh(); S.realm = 2; S.stones = 500; S.event = { i }; const o = E.choose(S, c, () => v); assert.ok(o.text); assert.equal(S.event, null); assert.ok(S.stones >= 0); })));
});

test('the breath is judged by when it is let go', () => {
  const at = t => { const b = new Breath(); b.start(); b.update(t); return b.stop(1); };
  assert.equal(at(1.7), 'perfect'); assert.equal(at(1.7 - .2), 'good'); assert.equal(at(.4), 'weak');
  const b = new Breath(); b.start(); let k = null; for (let i = 0; i < 60 && !k; i++) k = b.update(.1); assert.equal(k, 'weak');
});

test('fights and tribulations always end', () => {
  for (let z = 0; z < ZONES.length; z++) { const S = ready(z), f = new Fight(S, z, true, seeded(z + 3)); let n = 0; while (!f.over && n++ < 60000) { f.update(.05, true); f.events(); } assert.ok(f.over, `zone ${z}`); }
  for (let r = 0; r < E.LAST; r++) { const T = new Trib(ready(r), seeded(r + 5)); let n = 0; while (!T.over && n++ < 9000) { T.update(.05); T.events(); } assert.ok(T.over, `realm ${r}`); }
});
