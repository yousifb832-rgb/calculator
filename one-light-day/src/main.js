import Lenis from 'lenis';
import { Texture } from 'three';
import { World, K, ease } from './world.js';
import { Sound } from './sound.js';
import { makeEphemeris, C_KM_S, AU_KM, clock, kmText, phrase, short, until } from './time.js';
import { SIZES } from './manifest.js';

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

const WORLDS = ['moon', 'sun', 'mars', 'jupiter', 'saturn', 'neptune'];
const NAMES = {
  earth: 'Earth', moon: 'Moon', sun: 'Sun', mars: 'Mars', jupiter: 'Jupiter', saturn: 'Saturn',
  neptune: 'Neptune', heliopause: 'Heliopause', voyager1: 'Voyager 1',
};
// Every stop lends its colour to the big words and the headings.
const TINTS = {
  earth: '#f6e2c6', moon: '#d3cec6', sun: '#ffb45f', mars: '#f08a5c', jupiter: '#ebc9a1', saturn: '#eed9a5',
  neptune: '#86a4ff', heliopause: '#c0a9ff', voyager1: '#eec870', lookback: '#a9d3ff', finale: '#a9d3ff',
};
// Scroll length of each leg in screen heights. The long, empty stretch after Neptune is on purpose.
const SEG = [1.5, 1.35, 1.35, 1.35, 1.35, 1.35, 3.4, 1.6, 1.3, 1.1];
const QUIET_AT = [0.2, 0.38, 0.56, 0.74];
const HELIO_S = (121.6 * AU_KM) / C_KM_S; // where Voyager 1 crossed the heliopause, as light-time
// Ambient low-pass cutoff along the trip: open near home, muffled in interstellar space.
const CUTOFF = [[0, 16000], [1, 11000], [5, 5200], [6, 2600], [6.4, 1500], [7, 1300], [7.4, 820], [9, 820], [10, 1300]];

const CRITICAL = [
  'tex/earth_day.jpg', 'tex/earth_clouds.jpg', 'tex/earth_night.jpg', 'tex/earth_spec.jpg', 'tex/milkyway.jpg',
  'audio/ambient.mp3', 'audio/quindar.mp3', 'audio/whoosh.mp3',
];
const LAZY = [
  'tex/moon.jpg', 'tex/sun.jpg', 'tex/mars.jpg', 'tex/jupiter.jpg', 'tex/saturn.jpg', 'tex/saturn_ring.png',
  'tex/neptune.jpg', 'audio/hit.mp3', 'audio/static.mp3', 'audio/boom.mp3', 'models/voyager.gltf.json',
];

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
      /* storage can be blocked; the page still works without it */
    }
  },
};

const sound = new Sound();
const loader = $('#loader');
let world, eph, lenis;
let order, keys, T, sec;
let panels = [], quiets = [], megas = [], rulerButtons = [];
let cw = 0, ch = 0;
const homeEl = $('.home'), clockEl = $('#clock'), kmEl = $('#km'), fillEl = $('.ruler-fill');
let Y = [], vh = 0, vw = 0;
let sCam = 0, started = false;

// ---------- scroll <-> trip position ----------
function sOf(y) {
  if (y <= 0) return 0;
  for (let k = 0; k < K; k++) if (y < Y[k + 1]) return k + (y - Y[k]) / (Y[k + 1] - Y[k]);
  return K;
}

function yOf(s) {
  const k = Math.min(Math.floor(s), K - 1);
  return Y[k] + (s - k) * (Y[k + 1] - Y[k]);
}

// Light-time of the signal's leading edge, interpolated in log space between stops.
function lightTime(s) {
  const k = Math.min(Math.floor(s), K - 1), u = ease(k, s - k);
  if (k >= 8) return T[8];
  const a = T[k], b = T[k + 1];
  if (a <= 0) return b * u;
  return Math.exp(lerp(Math.log(a), Math.log(b), u));
}

function cutoffAt(s) {
  for (let i = 1; i < CUTOFF.length; i++) {
    const [s1, h1] = CUTOFF[i];
    if (s <= s1) {
      const [s0, h0] = CUTOFF[i - 1];
      return Math.exp(lerp(Math.log(h0), Math.log(h1), (s - s0) / (s1 - s0)));
    }
  }
  return CUTOFF[CUTOFF.length - 1][1];
}

