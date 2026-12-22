// Ties it together: input, the loop, what the scene should look like, and the save.
import clouds from './assets/clouds.bin';
import index from './assets/clouds.json';
import credits from './credits.json';
import { REALMS, ZONES, TECHS, GRADES, ELDER, EVENTS } from './data.js';
import * as E from './engine.js';
import { Breath, Fight, Trib, breathWin } from './battle.js';
import { createScene, hex } from './scene.js';
import { createOverlay } from './overlay.js';
import { createAudio } from './audio.js';
import { createUI, $, iso } from './ui.js';

const KEY = 'immortal-dust.v1', ME = Math.random().toString(36).slice(2);
const mix = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => [0, 1, 2].map(i => mix(a[i], b[i], k)), WHITE = [1, 1, 1];
const damp = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt)), ease = k => k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k), pick = a => a[Math.floor(Math.random() * a.length)];
const PAL = REALMS.map(r => r.pal.map(hex));

const STACK = matchMedia('(max-width:860px) and (orientation:portrait),(max-width:600px)'); // the same line style.css uses to put the panel below
const G = { S: E.fresh(), fight: null, trib: null, busy: false, bossNext: false, credits, on: false, frozen: false };
const audio = createAudio(), breath = new Breath(), ui = createUI(G);
let scene = null; const over = createOverlay($('fx'));
try { scene = createScene($('gl'), clouds, index); } catch (e) { console.error(e); }
if (!scene) $('stage').style.background = 'linear-gradient(#06303b,#3f8f83)';
const still = matchMedia('(prefers-reduced-motion: reduce)');

// ---------- the look of things, eased toward what the game wants ----------
const W = { w: 800, h: 600, x: 400, y: 300, s: 200, alt: 0, storm: 0, flash: 0, shake: 0, dis: .5, comp: 0, hit: 0, heat: 0, br: 0, tree: 0, ding: 0, duel: 0, phase: 0, dharma: 0, ringA: 0, fill: 0, title: 1, t: 0 };
const foe = { on: false, dis: 1, absorb: 0, hit: 0, lunge: 0, cloud: 'wolf', color: '#ffffff', size: 1, x: 0, y: 0, s: 1 };
const shots = [], later = [];
const after = (s, fn) => later.push({ s, fn });
const shake = v => { if (!calm()) W.shake = Math.max(W.shake, v); };
const calm = () => G.S.opts.calm || still.matches;
const spark = (x, y, n, o) => scene?.spark(x, y, calm() ? n * .5 : n, o);
const chiCol = () => PAL[G.S.realm][7];
const flash = v => { W.flash = Math.max(W.flash, calm() ? v * .25 : v); };

function resize() {
  const r = $('stage').getBoundingClientRect(); if (W.left != null) W.x += W.left - r.left; W.left = r.left; W.w = r.width; W.h = r.height;
  const d = devicePixelRatio || 1; scene?.size(r.width, r.height, d); over.size(r.width, r.height, d);
}
new ResizeObserver(resize).observe($('stage'));

function frameGoal() {
  // While the panel slides in, the stage is still the whole window: aim for what will stay visible.
  const S = G.S, side = !STACK.matches, in1 = G.on && $('app').classList.contains('intro'), P = $('panel');
  const off = in1 && side ? P.offsetWidth - 34 : 0, w = W.w - off, h = W.h - (in1 && !side ? P.offsetHeight - 16 : 0), g = goal(w, h, side ? 26 : 0, S); g.x += off; return g;
}
function goal(w, h, slant, S) {
  const wide = w > 620 && h > 560;
  const top = wide ? 96 : 74, bot = wide ? 104 : 88, room = h - top - bot, cx = (w - slant) / 2 + (slant ? slant * .9 : 0);
  if (!G.on) return { x: w / 2, y: h * .36, s: Math.min(w * .36, h * .3) };
  if (G.fight) return { x: w * (wide ? .77 : .8), y: h * (wide ? .64 : .62), s: Math.min(w * .17, h * .21) };
  if (G.trib) return { x: cx, y: h * .6, s: Math.min(w * .23, h * .23) };
  if (G.busy) return { x: cx, y: h * .53, s: Math.min(w * .25, h * .27) };
  if (ui.st.tab === 'tree') return { x: cx, y: top * .55 + (h - top * .55 - 26) * .52, s: Math.min(w * .46, (h - top * .55 - 26) * .43) };
  return { x: cx, y: top + room * .5, s: Math.min(w * .3, room * (S.realm >= 3 ? .36 : .4)) };
}
const nodeAt = n => { const per = 1.05; return [W.x + n.x * W.s * per, W.y - n.y * W.s * per]; };
// `pale` is how bright the sky behind is: on a bright sky the figures turn to dark ink instead of light.
const INK = [.2, .1, .05];
const tint = (c, base, pale = 0) => { const v = hex(c), deep = mix3(v.map(q => q * q * .75), INK, .15); return { c0: mix3(mix3(base, v, .3), INK, pale), c1: mix3(mix3(v, WHITE, .12), deep, pale), c2: mix3(mix3(v, WHITE, .65), v, pale * .8) }; };

