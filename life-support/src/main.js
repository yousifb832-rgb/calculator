import Lenis from 'lenis';
import { Texture, SRGBColorSpace } from 'three';
import { World, K, STAY, ease } from './world.js';
import { Monitor } from './ecg.js';
import { Sound } from './sound.js';
import { CHAPTERS, lifeAt, LIFE_LATEST, RATES } from './data.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;

const html = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const params = new URLSearchParams(location.search);
const SHOT = params.has('shot');

// Scroll length of each leg (keyframe k to k + 1), in screen heights.
const SEG = [1.5, 3.6, 3.4, 3.6, 4.0, 3.6, 4.2, 3.6, 3.8];
const RHYTHM_NAME = { sinus: 'Sinus rhythm', vf: 'Ventricular fibrillation', block: 'Complete heart block', paced: 'Paced rhythm', shock: 'Sinus rhythm' };
const THIS_YEAR = new Date().getFullYear();

const store = {
  get(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* storage can be blocked; the page works without it */
    }
  },
};

const sound = new Sound();
const monitor = new Monitor();
const loader = $('#loader');
const mcv = $('#monitor'), mctx = mcv.getContext('2d');
let world, lenis, safeB = 0, fillEl, stageEl;
let Y = [], vh = 0, vw = 0, sCam = 0, started = false, t0 = performance.now();
let beats = [], megas = [], rulerButtons = [];
const tags = new Map();
const defib = { charge: 0, holding: false, auto: false, shocked: false, pressAt: 0, lastUp: 0, said: '' };

// ---------- scroll <-> position on the trip ----------
function sOf(y) {
  if (y <= 0) return 0;
  for (let k = 0; k < K; k++) if (y < Y[k + 1]) return k + (y - Y[k]) / (Y[k + 1] - Y[k]);
  return K;
}

function yOf(s) {
  const k = Math.min(Math.floor(s), K - 1);
  return Y[k] + (s - k) * (Y[k + 1] - Y[k]);
}

// position inside chapter c: 0 on arrival, 1 when the trip to the next one begins
const uOf = (s, c) => (s - c) / STAY[Math.min(c, K - 1)];
// how present chapter c is: 1 during its stay, fading over the trips in and out
const near = (s, c) => {
  const u = uOf(s, c);
  return smooth(-0.3, -0.02, u) * (1 - smooth(1.0, 1.3, u));
};

function hex(h) {
  const p = parseInt(h.slice(1), 16);
  return [(p >> 16) & 255, (p >> 8) & 255, p & 255];
}
function mix(a, b, t) {
  const A = hex(a), B = hex(b);
  return A.map((x, i) => Math.round(lerp(x, B[i], t)));
}
const rgb = (c) => `rgb(${c.join(',')})`;

// ---------- page set-up ----------
function buildMega() {
  const back = $('.backdrop');
  back.innerHTML = CHAPTERS.slice(1, K)
    .map((ch, i) => `<div class="mega" data-k="${i + 1}"><span>${ch.word}</span></div>`)
    .join('');
  megas = $$('.mega', back);
}

// Each giant word gets its own width so it spans the screen: short names stretch, long ones condense.
function fitMega() {
  const portrait = vw / vh < 0.9;
  const maxFs = portrait ? Math.min(vh * 0.16, vw * 0.4) : vh * 0.42;
  for (const m of megas) {
    const targetW = vw * (portrait ? 0.94 : 0.94);
    m.style.fontSize = '100px';
    m.style.fontStretch = '50%';
    const w50 = m.offsetWidth;
    m.style.fontStretch = '125%';
    const w125 = m.offsetWidth;
    const need = (targetW / maxFs) * 100;
    let wd = 50 + ((need - w50) / Math.max(1, w125 - w50)) * 75, fs = maxFs;
    if (wd > 125) {
      wd = 125;
      fs = Math.min(maxFs, (targetW / w125) * 100);
    } else if (wd < 50) {
      wd = 50;
      fs = (targetW / w50) * 100;
    }
    m.style.fontSize = `${fs.toFixed(1)}px`;
    m.style.fontStretch = `${wd.toFixed(1)}%`;
  }
}

function buildRuler() {
  const ol = $('.ruler ol');
  ol.innerHTML = CHAPTERS.slice(1, 9)
    .map((ch, i) => `<li><button type="button" data-k="${i + 1}"><span class="r-year">${ch.year}</span><span class="r-name">${ch.name}</span></button></li>`)
    .join('');
  rulerButtons = $$('button', ol);
  rulerButtons.forEach((b) => b.addEventListener('click', () => go(+b.dataset.k)));
}