function mixHex(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (p, sh) => (p >> sh) & 255;
  const c = [16, 8, 0].map((sh) => Math.round(lerp(ch(pa, sh), ch(pb, sh), t)));
  return `rgb(${c.join(',')})`;
}

// ---------- page set-up ----------
function fillText() {
  for (const el of $$('[data-phrase]')) el.textContent = phrase(sec[el.dataset.phrase]);
}

function arrangePanels() {
  const main = $('main');
  for (const [k, id] of keys.entries()) {
    const p = $(`.panel[data-id="${id}"]`);
    if (!p) continue;
    p.dataset.k = k;
    // Odd stops put their world on the right, so the words go left, and the other way round.
    p.dataset.side = k >= 1 && k <= 6 && k % 2 === 0 ? 'right' : 'left';
    main.append(p); // reading order follows the trip
    if (id === 'neptune') quiets.forEach((q) => main.append(q));
  }
  panels = $$('.panel');
}

function buildMega() {
  const words = [['One', 'light-day'], ...order.map((id) => [NAMES[id]]), ['Heliopause'], ['Voyager 1']];
  const back = $('.backdrop');
  // Names sit on the side away from their world, so the world can overlap the end of the word.
  const align = (k) => (k === 0 || k === 7 ? 'center' : k === 8 || k % 2 ? 'left' : 'right');
  back.innerHTML = words
    .map((w, k) => `<div class="mega" data-k="${k}" data-align="${align(k)}" style="color:${TINTS[keys[k]]}">${w.map((x) => `<span>${x}</span>`).join(' ')}</div>`)
    .join('');
  megas = $$('.mega', back);
}

// Each big word gets its own width axis so it spans the screen: short names stretch, long ones condense.
function fitMega() {
  const portrait = vw / vh < 0.9;
  const maxFs = portrait ? Math.min(vh * 0.2, vw * 0.42) : vh * 0.46;
  for (const m of megas) {
    const centred = portrait || m.dataset.align === 'center';
    m._x = centred ? '-50%' : '0';
    const targetW = vw * (portrait ? 0.9 : centred ? 0.92 : 0.68);
    m.style.fontSize = '100px';
    m.style.fontStretch = '62%';
    const w62 = m.offsetWidth;
    m.style.fontStretch = '125%';
    const w125 = m.offsetWidth;
    const need = (targetW / maxFs) * 100;
    let wd = 62 + ((need - w62) / Math.max(1, w125 - w62)) * 63, fs = maxFs;
    if (wd > 125) wd = 125;
    else if (wd < 62) {
      wd = 62;
      fs = (targetW / w62) * 100;
    }
    m.style.fontSize = `${fs.toFixed(1)}px`;
    m.style.fontStretch = `${wd.toFixed(1)}%`;
  }
}

function buildRuler() {
  const stops = [['earth', 0], ...order.map((id) => [id, sec[id]]), ['heliopause', HELIO_S], ['voyager1', sec.voyager1]];
  const label = (id, t) => (id === 'earth' ? '0 s' : id === 'heliopause' ? 'about 17 h' : short(t));
  $('.ruler ol').innerHTML = stops
    .map(([id, t], k) => `<li><button type="button" data-k="${k}"><span class="r-name">${NAMES[id]}</span><span class="r-time">${label(id, t)}</span></button></li>`)
    .join('');
  rulerButtons = $$('.ruler button');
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
  html.classList.toggle('portrait', vw / vh < 0.9);
  const c = $('#stage');
  cw = c.clientWidth;
  ch = c.clientHeight;
  world.resize(cw, ch);
  fitMega();
}

function go(k, after) {
  const y = Y[k];
  if (lenis) {
    const dist = Math.abs(y - window.scrollY) / vh;
    lenis.scrollTo(y, {
      duration: Math.min(3.4, 0.9 + dist * 0.17),
      easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
      onComplete: after,
    });
  } else {
    window.scrollTo({ top: y, behavior: 'instant' });
    after?.();
  }
}

// ---------- loading ----------
async function fetchBytes(url, onBytes) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  if (!res.body?.getReader) {
    const buf = await res.arrayBuffer();
    onBytes(buf.byteLength);
    return buf;
  }
  const reader = res.body.getReader(), parts = [];
  let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    n += value.length;
    onBytes(value.length);
  }
  const out = new Uint8Array(n);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out.buffer;
}