function look(dt) {
  const S = G.S, g = frameGoal(), k = G.on ? 3.4 : 60;
  W.x = damp(W.x, g.x, k, dt); W.y = damp(W.y, g.y, k, dt); W.s = damp(W.s, g.s, k, dt);
  W.alt = damp(W.alt, G.fight ? G.fight.z : S.realm, W.climb ? .75 : 1.8, dt);
  W.storm = damp(W.storm, G.trib ? 1 : G.busy ? .35 : 0, 1.6, dt);
  W.flash = Math.max(0, W.flash - dt * 3.4); W.shake = Math.max(0, W.shake - dt * 26);
  const treeOn = G.on && ui.st.tab === 'tree' && !G.fight && !G.busy, dingOn = G.on && ui.st.tab === 'furnace' && !G.fight && !G.busy;
  W.tree = damp(W.tree, treeOn ? 1 : 0, 6, dt); W.ding = damp(W.ding, dingOn ? 1 : 0, 3, dt); W.duel = damp(W.duel, G.fight ? 1 : 0, 5, dt);
  W.dis = damp(W.dis, G.on ? W.ding * 1 : .25 + .13 * Math.sin(W.t * .5), G.on ? 1.8 : 2, dt);
  W.hit = damp(W.hit, 0, 5, dt); W.heat = damp(W.heat, G.trib ? .35 : S.boost > 0 ? .4 : 0, 2.5, dt);
  W.br = damp(W.br, breath.on ? Math.min(1.25, breath.t / breath.T) : .35 + .35 * Math.sin(W.t * 1.05), breath.on ? 14 : 3.5, dt);
  W.fill = damp(W.fill, S.realm >= E.LAST || G.trib || G.fight ? 1 : G.on ? Math.min(1, S.chi / E.need(S)) : .5, 5, dt);
  W.ringA = damp(W.ringA, G.on && !G.fight && !G.busy && !treeOn && !dingOn ? 1 : 0, 6, dt);
  W.dharma = damp(W.dharma, S.realm >= 4 ? 1 : 0, 1, dt); W.palm = Math.max(0, (W.palm || 0) - dt);
  W.phase += dt * (.055 + S.focus * .009 + (breath.on ? .16 : 0) + (S.boost > 0 ? .05 : 0) + W.comp * .75);
  for (const key of ['hit', 'lunge']) foe[key] = damp(foe[key], 0, key === 'hit' ? 6 : 7, dt);
  if (foe.on) { foe.dis = foe.dying ? Math.min(.8, foe.dis + dt * 1.7) : damp(foe.dis, 0, 3.2, dt); foe.absorb = foe.dying ? Math.min(1, Math.max(0, foe.dying += dt, foe.dying - .35) / .85) : 0; }
}

function view() {
  const S = G.S, t = W.t, i = Math.min(8, Math.floor(W.alt)), f = ease(W.alt - i), j = Math.min(8, i + 1), pal = PAL[i].map((c, q) => mix3(c, PAL[j][q], f));
  const A = REALMS[i], B = REALMS[j], sun = A.sun.map((v, q) => mix(v, B.sun[q], f)), stars = mix(A.stars, B.stars, f);
  const heaven = Math.max(0, W.alt - 7), sh = calm() ? 0 : W.shake, base = pal[0].map(v => v * .7);
  const lum = c => c[0] * .3 + c[1] * .59 + c[2] * .11, pale = Math.max(0, Math.min(1, (lum(mix3(pal[0], pal[1], .7)) - .47) / .2));
  const own = PAL[Math.min(S.realm, 7)], me = { c0: mix3(mix3(base, own[7], .26), INK, pale), c1: mix3(mix3(own[7], WHITE, .2), [.62, .33, .06], pale), c2: mix3(own[8], [1, .8, .38], pale) };
  const hero = { cloud: 'hero', x: W.x, y: W.y, s: W.s, px: Math.max(1.7, W.s * .0125), yaw: (Math.sin(t * .35) * .3) * (1 - W.tree) - .5 * W.duel, breath: W.br, fill: W.fill, dis: W.dis, comp: W.comp, hit: W.hit, heat: W.heat, alpha: 1, op: mix(.55, .95, pale), ...me };
  const bright = pale > .85; if (bright !== W.bright) { W.bright = bright; $('app').toggleAttribute('data-bright', bright); }
  const bodies = [], orn = (1 - W.tree) * (1 - W.duel) * (1 - W.dis) * (1 - W.comp), r = S.realm, gold = tint('#ffd777', base, pale);
  if (G.on) {
    if (W.dharma > .01) bodies.push({ ...hero, s: W.s * (2.35 + (W.palm > 0 ? .5 : 0)), y: W.y - W.s * .75, px: Math.max(1.6, W.s * .014), yaw: hero.yaw * .4, hit: 0, comp: 0, dis: W.dis, fill: 1, alpha: W.dharma * (1 - W.tree) * (W.palm > 0 ? .55 : W.duel > .5 ? .1 : .15) * (1 - W.comp), op: .1 });
    if (r >= 6) bodies.push({ cloud: 'wheel', x: W.x, y: W.y - W.s * .74, s: W.s * .66, px: hero.px, roll: t * .12, alpha: .85 * (1 - W.tree) * (1 - W.dis), op: .4, ...gold });
    if (r >= 1 || S.array) bodies.push({ cloud: 'array', x: W.x, y: W.y + W.s * .97, s: W.s * (1.25 + Math.min(.45, S.array * .012)), px: hero.px * .95, yaw: t * .14, pitch: .3, alpha: orn * Math.min(1, .35 + S.array * .05 + r * .1), op: .3, c0: me.c1, c1: me.c1, c2: me.c2 });
  }
  bodies.push(hero);
  if (G.on && r >= 2) bodies.push({ cloud: 'core', x: W.x, y: W.y + W.s * .5, s: W.s * (.1 + .012 * Math.sin(t * 2.4)) * (1 + W.comp * 1.6), px: hero.px * .8, yaw: t * 1.3, pitch: .3, alpha: (.85 * (1 - W.dis)) * (1 - W.duel * .5), op: .1, heat: 1, ...gold });
  if (G.on && r >= 3 && r < 8) bodies.push({ ...hero, x: W.x + Math.sin(t * .6) * W.s * .04, y: W.y - W.s * (1.42 + .03 * Math.sin(t * 1.3)), s: W.s * .2, px: Math.max(1.1, hero.px * .5), part: .4, yaw: t * .5, hit: 0, comp: 0, fill: 1, alpha: orn, op: .3, heat: .5, ...gold });
  if (W.ding > .01 && !G.fight) bodies.push({ cloud: 'ding', x: W.x, y: W.y, s: W.s * 1.02, px: hero.px * 1.05, yaw: t * .25, fill: 1, dis: 1 - W.ding, alpha: W.ding, heat: W.brew || 0, op: .6, ...tint('#e8b45c', base) });
  if (foe.on) {
    const wide = W.w > 620, fx = W.w * (wide ? .34 : .33), fs = Math.min(W.w * (wide ? .25 : .3), W.h * .29) * foe.size, fy = Math.max(W.h * (wide ? .5 : .47), (wide ? 150 : 128) + fs * .94);
    foe.x = fx + (W.x - fx) * foe.lunge * .42; foe.y = fy + (W.y - fy) * foe.lunge * .42; foe.s = fs;
    bodies.push({ cloud: foe.cloud, x: foe.x, y: foe.y, s: fs, px: Math.max(1.7, fs * .0125), yaw: .75 + Math.sin(t * .7) * .16, breath: Math.sin(t * 1.6) * .5, dis: foe.dis, absorb: foe.absorb, hit: foe.hit, heat: G.fight?.ring ? .9 : 0, alpha: 1, op: mix(.6, .95, pale), tgt: { x: W.x, y: W.y + W.s * .5 }, ...tint(foe.color, base, pale) });
  }
  for (const s of shots) { const k = Math.min(1, s.t / s.d), q = k * k; bodies.push({ cloud: 'sword', x: mix(s.x0, s.x1, q), y: mix(s.y0, s.y1, q), s: s.s, px: 2, roll: s.a, alpha: s.t < 0 ? 0 : 1, op: .2, heat: 1, ...tint(s.c, base) }); }
  const rings = [];
  if (G.fight?.ring) rings.push({ ...G.fight.ring, x: W.x, y: W.y, r: W.s * 1.12 });
  if (G.trib?.ring) rings.push({ ...G.trib.ring, x: W.x, y: W.y, r: W.s * 1.15 });
  return { t, S, hero: { x: W.x, y: W.y, s: W.s }, alt: W.alt, storm: W.storm, flash: W.flash, stars, sun, pal, halo: mix(.62, .3, heaven) * (1 - W.duel * .45), shake: [(Math.random() - .5) * sh, (Math.random() - .5) * sh], bodies, phase: W.phase, calm: calm(),
    chiN: 5200, chiPx: Math.max(1.5, W.s * .014), chiA: (G.on ? .8 : .55) * (1 - W.tree * .72) * (1 - W.duel * .75) * (1 - W.ding * .4), reach: 2.6, chiOp: mix(.08, .8, heaven),
    tree: W.tree, node: nodeAt, breath, breathA: W.ringA, breathWin: breathWin(S), rings, win: G.fight?.win || G.trib?.win || 1, fate: G.fate };
}