function layout() {
  const w = window.innerWidth, h = window.innerHeight;
  // Phone toolbars change the height as you scroll; only a width change should re-flow the trip.
  if (!coarse || w !== vw || !vh) vh = h;
  vw = w;
  Y = [0];
  for (let k = 0; k < K; k++) Y.push(Y[k] + SEG[k] * vh);
  $('#track').style.height = `${Math.round(Y[K] + vh)}px`;
  const portrait = vw / vh < 0.9;
  html.classList.toggle('portrait', portrait);
  const c = $('#stage');
  world.resize(c.clientWidth, c.clientHeight);
  world.setTitle(['Life', 'support'].map((x) => x.toUpperCase()), CHAPTERS[0].mega);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  mcv.width = Math.round(mcv.clientWidth * dpr);
  mcv.height = Math.round(mcv.clientHeight * dpr);
  mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  safeB = parseFloat(getComputedStyle($('.safe-probe')).height) || 0;
  fitMega();
}

function go(k, after) {
  const y = yOf(k);
  if (lenis) {
    const dist = Math.abs(y - window.scrollY) / vh;
    lenis.scrollTo(y, {
      duration: Math.min(3.6, 0.9 + dist * 0.12),
      easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
      onComplete: after,
    });
  } else {
    window.scrollTo({ top: y, behavior: 'instant' });
    after?.();
  }
}

// ---------- loading ----------
async function loadHand() {
  try {
    const res = await fetch('img/hand.jpg');
    if (!res.ok) throw new Error(String(res.status));
    const url = URL.createObjectURL(await res.blob());
    const img = new Image();
    img.src = url;
    try {
      await img.decode();
    } finally {
      URL.revokeObjectURL(url);
    }
    const tex = new Texture(img);
    tex.colorSpace = SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    world.setTexture('hand', tex);
  } catch (err) {
    console.warn("Couldn't load the X-ray print", err);
  }
}

function start(withSound) {
  if (started) return;
  started = true;
  setSound(withSound);
  html.classList.remove('is-loading');
  $$('[data-lock]').forEach((el) => (el.inert = false));
  lenis?.start();
  loader.classList.add('is-gone');
  setTimeout(() => loader.remove(), reduced ? 0 : 900);
}

function setSound(on) {
  const b = $('#sound');
  const show = (v) => {
    b.setAttribute('aria-pressed', String(v));
    $('.sound-state', b).textContent = v ? 'On' : 'Off';
    store.set('lifesupport-sound', v ? '1' : '0');
  };
  show(on);
  // started inside the click, as browsers require; if audio is refused the button says so
  sound.setEnabled(on).then((started) => {
    if (on && !started && sound.enabled) {
      sound.enabled = false;
      show(false);
    }
  });
}

function staticPage() {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = 'css/static.css';
  document.head.append(link);
  html.classList.remove('is-loading');
  html.classList.add('is-static');
  $$('[data-lock]').forEach((el) => (el.inert = false));
  loader.remove();
}

// ---------- the defibrillator ----------
function setUpDefib() {
  const btn = $('#charge');
  const press = () => {
    if (defib.shocked) return;
    defib.holding = true;
    defib.auto = false;
    defib.pressAt = performance.now();
  };
  const release = () => {
    if (!defib.holding) return;
    defib.holding = false;
    defib.lastUp = performance.now();
    if (defib.charge >= 0.98) shockNow();
    else if (performance.now() - defib.pressAt < 300) defib.auto = true; // a tap runs the whole thing
  };
  btn.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    btn.setPointerCapture?.(e.pointerId);
    press();
  });
  btn.addEventListener('pointerup', release);
  btn.addEventListener('pointercancel', release);
  btn.addEventListener('lostpointercapture', release);
  btn.addEventListener('keydown', (e) => {
    if (e.key !== ' ' && e.key !== 'Enter') return;
    e.preventDefault();
    if (!e.repeat) press();
  });
  btn.addEventListener('keyup', (e) => {
    if (e.key !== ' ' && e.key !== 'Enter') return;
    e.preventDefault();
    release();
  });
  // screen readers send a plain click: run the charge and shock for them,
  // flying to the chapter first if the reader is somewhere else on the page
  btn.addEventListener('click', () => {
    if (performance.now() - defib.lastUp < 500 || defib.shocked || defib.holding) return;
    const u = uOf(sCam, 6);
    if (u > -0.1 && u < 1.1) defib.auto = true;
    else go(6 + 0.52 * STAY[6], () => (defib.auto = true));
  });
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
}