async function toTexture(buf, type) {
  const url = URL.createObjectURL(new Blob([buf], { type }));
  const img = new Image();
  img.src = url;
  try {
    await img.decode();
  } finally {
    URL.revokeObjectURL(url);
  }
  return new Texture(img);
}

async function load(file, onBytes = () => {}) {
  try {
    const buf = await fetchBytes(file, onBytes);
    const name = file.split('/').pop().split('.')[0];
    if (file.startsWith('tex/')) {
      const tex = await toTexture(buf, file.endsWith('.png') ? 'image/png' : 'image/jpeg');
      world.setTexture(name, tex);
      world.renderer.initTexture(tex); // upload now, not mid-scroll
    } else if (file.startsWith('audio/')) await sound.add(name, buf);
    else await world.setVoyager(buf);
  } catch (err) {
    console.warn(`Couldn't load ${file}`, err);
  }
}

async function pool(items, n, fn) {
  const queue = [...items];
  await Promise.all(Array.from({ length: n }, async () => {
    while (queue.length) await fn(queue.shift());
  }));
}

async function loadAll() {
  const meter = $('.meter'), bar = $('.meter span'), status = $('#loader-status');
  const total = CRITICAL.reduce((n, f) => n + (SIZES[f] || 0), 0) || 1;
  let got = 0;
  const bump = (n) => {
    got += n;
    const p = Math.min(100, Math.round((got / total) * 100));
    bar.style.transform = `scaleX(${p / 100})`;
    meter.setAttribute('aria-valuenow', p);
    status.textContent = `Loading Earth, ${p}%`;
  };
  await pool(CRITICAL, 4, (f) => load(f, bump));
  status.textContent = 'Ready when you are.';
  $('.loader-actions').hidden = false;
  if (params.has('shot')) start(false);
  else (store.get('olday-sound') === '0' ? $('#start-quiet') : $('#start-sound')).focus();
  await pool(LAZY, 3, (f) => load(f));
  try {
    await world.renderer.compileAsync(world.scene, world.camera);
  } catch {
    /* compiling early is only a nicety */
  }
  window.__olday.ready = true;
}

function start(withSound) {
  if (started) return;
  started = true;
  setSound(withSound);
  html.classList.remove('is-loading');
  $$('[data-lock]').forEach((el) => (el.inert = false));
  lenis?.start();
  loader.classList.add('is-gone');
  setTimeout(() => loader.remove(), reduced ? 0 : 1000);
}

function setSound(on) {
  sound.setEnabled(on);
  const b = $('#sound');
  b.setAttribute('aria-pressed', String(on));
  $('.sound-state', b).textContent = on ? 'On' : 'Off';
  store.set('olday-sound', on ? '1' : '0');
}

function showLoadError(msg) {
  $('#loader-status').textContent = msg;
  $('.meter').hidden = true;
  const actions = $('.loader-actions');
  actions.hidden = false;
  $$('button', actions).forEach((b) => (b.hidden = b.id !== 'reload'));
  $('#reload').focus();
}

function staticPage() {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = 'css/static.css';
  document.head.append(link);
  html.classList.remove('is-loading');
  $$('[data-lock]').forEach((el) => (el.inert = false));
  loader.remove();
}

// ---------- every frame ----------
let last = 0, lastStop = 0, wasMoving = false, lastHz = 0, lastTint = '', lastClock = '', lastKm = '', lastCurrent = -1;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
  last = now;
  lenis?.raf(now);
  const target = sOf(window.scrollY);
  sCam = reduced ? target : lerp(sCam, target, 1 - Math.exp(-dt * 9));
  if (Math.abs(sCam - target) < 1e-4) sCam = target;
  T[8] = T[9] = T[10] = eph.seconds('voyager1', Date.now());
  world.update(sCam, dt, now / 1000);
  world.render();
  paint(sCam);
  listen(sCam);
}