// ---------- cultivation input ----------
function down() {
  if (!G.on || ui.dlg.open) return;
  if (G.trib) { const k = G.trib.tap(); if (k) tribEvents(); return; }
  if (G.fight) { G.fight.tap(); fightEvents(); return; }
  if (G.busy || breath.on) return;
  breath.start(); audio.breathIn();
}
function up() { if (!breath.on) return; breathed(breath.stop(breathWin(G.S))); }
function breathed(kind) {
  audio.breathOut(); if (!kind || G.busy || G.fight) return;
  const S = G.S, first = !S.stats.perfect, got = E.breath(S, kind), y = W.y - W.s * .9;
  if (kind === 'perfect') { audio.perfect(Math.min(5, Math.floor(S.focus / 2))); over.pop(W.x, y, S.focus >= 10 ? 'تركيز كامل' : pick(['نَفَس متقن', 'متقن', 'هكذا!']), { size: 30, color: '#ffe19a' }); spark(W.x, W.y + W.s * .3, 90, { color: chiCol(), speed: W.s * 1.7, life: 1.1, size: 6 }); }
  else if (kind === 'good') { audio.good(); over.pop(W.x, y, 'جيد', { size: 24, color: '#c9fff0' }); spark(W.x, W.y + W.s * .3, 34, { color: chiCol(), speed: W.s, life: .8 }); }
  else audio.weak();
  over.pop(W.x, W.y - W.s * .55, iso(`+${E.fmt(got)}`), { size: 19, color: '#fff' });
  if (first && kind === 'perfect') tell('breath2');
}
const touch = $('touch');
touch.addEventListener('pointerdown', e => { if (e.button) return; try { touch.setPointerCapture(e.pointerId); } catch { /* synthetic pointers */ } down(); });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) touch.addEventListener(n, up);
touch.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('blur', up);
addEventListener('keydown', e => {
  if (!G.on || ui.dlg.open || e.ctrlKey || e.metaKey || e.altKey) return;
  const el = document.activeElement, typing = /INPUT|SELECT|TEXTAREA/.test(el?.tagName);
  if ((e.code === 'Space' || (e.code === 'Enter' && el === touch)) && !typing && (el === touch || el?.tagName !== 'BUTTON')) { e.preventDefault(); if (!e.repeat) down(); }
  else if (/^Digit[1-4]$/.test(e.code) && !typing) cast(+e.code[5] - 1);
});
addEventListener('keyup', e => { if (e.code === 'Space' || e.code === 'Enter') up(); });