function shockNow() {
  if (defib.shocked) return;
  const t = performance.now() / 1000;
  defib.shocked = true;
  defib.charge = 0;
  defib.holding = defib.auto = false;
  world.fx.shockAt = t;
  monitor.shock(t);
  sound.shock();
}

function updateDefib(s, dt) {
  const u = uOf(s, 6);
  if (u < 0.1 && defib.shocked && !defib.holding) {
    // back at the start of the chapter: the heart is fibrillating again
    defib.shocked = false;
    world.fx.shockAt = -1;
  }
  const inChapter = u > -0.1 && u < 1.1;
  if (!inChapter) {
    defib.holding = defib.auto = false;
    defib.charge = Math.max(0, defib.charge - dt * 2);
  } else if (defib.holding) defib.charge = Math.min(1, defib.charge + dt / 1.5);
  else if (defib.auto) {
    defib.charge = Math.min(1, defib.charge + dt / 1.1);
    if (defib.charge >= 1) shockNow();
  } else if (!defib.shocked && u > 0.62) {
    // readers who only scroll see the shock too
    defib.charge = Math.max(defib.charge, smooth(0.62, 0.74, u));
    if (u >= 0.74) shockNow();
  } else defib.charge = Math.max(0, defib.charge - dt * 0.8);

  // what the button and the status line say
  const btn = $('#charge');
  const state = defib.shocked ? 'done' : defib.charge >= 0.98 ? 'full' : defib.holding || defib.auto || defib.charge > 0.02 ? 'charging' : 'idle';
  btn.style.setProperty('--charge', defib.charge.toFixed(3));
  if (btn.dataset.state !== state) {
    btn.dataset.state = state;
    $('.charge-label', btn).textContent = { idle: 'Hold to charge', charging: 'Charging', full: 'Let go to shock', done: 'Shock delivered' }[state];
    btn.setAttribute('aria-disabled', String(state === 'done'));
    const say = { idle: 'The heart is in ventricular fibrillation: quivering, not pumping.', charging: 'Charging.', full: 'Charged. Let go to shock.', done: 'Shock delivered. The heart is beating normally again.' }[state];
    if (say !== defib.said) $('#defib-status').textContent = defib.said = say;
  }
}

// ---------- the monitor ----------
let lastRhythm = '';
function rhythmAt(s) {
  const cur = Math.min(9, Math.floor(s + 0.12));
  if (cur === 6) return defib.shocked ? ['sinus', 84] : ['vf', 0];
  if (cur === 7) return uOf(s, 7) < 0.3 ? ['block', 34] : ['paced', 70];
  return [CHAPTERS[cur].rhythm, CHAPTERS[cur].hr];
}

let frozen = 0;
function drawMonitor(s, t, col) {
  const w = mcv.clientWidth, h = mcv.clientHeight;
  mctx.clearRect(0, 0, w, h);
  const portrait = html.classList.contains('portrait');
  // big across the title, then docked in the monitor strip at the bottom
  const dock = smooth(0.05, 0.5, s);
  const hero = { x: 0, w, y: h * (portrait ? 0.79 : 0.8), h: h * (portrait ? 0.07 : 0.09) };
  const dx = portrait ? 16 : Math.max(300, w * 0.24), dr = portrait ? 104 : 190;
  const docked = { x: dx, w: w - dx - dr, y: h - safeB - (portrait ? 22 : 30), h: portrait ? 13 : 18 };
  const band = {
    x: lerp(hero.x, docked.x, dock),
    w: lerp(hero.w, docked.w, dock),
    y: lerp(hero.y, docked.y, dock),
    h: lerp(hero.h, docked.h, dock),
  };
  if (reduced && t - frozen > 6) frozen = t;
  const resp = near(s, 4);
  monitor.draw(mctx, band, {
    color: col.trace,
    dur: lerp(portrait ? 5 : 8, portrait ? 4 : 6, dock),
    now: reduced ? frozen : t,
    width: lerp(2.6, 1.6, dock),
    resp,
    respColor: col.resp,
  });
}