function paint(s) {
  const y = yOf(s);
  for (const p of panels) {
    const o = 1 - smooth(0.22, 0.36, Math.abs(y - Y[+p.dataset.k]) / vh);
    if (p._o !== o) {
      p._o = o;
      p.style.opacity = o.toFixed(3);
      p.classList.toggle('is-on', o > 0.5);
    }
  }
  quiets.forEach((q, i) => {
    const at = Y[6] + QUIET_AT[i] * (Y[7] - Y[6]);
    const o = 1 - smooth(0.16, 0.28, Math.abs(y - at) / vh);
    if (q._o !== o) {
      q._o = o;
      q.style.opacity = o.toFixed(3);
    }
  });
  for (const m of megas) {
    const d = (y - Y[+m.dataset.k]) / vh;
    const o = 1 - smooth(0.2, 0.46, Math.abs(d));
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
    // Words drift toward you with the trip, slower than the worlds in front of them.
    m.style.transform = `translate(${m._x}, -50%) scale(${(1 + d * 0.08).toFixed(4)})`;
  }

  const k = Math.min(Math.floor(s), K - 1), u = ease(k, s - k);
  const tint = mixHex(TINTS[keys[k]], TINTS[keys[k + 1]], u);
  if (tint !== lastTint) html.style.setProperty('--tint', (lastTint = tint));

  const lt = lightTime(s);
  const c = clock(lt), km = kmText(lt * C_KM_S);
  if (c !== lastClock) clockEl.textContent = lastClock = c;
  if (km !== lastKm) kmEl.textContent = lastKm = km;

  const current = Math.min(8, Math.round(s));
  if (current !== lastCurrent) {
    rulerButtons.forEach((b, i) => (i === current ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
    lastCurrent = current;
  }
  fillEl.style.transform = `scaleX(${(Math.min(s, 8) / 8).toFixed(4)})`;

  // Label the pale dot once we turn around.
  const h = world.home, ho = h.ahead ? h.on : 0;
  if (homeEl._o !== ho) homeEl.style.opacity = (homeEl._o = ho).toFixed(3);
  if (ho > 0) homeEl.style.transform = `translate(${((h.x * 0.5 + 0.5) * cw).toFixed(1)}px, ${((-h.y * 0.5 + 0.5) * ch).toFixed(1)}px)`;
}

function listen(s) {
  const events = world.takeEvents();
  if (!started) return;
  for (const e of events) {
    if (e === 'heliopause') {
      sound.play('hit', { gain: 0.75, gap: 1 });
      sound.play('static', { gain: 0.4, gap: 1, delay: 0.04 });
    } else if (e === 'arrived') sound.play('quindar', { gain: 0.6, gap: 0 });
  }
  const near = Math.round(s);
  const stop = Math.abs(s - near) < 0.05 ? near : -1;
  if (stop !== lastStop) {
    if (stop === 8) sound.play('boom', { gain: 0.55, gap: 2 });
    else if (stop >= 1 && stop < 8) sound.play('quindar', { gain: 0.45, gap: 1.5 });
    lastStop = stop;
  }
  const k = Math.min(Math.floor(s), K - 1), u = ease(k, s - k);
  const moving = k < 8 && u > 0.06 && u < 0.94;
  if (moving && !wasMoving) sound.play('whoosh', { gain: 0.4, gap: 1.4, rate: k === 6 ? 0.8 : 1 });
  wasMoving = moving;
  const hz = cutoffAt(s);
  if (!lastHz || Math.abs(Math.log(hz / lastHz)) > 0.03) sound.cutoff((lastHz = hz));
}

// ---------- the message ----------
const fmt = (o) => new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit', ...o });
const FMT = { exact: [fmt({ second: '2-digit' }), fmt({ weekday: 'short', second: '2-digit' })], rough: [fmt({}), fmt({ weekday: 'short' })] };
// Clock time of t, with the weekday when it isn't today. Rough times (the heliopause) stop at the minute.
const when = (t, rough = false) => FMT[rough ? 'rough' : 'exact'][new Date(t).toDateString() === new Date().toDateString() ? 0 : 1].format(t);
let sent = null, rows = [];

function arrivals(t0) {
  // Solve for when the signal meets each world: they keep moving while it travels.
  const at = (id) => t0 + eph.seconds(id, t0 + eph.seconds(id, t0) * 1000) * 1000;
  const list = WORLDS.map((id) => ({ id, t: at(id) }));
  list.push({ id: 'heliopause', t: t0 + HELIO_S * 1000, about: true }, { id: 'voyager1', t: at('voyager1') });
  return list.sort((a, b) => a.t - b.t);
}

function showBoard(rec) {
  sent = rec;
  rows = arrivals(rec.sent);
  $('#send').hidden = true;
  $('.finale-intro').hidden = true;
  $('#message').classList.add('has-board');
  $('#board').hidden = false;
  $('#sent-text').textContent = rec.text;
  const at = $('#sent-at');
  at.dateTime = new Date(rec.sent).toISOString();
  at.textContent = when(rec.sent);
  $('#arrivals tbody').innerHTML = rows
    .map((r) => `<tr><th scope="row">${NAMES[r.id]}</th><td>${r.about ? 'about ' : ''}${when(r.t, r.about)}</td><td class="status"></td></tr>`)
    .join('');
  tick();
}

function tick() {
  if (!sent) return;
  const now = Date.now();
  $$('#arrivals tbody tr').forEach((tr, i) => {
    const r = rows[i], done = now >= r.t;
    tr.classList.toggle('is-past', done);
    tr.cells[2].textContent = done ? (r.id === 'voyager1' ? 'Caught up' : 'Passed') : until((r.t - now) / 1000);
  });
  $('#sent-km').textContent = kmText(((now - sent.sent) / 1000) * C_KM_S);
}

function setUpMessage() {
  const form = $('#send'), input = $('#msg');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = input.value.trim() || input.placeholder; // an empty box sends the suggestion
    const rec = { text, sent: Date.now() };
    store.set('olday-sent', JSON.stringify(rec));
    showBoard(rec);
    world?.transmit();
    sound.play('quindar', { gain: 0.6, gap: 0 });
    sound.play('quindar', { gain: 0.6, gap: 0, delay: 0.28 });
    sound.play('boom', { gain: 0.35, gap: 0, delay: 0.1 });
    $('#message').scrollTop = 0; // keep the title in view; the schedule follows below it
    $('#board').focus({ preventScroll: true });
  });
  $('#again').addEventListener('click', () => {
    $('#board').hidden = true;
    $('#message').classList.remove('has-board');
    $('.finale-intro').hidden = false;
    form.hidden = false;
    input.value = '';
    input.focus();
  });
  try {
    const rec = JSON.parse(store.get('olday-sent'));
    if (rec?.text && Number.isFinite(rec.sent)) showBoard(rec);
  } catch {
    /* nothing saved yet */
  }
  setInterval(tick, 500);
}