// ---------- the old man ----------
let quiet = 0;
$('elder').addEventListener('click', () => $('elder').hidden = true);
function tell(key) { const l = ELDER[key]; if (!l) return; quiet = 0; ui.say(Array.isArray(l) ? pick(l) : l); }
function once(key) { if (G.S.seen[key]) return; G.S.seen[key] = 1; tell(key); return true; }
function guide(dt) {
  const S = G.S; quiet += dt; if (G.busy || G.fight || ui.dlg.open || quiet < 5) return;
  if (S.realm === 0 && S.lives === 1) {
    if (!S.seen.breath) return void once('breath');
    if (S.points > 0 && !Object.keys(S.nodes).length && !S.seen.tree) return void once('tree');
    if (S.stage >= 1 && quiet > 9 && !S.seen.wild) return void once('wild');
  }
  if (S.herbs >= 5 && quiet > 9 && !S.seen.furnace) return void once('furnace');
  if (quiet > 110) tell('idle');
}

// ---------- the wild ----------
function enter(z) {
  if (G.busy || !E.zoneOpen(G.S, z)) return;
  up(); ui.hint(''); G.bossNext = false; G.fight = new Fight(G.S, z, false); fightEvents(); audio.mood(1); ui.st.log.length = 0; ui.render(true);
}
function leave() { G.fight = null; foe.dying = foe.dying || .01; after(1.2, () => { if (!G.fight) foe.on = false; }); audio.mood(0); ui.hint(''); ui.render(true); }
function cast(i) { if (G.fight?.cast(i)) fightEvents(); }
function fightStep(dt) {
  const f = G.fight;
  if (f.over) {
    G.wait -= dt; if (G.wait > 0) return;
    if (f.over === 'lose') { leave(); return; }
    f.heal(f.p.max * .3); const boss = G.bossNext && E.bossReady(G.S, f.z); G.bossNext = false; f.spawn(boss); fightEvents(); return;
  }
  f.update(dt, G.S.opts.auto); fightEvents();
}
const swordCol = () => G.S.eq.sword ? GRADES[G.S.eq.sword.g].color : '#dff7ee';
function fling(d, delay = 0, fromSky = false) {
  const x0 = fromSky ? W.x - W.w * .1 + (Math.random() - .5) * W.w * .4 : W.x - W.s * .4, y0 = fromSky ? W.h * .05 : W.y - W.s * (.2 + Math.random() * .7), x1 = foe.x + (Math.random() - .5) * foe.s * .5, y1 = foe.y + (Math.random() - .5) * foe.s * .5;
  shots.push({ t: -delay, d, x0, y0, x1, y1, a: Math.atan2(-(y1 - y0), x1 - x0) - Math.PI / 2, s: W.s * (fromSky ? .5 : .42), c: swordCol() });
}
function fightEvents() {
  const f = G.fight, S = G.S; if (!f) return;
  for (const e of f.events()) {
    const R = foe.s * .5;
    if (e.t === 'spawn') { Object.assign(foe, { on: true, dying: 0, dis: 1, absorb: 0, cloud: f.e.cloud, color: f.e.color, size: f.e.size, hit: 0, lunge: 0 }); if (f.boss) { ui.splash(f.e.name, 'زعيم ' + ZONES[f.z].name, '', 'dark'); audio.thunder(); if (!S.bosses[f.z]) after(2.9, () => G.fight?.boss && tell('boss')); } ui.render(); }
    else if (e.t === 'hit') {
      if (!e.tag || e.tag === 'twin') { fling(.12); audio.hit(); } if (e.tag === 'sword') audio.sword();
      if (e.crit || e.tag === 'tech' || e.tag === 'palm') { audio.crit(); shake(e.tag === 'palm' ? 26 : 8); }
      if (e.tag === 'tech') { scene?.bolt(W.x - W.s * .4, W.y - W.s * .4, foe.x, foe.y, { color: hex(swordCol()), w: 13, life: .3 }); }
      if (e.tag === 'palm') { flash(.8); spark(foe.x, foe.y, 260, { color: [1, .85, .45], speed: foe.s * 3.4, life: 1.2, size: 8 }); }
      foe.hit = Math.min(1, foe.hit + (e.crit ? .9 : .5));
      over.pop(foe.x, foe.y - R, E.fmt(e.d), { size: e.tag === 'palm' ? 48 : e.crit || e.tag === 'tech' || e.tag === 'parry' ? 32 : 21, color: e.crit ? '#ffd777' : e.tag === 'parry' ? '#8fdcff' : '#fff', r: foe.s * .8 });
      spark(foe.x, foe.y, e.crit ? 46 : 18, { color: hex(foe.color), speed: foe.s * 1.6, life: .6, r: foe.s * .4 });
    }
    else if (e.t === 'charge') { audio.charge(); if (S.stats.parries < 3) ui.hint('اضغط حين تلمس الحلقة جسدك'); }
    else if (e.t === 'parry') { S.stats.parries++; audio.parry(); ui.hint(''); W.heat = 1; if (e.kind === 'perfect') { flash(.3); shake(10); spark(W.x, W.y, 120, { color: [1, .9, .6], speed: W.s * 3, life: .7, size: 6 }); } over.pop(W.x, W.y - W.s * 1.1, e.kind === 'perfect' ? 'صدّ متقن' : 'صدّ جزئي', { size: e.kind === 'perfect' ? 34 : 24, color: e.kind === 'perfect' ? '#ffe19a' : '#c9fff0' }); }
    else if (e.t === 'hurt') { foe.lunge = 1; W.hit = Math.min(1, W.hit + (e.tag ? 1 : .45)); audio.hurt(); if (e.tag) { shake(16); ui.hint(''); } over.pop(W.x, W.y - W.s * .8, iso(`−${E.fmt(e.d)}`), { size: e.tag ? 32 : 19, color: '#ff8a78' }); }
    else if (e.t === 'shield') { foe.lunge = .8; spark(W.x, W.y, 26, { color: [1, .84, .46], speed: W.s * 1.6, life: .5 }); }
    else if (e.t === 'guts') { flash(.5); over.pop(W.x, W.y - W.s, 'لم يحن وقتك بعد', { size: 30, color: '#ffd777', life: 1.6 }); }
    else if (e.t === 'cast') {
      over.pop(W.x, W.y - W.s * 1.25, TECHS[e.i].name, { size: 31, color: '#fff3cf', life: 1.2, r: 0 });
      if (e.i === 1) { audio.parry(); spark(W.x, W.y, 140, { color: [1, .84, .46], speed: W.s * 1.5, life: .9 }); W.heat = 1; }
      if (e.i === 2) for (let q = 0; q < 9; q++) fling(.22, .06 + q * .09, true);
      if (e.i === 3) { W.palm = 1.5; audio.charge(); }
    }
    else if (e.t === 'win') {
      foe.dying = .001; audio.kill(); G.wait = f.boss ? 2.1 : 1.25; ui.hint('');
      const first = !S.bosses[f.z], o = E.spoils(S, f.z, f.boss); audio.coin();
      over.pop(foe.x, foe.y + R * .4, iso(`+${E.fmt(o.stones)} حجر`), { size: 21, color: '#a8f3df', life: 1.4 });
      if (o.herbs) over.pop(foe.x, foe.y + R * .85, iso(`+${o.herbs} عشبة`), { size: 19, color: '#c6ea8c', life: 1.6 });
      ui.log(iso(`${f.e.name}: ${E.fmt(o.stones)} حجر${o.herbs ? ` و${o.herbs} عشبة` : ''}`));
      for (const it of o.items) { ui.log(`<b style="color:${GRADES[it.g].color}">${it.name}</b>`); if (it.g >= 2 && !it.relic) ui.toast(`${it.name}، درجة ${GRADES[it.g].name}`); }
      if (f.boss) { spark(foe.x, foe.y, 300, { color: hex(foe.color), speed: foe.s * 3, life: 1.6, size: 7 }); shake(18); const r = o.items[0]; ui.splash('سقط الزعيم', first ? `كنز فريد: ${r.name}. ومادة سماوية لاختراقك القادم.` : 'أخذت مادته السماوية لاختراقك القادم.', '', ''); if (first) after(3, () => tell('loot')); }
      save();
    }
    else if (e.t === 'lose') { W.hit = 1; shake(22); audio.fail(); G.wait = 1.7; S.injury = Math.max(S.injury, 25); E.addDemon(S, 4); ui.splash('انسحاب', 'أصبتَ 25 ثانية. الوحش يعتبرها إجازة.', '败', 'bad'); after(2.4, () => tell('dead')); ui.hint(''); }
  }
}