// ---------- every frame ----------
let last = 0, lastC = {}, lastCurrent = -1, wasMoving = false, flashO = -1;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
  last = now;
  lenis?.raf(now);
  const t = now / 1000;
  const target = sOf(window.scrollY);
  sCam = reduced ? target : lerp(sCam, target, 1 - Math.exp(-dt * 8));
  if (Math.abs(sCam - target) < 1e-4) sCam = target;
  const s = sCam;

  updateDefib(s, dt);
  const fx = world.fx;
  fx.charge = defib.charge;
  fx.knock = near(s, 8) * (0.5 + 0.5 * Math.sin(t * 2 * Math.PI * 1.1));
  world.update(s, dt, t);
  // at the very end the 3D gives way to the white page
  const so = 1 - smooth(K - 0.08, K - 0.01, s);
  if (stageEl._o !== so) stageEl.style.opacity = (stageEl._o = so).toFixed(3);
  if (so > 0) world.render();

  // heart signal
  const [kind, hr] = rhythmAt(s);
  monitor.setRhythm(kind, hr);
  if (kind !== lastRhythm) {
    lastRhythm = kind;
    $('#rhythm').textContent = RHYTHM_NAME[kind];
  }
  const cur = Math.min(9, Math.floor(s + 0.12));
  for (const e of monitor.update(t)) {
    if (!started) continue;
    world.beat(e === 'paced' ? 'paced' : 'sinus', t);
    if (cur === 1) sound.heart(near(s, 1));
    else sound.beep(CHAPTERS[cur].beep, e === 'paced');
  }
  if (started && kind === 'vf' && near(s, 6) > 0.5) sound.alarm();

  const col = paint(s, t);
  drawMonitor(s, t, col);

  if (started) {
    const u3 = uOf(s, 3);
    sound.frame({
      room: 1,
      bellows: near(s, 4),
      breath: world.devices[4].breath,
      charge: near(s, 6) > 0.3 ? defib.charge : 0,
      spin: near(s, 3) * smooth(0.18, 0.36, u3) * (1 - smooth(0.7, 0.9, u3) * 0.6),
      fire: near(s, 3) * smooth(0.38, 0.42, u3) * (1 - smooth(0.6, 0.64, u3)),
      pump: near(s, 5),
      mri: near(s, 8) * (1 - smooth(8.75, 8.95, s)),
    });
    const k = Math.min(Math.floor(s), K - 1), f = s - k;
    const moving = f > STAY[k] + 0.02 && f < 0.98;
    if (moving && !wasMoving) sound.whoosh(0.8);
    wasMoving = moving;
  }
}

function colorsAt(s) {
  const k = Math.min(Math.floor(s), K - 1), f = s - k;
  const w = f <= STAY[k] ? 0 : smooth(0, 1, ease(k, f));
  const A = CHAPTERS[k], B = CHAPTERS[Math.min(k + 1, 9)];
  const at = (key) => mix(A[key], B[key], s >= K ? 1 : w);
  const out = { field: at('field'), mega: at('mega'), ink: at('ink'), dim: at('dim'), trace: rgb(at('trace')) };
  // the defibrillator's word fills with charge and goes white at the shock
  const n6 = near(s, 6);
  if (n6 > 0) {
    const since = world.fx.shockAt >= 0 ? performance.now() / 1000 - world.fx.shockAt : 99;
    const burst = since < 1.2 ? Math.exp(-since * 3) : 0;
    const amber = [255, 178, 30];
    out.mega = out.mega.map((x, i) => Math.round(lerp(lerp(x, amber[i], defib.charge * 0.55 * n6), 255, burst * 0.85 * n6)));
  }
  // the breathing trace: amber, dark enough to read on the pale ward green
  const lum = (out.field[0] * 0.3 + out.field[1] * 0.59 + out.field[2] * 0.11) / 255;
  out.resp = lum > 0.5 ? '#7a5200' : '#f4d35e';
  return out;
}