// ---------- start ----------
async function boot() {
  history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);
  html.classList.add('is-loading');
  $$('[data-lock]').forEach((el) => (el.inert = true));
  quiets = $$('.quiet');
  window.__olday = { ready: false };

  $('#start-sound').addEventListener('click', () => start(true));
  $('#start-quiet').addEventListener('click', () => start(false));
  $('#reload').addEventListener('click', () => location.reload());
  $('#sound').addEventListener('click', () => setSound($('#sound').getAttribute('aria-pressed') !== 'true'));
  document.addEventListener('visibilitychange', () => sound.hide(document.hidden));

  const fonts = document.fonts?.load('700 100px Archivo').catch(() => {}) ?? Promise.resolve();
  try {
    const res = await fetch('data/ephemeris.json');
    if (!res.ok) throw new Error(String(res.status));
    eph = makeEphemeris(await res.json());
  } catch {
    showLoadError("The distance data didn't load. Check your connection, then reload the page.");
    return;
  }
  const now = Date.now();
  sec = Object.fromEntries([...WORLDS, 'voyager1'].map((id) => [id, eph.seconds(id, now)]));
  order = [...WORLDS].sort((a, b) => sec[a] - sec[b]);
  keys = ['earth', ...order, 'heliopause', 'voyager1', 'lookback', 'finale'];
  T = [0, ...order.map((id) => sec[id]), HELIO_S, sec.voyager1, sec.voyager1, sec.voyager1];
  fillText();
  arrangePanels();
  setUpMessage();

  try {
    world = new World($('#stage'), { order, reduced, coarse });
  } catch (err) {
    console.warn('WebGL is unavailable', err);
    staticPage();
    return;
  }
  buildMega();
  buildRuler();
  await fonts;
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
    go(K, () => $('#msg').focus({ preventScroll: true }));
  });
  $('#home').addEventListener('click', () => go(0));
  // Keyboard users who tab into a stop's text are flown to it.
  $('main').addEventListener('focusin', (e) => {
    const p = e.target.closest('.panel');
    if (p && Math.abs(window.scrollY - Y[+p.dataset.k]) > vh * 0.2) go(+p.dataset.k);
  });
  window.__olday.jump = (s) => {
    const y = yOf(s);
    if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
    else window.scrollTo(0, y);
    sCam = s;
  };

  requestAnimationFrame(frame);
  loadAll();
}

boot();