// ---------- breakthrough ----------
function busy(v) { G.busy = v; $('app').toggleAttribute('data-busy', v); $('panel').inert = v; ui.nodes(); }
function tryBreak() {
  const S = G.S; if (G.busy || G.fight) return;
  up(); if (S.pending) { busy(true); startTrib(); return; }
  const r = E.attempt(S); if (!r) return;
  save(); busy(true); $('elder').hidden = true; W.dis = 0;
  const T = 3.5, turns = 3 + Math.floor(Math.random() * 2), end = turns + r.roll / 100; let beat = 0;
  G.fate = { chance: r.chance, at: 0, a: 0 }; ui.hint(iso(`${Math.round(r.chance)}%`));
  G.play = { t: 0, step(dt) {
    this.t += dt; const k = Math.min(1, this.t / T), at = end * (1 - (1 - k) ** 3.2);
    G.fate.at = at % 1; G.fate.a = Math.min(1, this.t * 3); W.comp = ease(k * 1.1) * .94; W.heat = k;
    if (Math.floor(at * 8) !== beat) { beat = Math.floor(at * 8); audio.roll(k); shake(2 + k * 5); }
    if (this.t < T + .35) return;
    G.play = null; ui.hint(''); after(.5, () => G.fate = null);
    W.comp = 0; flash(1); shake(24);
    if (r.ok) { audio.thunder(true); spark(W.x, W.y + W.s * .4, 420, { color: chiCol(), speed: W.s * 4, life: 1.7, size: 8 }); ui.splash('انكسر الحاجز', 'والسماء سمعت الصوت.', '破'.length ? REALMS[S.realm + 1].hz : '', ''); after(2.6, startTrib); }
    else {
      W.hit = 1; W.dis = .85; audio.fail(); spark(W.x, W.y + W.s * .4, 260, { color: [1, .35, .25], speed: W.s * 3, life: 1.4, size: 7 });
      ui.splash('فشل الاختراق', `${r.deviate ? 'انحرف التشي في مساراتك! ' : ''}ضاع ${E.fmt(r.lost)} تشي، لكن فرصتك القادمة أعلى.`, '败', 'bad');
      after(3, () => { busy(false); tell('fail'); ui.render(true); save(); });
    }
  } };
}
function startTrib() {
  const S = G.S; G.trib = new Trib(S); audio.mood(2); audio.thunder(); flash(.5); ui.hint(S.realm === 0 ? 'اضغط حين تصل الحلقة إلى جسدك' : S.realm === 1 ? 'الذهبية: اضغط. القرمزية: لا تلمسها!' : ''); ui.hud(); tell('tribIn');
}
function strike(good, big) {
  const x = W.x + (Math.random() - .5) * W.w * .5;
  scene?.bolt(x, -20, W.x + (Math.random() - .5) * W.s * .3, W.y - W.s * (good ? .95 : .2), { w: big ? 30 : 18, life: big ? .7 : .45, color: good ? [1, .88, .55] : [.7, .82, 1] });
  if (big) for (let i = 0; i < 3; i++) scene?.bolt(W.x + (i - 1) * W.w * .3, -20, W.x, W.y - W.s * .6, { w: 14, life: .6 });
  audio.thunder(big); flash(big ? 1 : .7); shake(big ? 30 : good ? 9 : 20);
}
const TXT = { perfect: ['متقن', '#ffe19a', 36], good: ['صدّ جزئي', '#c9fff0', 26], miss: ['أصابك', '#ff8a78', 32], fooled: ['خدعك قلبك', '#ff5a45', 32], resist: ['لم تلتفت إليه', '#ffd1c4', 28], talis: ['احترقت التميمة بدلاً عنك', '#ff9b82', 27] };
function tribEvents() {
  const T = G.trib, S = G.S; if (!T) return;
  for (const e of T.events()) {
    if (e.t === 'ring') e.kind === 'demon' ? audio.whisper() : audio.charge();
    else if (e.t === 'strike') {
      const [t, c, z] = TXT[e.kind], good = e.kind === 'perfect';
      over.pop(W.x, W.y - W.s * 1.3, good && T.combo > 2 ? iso(`${t} ×${T.combo}`) : t, { size: z, color: c, r: 0, life: 1.1 });
      if (e.kind !== 'resist') strike(good || e.kind === 'talis', e.last);
      if (good) { audio.parry(); S.stats.parries++; W.heat = 1.4; spark(W.x, W.y, 150, { color: [1, .9, .6], speed: W.s * 3.2, life: .9, size: 6 }); if (T.done >= 2) ui.hint(''); }
      if (e.d > 0) { W.hit = e.kind === 'good' ? .5 : 1; over.pop(W.x, W.y - W.s * .7, iso(`−${Math.round(e.d)}`), { size: 24, color: '#ff8a78' }); audio.hurt(); }
      if (e.kind === 'fooled') E.addDemon(S, 6);
    }
    else if (e.t === 'guts') over.pop(W.x, W.y - W.s * 1.6, 'وادي الالتقاء ينقذك', { size: 28, color: '#ffd777', life: 1.6 });
    else if (e.t === 'win') { const g = T.grade, from = S.realm; ui.hint(''); after(1.1, () => {
      G.trib = null; audio.mood(0); W.climb = true; E.tribWon(S, g); save();
      const R = REALMS[S.realm]; audio.realm(); flash(1); spark(W.x, W.y, 600, { color: chiCol(), speed: W.s * 5, life: 2.2, size: 9 });
      ui.splash(R.name, from === 7 ? 'توقف البرق. انحنت الغيوم.' : 'صعد الجبل تحتك.', R.hz); ui.hud(); ui.render(true);
      after(3.1, () => ui.D.grade(g, S.realm, 0, () => { W.climb = false; busy(false); ui.render(true); if (S.realm >= E.LAST) { tell('ascend'); after(1.2, ui.D.ascend); } else tell('tribWin'); }));
    }); }
    else if (e.t === 'lose') { ui.hint(''); W.dis = .95; after(.7, () => {
      G.trib = null; audio.mood(0); const r = E.tribLost(S); save(); audio.fail();
      ui.splash('سحقك البرق', `ضاع ${E.fmt(r.lost)} تشي. الحاجز رقّ، وفرصتك القادمة أعلى.`, '雷', 'bad'); after(3, () => { busy(false); tell('tribLose'); ui.render(true); });
    }); }
  }
}