function paint(s, t) {
  const col = colorsAt(s);
  for (const key of ['field', 'mega', 'ink', 'dim']) {
    const v = rgb(col[key]);
    if (lastC[key] !== v) {
      lastC[key] = v;
      html.style.setProperty(`--${key}`, v);
      if (key === 'field') {
        world.setField(v);
        $('meta[name="theme-color"]').content = v;
      }
    }
  }
  if (lastC.trace !== col.trace) html.style.setProperty('--trace', (lastC.trace = col.trace));
  // the iron lung ward fades into the colour field
  world.setWard(col.field.map((x) => x / 255));

  // giant words
  for (const m of megas) {
    const k = +m.dataset.k;
    const u = k === K ? 0.5 : uOf(s, k);
    const o = k === K ? smooth(K - 0.12, K - 0.02, s) : smooth(-0.14, 0.02, u) * (1 - smooth(1.0, 1.14, u));
    if (o <= 0.001) {
      if (m._o !== 0) {
        m._o = 0;
        m.style.visibility = 'hidden';
      }
      continue;
    }
    m._o = o;
    m.style.visibility = 'visible';
    m.style.opacity = o.toFixed(3);
    m.style.transform = `translate(-50%, -50%) scale(${(1 + (u - 0.5) * 0.05).toFixed(4)})`;
  }

  // the text beats
  for (const b of beats) {
    const u = b._c === K ? (s >= K - 0.08 ? 1 : -1) : uOf(s, b._c);
    const [a, z] = b._at;
    // each beat is gone before the next arrives, so no two blocks of text ever overlap
    const o = b._c === K ? smooth(K - 0.1, K - 0.02, s) : smooth(a + 0.004, a + 0.05, u) * (1 - smooth(z - 0.05, z - 0.004, u));
    if (Math.abs((b._o ?? -1) - o) < 0.002) continue;
    b._o = o;
    b.style.opacity = o.toFixed(3);
    const shift = reduced ? 0 : (1 - o) * (u < a + 0.01 ? 18 : -18);
    b.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0)`;
    b.classList.toggle('is-on', o > 0.5);
  }

  // readouts
  const k = Math.min(Math.floor(s), K - 1), f = s - k;
  let year;
  if (s >= K - 0.02) year = THIS_YEAR;
  else if (k === 0) year = CHAPTERS[1].year;
  else if (f <= STAY[k]) year = CHAPTERS[k].year;
  else if (k + 1 === K) year = Math.round(lerp(CHAPTERS[k].year, THIS_YEAR, ease(k, f)));
  else year = Math.round(lerp(CHAPTERS[k].year, CHAPTERS[k + 1].year, ease(k, f)));
  const life = s >= K - 0.02 ? LIFE_LATEST[1] : lifeAt(Math.min(year, LIFE_LATEST[0]));
  setText('#year', String(year));
  setText('#life', String(Math.round(life)));
  const rate = monitor.rate;
  setText('#hr', !rate ? '–––' : String(rate)); // no reading in VF or the pause after a shock
  const ro = smooth(0.25, 0.6, s);
  const r = $('.readouts');
  if (r._o !== ro) {
    r.style.opacity = (r._o = ro).toFixed(3);
    html.classList.toggle('is-docked', ro > 0.5);
  }

  // the stop you're at, switching halfway through each trip
  const current = s < 0.6 ? 0 : s >= K - 0.1 ? 9 : k + (f > (1 + STAY[k]) / 2 ? 1 : 0);
  if (current !== lastCurrent) {
    rulerButtons.forEach((btn, i) => (i + 1 === current ? btn.setAttribute('aria-current', 'step') : btn.removeAttribute('aria-current')));
    lastCurrent = current;
  }
  const fill = `scaleX(${clamp01((s - 1) / 7).toFixed(4)})`;
  if (fillEl._t !== fill) fillEl.style.transform = fillEl._t = fill;

  // the shock's flash
  const since = world.fx.shockAt >= 0 ? t - world.fx.shockAt : 99;
  const fo = reduced ? 0 : since < 0.7 ? Math.exp(-since * 7) * 0.8 * near(s, 6) : 0;
  if (Math.abs(fo - flashO) > 0.003) $('.flash').style.opacity = (flashO = fo).toFixed(3);

  paintTags();
  if (s > K - 0.3) paintCounters();
  return col;
}

const texts = {};
function setText(sel, v) {
  if (texts[sel] === v) return;
  texts[sel] = v;
  $(sel).textContent = v;
}

function paintTags() {
  const layer = $('.tags');
  const seen = new Set();
  for (const l of world.labels) {
    seen.add(l.id);
    let el = tags.get(l.id);
    if (!el) {
      el = document.createElement('div');
      el.className = 'tag';
      el.innerHTML = '<span class="tag-dot"></span><span class="tag-line"></span><span class="tag-text"></span>';
      $('.tag-text', el).textContent = l.text;
      layer.append(el);
      tags.set(l.id, el);
    }
    const left = l.x > vw * 0.6;
    el.classList.toggle('is-left', left);
    el.style.opacity = l.o.toFixed(3);
    el.style.transform = `translate3d(${l.x.toFixed(1)}px, ${l.y.toFixed(1)}px, 0)`;
  }
  for (const [id, el] of tags) if (!seen.has(id)) {
    el.remove();
    tags.delete(id);
  }
}

const nf = new Intl.NumberFormat();
function paintCounters() {
  const secs = (performance.now() - t0) / 1000;
  for (const el of $$('[data-rate]')) {
    const v = Math.floor(secs * RATES[el.dataset.rate]);
    const txt = nf.format(v);
    if (el._t !== txt) el.textContent = el._t = txt;
  }
}

// ---------- start ----------
async function boot() {
  history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);
  html.classList.add('is-loading');
  $$('[data-lock]').forEach((el) => (el.inert = true));
  window.__ls = { ready: false };

  $('#start-sound').addEventListener('click', () => start(true));
  $('#start-quiet').addEventListener('click', () => start(false));
  $('#sound').addEventListener('click', () => setSound($('#sound').getAttribute('aria-pressed') !== 'true'));
  document.addEventListener('visibilitychange', () => sound.hide(document.hidden));
  $('#life-now').textContent = String(Math.round(LIFE_LATEST[1]));

  const status = $('#loader-status'), bar = $('.meter span');
  const step = (p, msg) => {
    bar.style.transform = `scaleX(${p})`;
    $('.meter').setAttribute('aria-valuenow', String(Math.round(p * 100)));
    if (msg) status.textContent = msg;
  };
  step(0.15, 'Loading the type');
  const fonts = Promise.all(['900 100px Saira', '400 20px Newsreader', 'italic 400 20px Newsreader'].map((f) => document.fonts?.load(f).catch(() => {})));
  await Promise.race([fonts, new Promise((r) => setTimeout(r, 4000))]);
  step(0.45, 'Building the machines');
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));

  try {
    world = new World($('#stage'), { reduced, coarse });
  } catch (err) {
    console.warn('WebGL is unavailable', err);
    staticPage();
    return;
  }
  beats = $$('.beat');
  for (const b of beats) {
    b._c = +b.closest('.chapter').dataset.c;
    b._at = (b.dataset.at || '0,1').split(',').map(Number);
  }
  fillEl = $('.ruler-fill');
  stageEl = $('#stage');
  buildMega();
  buildRuler();
  setUpDefib();
  layout();

  if (!reduced) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true, autoRaf: false });
    lenis.stop();
  }
  let pending = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(() => {
      const s = sCam, oldVh = vh;
      layout();
      if (vh !== oldVh) {
        if (lenis) lenis.scrollTo(yOf(s), { immediate: true, force: true });
        else window.scrollTo(0, yOf(s));
      }
    });
  });
  $('.skip').addEventListener('click', (e) => {
    e.preventDefault();
    go(K, () => $('#again').focus({ preventScroll: true }));
  });
  $('#home').addEventListener('click', (e) => {
    e.preventDefault();
    go(0);
  });
  $('#again').addEventListener('click', () => go(0, () => $('#home').focus({ preventScroll: true })));
  // Keyboard users who tab into a chapter's controls are flown to them.
  // A beat already on screen stays put, so clicking its button never moves the page.
  $('main').addEventListener('focusin', (e) => {
    const b = e.target.closest('.beat');
    if (!b || (b._o ?? 0) > 0.5) return;
    const [a, z] = b._at;
    go(b._c >= K ? K : b._c + Math.min(0.95, Math.max(0.05, (a + z) / 2)) * STAY[b._c]);
  });
  window.__ls.jump = (s) => {
    const y = yOf(s);
    if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
    else window.scrollTo(0, y);
    sCam = s;
  };
  window.__ls.shock = shockNow;
  window.__ls.s = () => sCam;
  window.__ls.audio = () => sound.ctx?.state || 'none';

  requestAnimationFrame(frame);
  step(0.7, 'Developing the X-ray');
  await loadHand();
  try {
    await world.renderer.compileAsync(world.scene, world.camera);
  } catch {
    /* compiling early is only a nicety */
  }
  step(1, 'Ready when you are.');
  $('.loader-actions').hidden = false;
  window.__ls.ready = true;
  if (SHOT) start(false);
  else (store.get('lifesupport-sound') === '0' ? $('#start-quiet') : $('#start-sound')).focus();
}

boot();