// ---------- what the engine reports ----------
function news() {
  for (const e of E.drain()) {
    if (e.type === 'stage') { audio.stage(); W.heat = 1; if (!G.fight) { flash(.35); over.pop(W.x, W.y - W.s * 1.1, E.stageName(e.realm, e.stage).replace(/\d/, d => `\u2066${d}\u2069`), { size: 34, color: '#ffe19a', life: 1.6, r: 0 }); spark(W.x, W.y + W.s * .4, 200, { color: chiCol(), speed: W.s * 2.6, life: 1.4, size: 7 }); } G.fight?.refresh(); if (!G.S.nodes.qihai && G.S.points === 1) ui.toast('نقطة إدراك جديدة في المسارات'); }
    else if (e.type === 'elder') { if (!G.fight && !G.busy) tell(e.key); }
    else if (e.type === 'meet') audio.meet();
    else if (e.type === 'selfbreath' && !G.fight && !G.busy) over.pop(W.x, W.y - W.s * .6, iso(`+${E.fmt(e.gain)}`), { size: 16, color: '#bfe8dc' });
  }
}

// ---------- buttons ----------
const ACT = {
  tab: id => { audio.click(); if (ui.tab(id) && id === 'furnace') G.S.seen.furnace = 1; },
  look: id => { ui.st.node = id; audio.click(); ui.render(true); $('body').scrollTop = 0; },
  node() { const id = ui.st.node; if (E.openNode(G.S, id)) { audio.open(); const n = nodeAt(NODE(id)); spark(n[0], n[1], 90, { color: [1, .9, .6], speed: 170, life: 1, size: 6 }); G.fight?.refresh(); ui.render(true); save(); } else audio.deny(); },
  respec() { if (E.respec(G.S)) { audio.open(); G.fight?.refresh(); ui.render(true); save(); } },
  array() { if (E.upArray(G.S)) { audio.coin(); audio.open(); spark(W.x, W.y + W.s * .95, 110, { color: chiCol(), speed: W.s * 2, life: 1 }); ui.render(true); save(); } },
  break: tryBreak,
  enter: z => enter(+z), leave, cast: i => cast(+i), boss() { G.bossNext = true; audio.charge(); ui.render(true); },
  pick: id => { ui.st.item = ui.st.item === +id ? null : +id; audio.click(); ui.render(true); },
  equip(id) { if (E.equip(G.S, +id)) { audio.open(); G.fight?.refresh(); ui.render(true); save(); } },
  off(slot) { if (E.takeOff(G.S, slot)) { audio.click(); G.fight?.refresh(); ui.render(true); save(); } },
  scrap(id) { const v = E.scrap(G.S, +id); if (v) { audio.coin(); ui.st.item = null; ui.toast(`+${E.fmt(v)} حجر`); ui.render(true); save(); } },
  refine(id) { const r = E.refine(G.S, +id); if (!r) return audio.deny(); r === 'ok' ? audio.open() : audio.fail(); ui.toast({ ok: 'لمع المعدن. نجح الصقل', fail: 'فشل الصقل، والقطعة سليمة', drop: 'فشل الصقل ونقصت درجة' }[r]); G.fight?.refresh(); ui.render(true); save(); },
  junk(_, el) { G.S.junk = +el.value; save(); },
  brew(id) { if (E.brew(G.S, id)) { W.brew = 1.6; audio.open(); spark(W.x, W.y - W.s * .4, 170, { color: [1, .75, .35], speed: W.s * 2, dir: -Math.PI / 2, spread: 1.6, life: 1.3, size: 7 }); ui.toast('خرجت الحبّة سليمة. المرجل أيضاً'); ui.render(true); save(); } else audio.deny(); },
  meet: () => G.S.event && ui.D.meet(),
  choose(i) { if (!G.S.event) return ui.close(); const t = EVENTS[G.S.event.i].t, o = E.choose(G.S, +i); audio.open(); ui.D.outcome(t, o); ui.render(true); save(); },
  close: () => ui.close(), settings: () => { up(); ui.D.settings(); },
  opt(k, el) { G.S.opts[k] = el.checked; if (k === 'sound') sound(); save(); },
  async copy() { const c = $('code'); try { await navigator.clipboard.writeText(c.value); ui.toast('نُسخ الرمز'); } catch { c.focus(); c.select(); ui.toast('حدّدته لك. انسخه بيدك'); } },
  import() { const s = E.fromCode($('code').value); if (!s) return ui.toast('هذا الرمز غير صالح'); ui.close(); s.last = Date.now(); adopt(s); save(); ui.toast('عاد كل شيء إلى مكانه'); },
  rebirth: () => ui.D.rebirth(),
  rebirth2() { ui.close(); if (G.S.realm < E.LAST) return; adopt(E.reborn(G.S)); W.dis = 1; audio.realm(); ui.splash('حياة جديدة', 'الغبار يتذكّر.', '命'); save(); },
  wipe(_, el) { if (el.dataset.sure) { try { localStorage.removeItem(KEY); localStorage.removeItem(KEY + '.old'); } catch { /* nothing to remove */ } G.frozen = true; location.reload(); } else { el.dataset.sure = 1; el.textContent = 'متأكد؟ اضغط مرة ثانية'; } },
  reload: () => location.reload(),
};
import { NODES } from './data.js';
const NODE = id => NODES.find(n => n.id === id);
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled || /INPUT|SELECT/.test(b.tagName)) return; ACT[b.dataset.a]?.(b.dataset.v, b); if (e.detail > 0 && b.isConnected && !ui.dlg.open) b.blur(); });
document.addEventListener('change', e => { const b = e.target.closest('[data-a]'); if (b) ACT[b.dataset.a]?.(b.dataset.v, b); });
const NOTE = { true: '<path d="M4 9v6h4l5 5V4L8 9zM17 8c2 2 2 6 0 8M19.500 5c4 4 4 10 0 14"/>', false: '<path d="M4 9v6h4l5 5V4L8 9zM17 9l5 6M22 9l-5 6"/>' };
function sound() { const v = G.S.opts.sound; audio.set(v); $('mute').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${NOTE[v]}</svg>`; $('mute').setAttribute('aria-pressed', v); }
$('mute').addEventListener('click', () => { G.S.opts.sound = !G.S.opts.sound; sound(); save(); });

// ---------- saving ----------
let warned = false, sinceSave = 0;
function save() {
  if (!G.on || G.frozen) return; sinceSave = 0; G.S.last = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify({ ...G.S, by: ME })); } catch { if (!warned) { warned = true; ui.toast('المتصفّح يمنع الحفظ. انسخ رمز الحفظ من الإعدادات'); } }
}
function load() {
  for (const k of [KEY, KEY + '.old']) try { const s = E.revive(JSON.parse(localStorage.getItem(k))); if (s) return s; } catch { /* broken or blocked: try the older copy */ }
  return null;
}
addEventListener('storage', e => { if (e.key !== KEY || !e.newValue || !G.on || G.frozen) return; try { if (JSON.parse(e.newValue).by !== ME) { G.frozen = true; audio.set(false); ui.D.other(); } } catch { /* not ours */ } });
document.addEventListener('visibilitychange', () => { if (document.hidden) { up(); save(); } audio.hush(document.hidden); });
addEventListener('pagehide', save);
function adopt(s) { later.length = 0; W.climb = false; G.S = s; G.fight = G.trib = G.play = G.fate = null; foe.on = false; busy(false); ui.st.item = null; ui.st.sig = ''; ui.tab('chi'); ui.hud(); sound(); audio.mood(0); }
function returned(sec, always) { const o = E.away(G.S, sec); ui.render(true); if ((always || sec > 180) && !ui.dlg.open) ui.D.away(o); save(); }

// ---------- the loop ----------
let prev = performance.now(), slow = 0, ui5 = 0, frames = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const gap = (now - prev) / 1000; prev = now;
  if (gap > 3 && G.on && !G.frozen) returned(gap, false);
  const dt = Math.min(.1, gap); W.t += dt;
  if (scene && ++frames > 40) { slow = mix(slow, gap > .2 ? slow : gap, .04); if (frames % 120 === 0 && slow > .03 && scene.quality > .5) { scene.quality = scene.quality > .9 ? .8 : .5; resize(); } }
  if (G.on && !G.frozen) {
    const S = G.S, paused = ui.dlg.open;
    if (!S.pending || !G.busy) E.tick(S, dt);
    if (!paused) {
      const b = breath.update(dt); if (b) breathed('weak');
      if (G.fight) fightStep(dt);
      if (G.trib) { G.trib.update(dt); tribEvents(); }
      G.play?.step(dt);
      for (let i = later.length; i--;) if ((later[i].s -= dt) <= 0) later.splice(i, 1)[0].fn();
      guide(dt);
    }
    news(); ui.step(dt);
    if (!G.fight && !G.busy) ui.hint(S.stats.perfect < 2 && S.realm === 0 && ui.st.tab === 'chi' ? (breath.on ? breath.t > breath.T - .16 ? 'اترك!' : 'انتظر الخط الذهبي…' : 'اضغط مطوّلاً، واترك عند الخط الذهبي') : '');
    if ((ui5 += dt) > .12) { ui5 = 0; ui.hud(); if (!G.play) { ui.render(); ui.live(); ui.tabs(); } } // while the needle turns, the panel must not give the result away
    if ((sinceSave += dt) > 6) save();
  }
  if (W.brew) W.brew = Math.max(0, W.brew - dt);
  for (let i = shots.length; i--;) { shots[i].t += dt; if (shots[i].t >= shots[i].d) { const s = shots.splice(i, 1)[0]; spark(s.x1, s.y1, 10, { color: hex(s.c), speed: 130, life: .4 }); } }
  look(dt); const V = view();
  if (W.tree > .02) ui.placeNodes(nodeAt);
  try { scene?.draw(V); } catch (e) { console.error(e); scene = null; }
  over.draw(V, dt); audio.update(W.t);
}
$('gl').addEventListener('webglcontextlost', e => e.preventDefault());
$('gl').addEventListener('webglcontextrestored', () => { try { scene = createScene($('gl'), clouds, index); resize(); } catch { scene = null; } });

// ---------- the first screen ----------
const NAMES = ['لين فنغ', 'غبار', 'سالك بلا طائفة', 'يه تشن', 'ابن الجرف', 'الرماد الأخير'];
function boot(hot) {
  const s = (hot && E.revive(hot.dust)) || load();
  if (s) { G.S = s; $('tname').hidden = true; $('tgo').textContent = 'أكمل الطريق'; $('tline').textContent = iso(`${s.name}، ${REALMS[s.realm].name}، ${E.stageName(s.realm, s.stage)}`); W.alt = s.realm; try { localStorage.setItem(KEY + '.old', JSON.stringify(s)); } catch { /* storage is blocked */ } }
  else $('pname').placeholder = pick(NAMES);
  $('tfine').textContent = scene ? 'تُحفظ اللعبة تلقائياً في هذا المتصفّح. الصوت أجمل مع سمّاعة.' : 'جهازك لا يدعم WebGL2، فستلعب بلا مؤثرات التشي. كل شيء آخر يعمل.';
  ui.hud(); ui.tab('chi');
  const start = () => { // a click, not a form: some frames refuse to submit forms
    if (G.on) return;
    const S = G.S; if (!s) S.name = ($('pname').value.trim().replace(/[<>&"]/g, '') || $('pname').placeholder).slice(0, 18);
    G.on = true; $('title').classList.add('gone'); $('app').inert = false; $('app').classList.add('in'); document.activeElement?.blur(); setTimeout(() => $('app').classList.remove('intro', 'in'), 1350); sound(); audio.realm();
    const gone = s && s.last ? (Date.now() - s.last) / 1000 : 0; if (gone > 60) after(1.2, () => returned(gone, true)); else if (gone > 0) E.away(S, gone);
    if (!s) after(1.6, () => once('hello')); if (S.pending) after(1.8, () => ui.toast('المحنة ما زالت تنتظرك'));
    ui.hud(); ui.render(true); save();
  };
  $('tform').addEventListener('submit', e => e.preventDefault());
  $('tgo').addEventListener('click', start);
  $('pname').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); start(); } });
  $('tgo').focus();
  window.claude?.hot?.snapshot?.(() => ({ dust: JSON.parse(JSON.stringify(G.S)) }));
}
self.dust = { G, E, W, ui, foe, get scene() { return scene; } };
resize(); requestAnimationFrame(loop); document.fonts?.load?.('20px Rakkas', 'غبار 0');
const HOT = window.claude?.hot; HOT?.ready ? HOT.ready(boot) : boot(HOT?.data);
