// The panel, the dialogs and the words on the stage. Reads the state, sends actions to G.
import { REALMS, NODES, PATHS, ZONES, SLOTS, GRADES, AFFIXES, RELICS, TECHS, PILLS, EVENTS, HELP } from './data.js';
import * as E from './engine.js';

export const $ = id => document.getElementById(id);
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// Keeps "+12%" and "3 / 9" reading left to right inside Arabic text.
export const iso = s => String(s).replace(/[+−×-]?\d[\d.,:]*(e[+-]?\d+)?%?/g, m => `\u2066${m}\u2069`);
const F = n => iso(E.fmt(n)), pc = v => iso(`${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.round(Math.abs(v) * 10) / 10}%`);
const BY = Object.fromEntries(NODES.map(n => [n.id, n]));
const plural = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n >= 3 && n <= 10 ? iso(`${n} ${few}`) : iso(`${n} ${many}`);
const points = n => plural(n, 'نقطة واحدة', 'نقطتان', 'نقاط', 'نقطة');

const ICON = {
  chi: '<path d="M12 21c-5 0-8-3-8-7 0-5 6-6 5-11 4 2 7 6 6 9 1 0 2-1 2-2 2 2 3 4 3 5 0 4-3 6-8 6z"/>',
  tree: '<circle cx="12" cy="5" r="3"/><path d="M12 8v7M12 10L5 14M12 10l7 4M12 15l-5 6M12 15l5 6"/>',
  wild: '<path d="M2 20L9 7l4 6 3-4 6 11zM9 7l2-3"/>',
  bag: '<path d="M4 20L16 8M14 4l6 6M12 6l6 6M4 20l1-4M4 20l4-1M8 14l2 2"/>',
  furnace: '<path d="M5 9h14l-1 7a4 4 0 01-4 3h-4a4 4 0 01-4-3zM4 9h16M8 19l-1 3M16 19l1 3M9 5c0-2 2-1 2-3M13 6c0-2 2-1 2-3"/>',
};
export const TABS = [['chi', 'الصقل'], ['tree', 'المسارات'], ['wild', 'البرّية'], ['bag', 'الكنوز'], ['furnace', 'المرجل']];
const LOCK = { tree: 'المسارات تنفتح مع أول طبقة تصعدها', wild: 'البرّية تنفتح عند الطبقة الثانية', bag: 'اهزم وحشاً في البرّية أولاً', furnace: 'المرجل يحتاج أعشاباً من البرّية' };
export function unlocked(S, tab) {
  const later = S.realm > 0 || S.lives > 1;
  if (tab === 'tree') return later || S.stage > 0; if (tab === 'wild') return later || S.stage > 0;
  if (tab === 'bag') return later || S.stats.kills > 0; if (tab === 'furnace') return later || S.herbs > 0 || !!S.seen.furnace;
  return true;
}

export function art(it) {
  const c = GRADES[it.g].color, v = it.id % 3, dark = `color-mix(in srgb,${c} 45%,#04202a)`;
  const P = {
    sword: [`<path d="M33 4l3 3-19 23-4-4z" fill="${c}"/><path d="M35 5L15 28" stroke="#fff" opacity=".7"/>`, `<path d="M36 3c-3 10-10 19-19 27l-4-4C20 18 27 9 36 3z" fill="${c}"/><path d="M34 6C29 14 22 21 15 28" stroke="#fff" opacity=".7" fill="none"/>`, `<path d="M36 4l-2 7-3 1-1 5-4 1-1 5-8 7-4-4z" fill="${c}"/><path d="M34 6L15 28" stroke="#fff" opacity=".7"/>`][v] + `<path d="M8 21l11 11M13 27l-8 8" stroke="${dark}" stroke-width="4" stroke-linecap="round"/>`,
    robe: `<path d="M13 6l7 6 7-6 10 6-4 8-4-2 2 18H9l2-18-4 2-4-8z" fill="${c}"/><path d="M13 6l7 13v17M27 6l-7 13" stroke="${dark}" stroke-width="2" fill="none"/>` + ['<path d="M10 25h20" stroke="#04202a" stroke-width="3"/>', '<circle cx="20" cy="27" r="4" fill="none" stroke="#fff" stroke-width="1.500"/>', '<path d="M11 32c4-4 6 2 9-1s6 2 10-1" stroke="#fff" fill="none" stroke-width="1.500"/>'][v],
    ring: `<circle cx="20" cy="25" r="11" fill="none" stroke="${c}" stroke-width="5"/>` + ['<path d="M20 4l6 6-6 7-6-7z" fill="#fff"/>', '<circle cx="20" cy="11" r="6" fill="#fff"/>', '<path d="M13 7h14l-3 9h-8z" fill="#fff"/>'][v] + `<path d="M20 5l3 5-3 6" fill="${c}" opacity=".6"/>`,
    bell: `<path d="M20 5c9 0 9 9 10 16l4 8H6l4-8c1-7 1-16 10-16z" fill="${c}"/><circle cx="20" cy="33" r="4" fill="${dark}"/><circle cx="20" cy="4" r="2.500" fill="none" stroke="${c}" stroke-width="2"/>` + ['<path d="M9 23h22" stroke="#fff" stroke-width="1.500"/>', '<path d="M15 11c-3 4-3 8-3 11" stroke="#fff" fill="none" stroke-width="2"/>', '<path d="M11 19h18M10 24h20" stroke="#04202a" stroke-width="1.500"/>'][v],
  };
  return `<svg viewBox="0 0 40 40" aria-hidden="true">${P[it.slot]}</svg>`;
}
const fullName = it => `${esc(it.name)}${it.plus ? iso(` +${it.plus}`) : ''}`;
const affText = ([k, v]) => k === 'win' ? `نافذة التوقيت ${pc(v)}` : `${AFFIXES[k][0]} ${pc(v)}`;

export function createUI(G) {
  const st = { tab: 'chi', node: 'qihai', item: null, sig: '', log: [] };
  const S = () => G.S;
  const row = (title, text, btn) => `<div class="row"><div><b>${title}</b><p>${text}</p></div>${btn}</div>`;

  const TAB = {
    chi() {
      const s = S(), t = E.sums(s), f = E.fighter(s, t);
      if (s.realm >= E.LAST) return `<h2>أنت خالد</h2><p class="lead">لم يبقَ حاجز تكسره. يمكنك أن تتفرّج على العالم من فوق، أو أن تولد من جديد وتحمل معك علامات الداو: كل علامة تزيد التشي 25% والقتال 10% إلى الأبد.</p>
        <button class="go" data-a="rebirth">ابدأ حياة جديدة (${iso('+' + E.daoFor(s))} علامة)</button>${stats(s, f)}${medals(s)}`;
      const peak = E.atPeak(s), c = E.chance(s, t);
      const head = `<div><div class="odds"><div><h2>${peak ? 'الحاجز' : 'الحاجز القادم'}</h2><p class="sub">إلى ${REALMS[s.realm + 1].name}، ومعه ${iso(REALMS[s.realm].strikes)} صواعق</p></div><strong data-l="odds"></strong></div>
        <div class="parts">${c.parts.map((p, i) => `<div><span>${p.label}${p.hint && Math.abs(p.v) < .05 ? `<small>${esc(p.hint)}</small>` : ''}</span><b data-l="part:${i}"></b></div>`).join('')}</div></div>
        <button class="go" data-a="break" data-if="full">${s.pending ? 'عُد إلى المحنة' : 'اكسر الحاجز'}</button>
        <p class="sub" data-l="breaknote"></p>`;
      return head + `<div><h3>تهيئة المكان</h3>${row(`مصفوفة تجميع التشي، المستوى ${iso(s.array)}`, `${pc(s.array * 10)} تشي الآن، و${pc(10)} مع كل مستوى`, `<button class="mini" data-a="array" data-if="array">${F(E.arrayCost(s))} حجر</button>`)}</div>
        ${stats(s, f)}${medals(s)}`;
    },
    tree() {
      const s = S(), n = BY[st.node], have = s.nodes[n.id] || 0, can = E.canOpen(s, n.id), P = PATHS[n.path];
      const why = { max: 'اكتملت', locked: `افتح ${BY[n.from]?.name} أولاً`, parent: `أكمل ${BY[n.from]?.name} أولاً`, points: 'لا نقاط لديك', ok: have ? 'عمّقها' : 'افتحها' }[can];
      return `<div class="point" style="--c:${P.color}"><span class="hz" aria-hidden="true">${n.hz}</span><div><h2>${n.name}</h2><p>«${n.mean}»، ${n.where}</p><p class="sub">${P.name}، ${n.max === 1 ? 'نقطة ختام' : iso(`${have} من ${n.max}`)}</p></div></div>
        <div>${have ? `<p>${iso(n.text(have))}</p>` : ''}${have < n.max ? `<p class="${have ? 'sub' : ''}">${have ? 'بعدها: ' : ''}${iso(n.text(have + 1))}</p>` : ''}</div>
        <button class="go" data-a="node" ${can === 'ok' ? '' : 'disabled'}>${why}</button>
        <p class="sub">لديك ${s.points ? points(s.points) : '0 نقاط'}. كل طبقة تعطيك نقطة، وكل عالم ثلاثاً. المواضع حقيقية من خريطة الوخز الصينية.</p>
        <div class="paths">${Object.values(PATHS).map(p => `<span style="--c:${p.color}">${p.name}</span>`).join('')}</div>
        ${Object.keys(s.nodes).length ? `<button class="alt" data-a="respec" ${s.stones < E.respecCost(s) ? 'disabled' : ''}>أعد توزيع النقاط (${F(E.respecCost(s))} حجر)</button>` : ''}`;
    },
    wild() {
      const s = S(), f = G.fight;
      if (f) {
        return `<div><h2>${ZONES[f.z].name}</h2><p class="sub">${f.boss ? 'الزعيم أمامك. انتظر حلقته واصرفها.' : E.bossReady(s, f.z) ? 'الزعيم يعرف أنك هنا.' : iso(`الزعيم يظهر بعد ${E.BOSS_AT - s.kills[f.z]} وحوش`)}</p></div>
          ${E.bossReady(s, f.z) && !f.boss ? `<button class="go" data-a="boss" ${G.bossNext ? 'disabled' : ''}>${G.bossNext ? 'قادم بعد هذا الوحش' : 'استدعِ الزعيم'}</button>` : ''}
          <div class="tech">${TECHS.map((t, i) => s.realm >= t.realm ? `<button data-a="cast" data-v="${i}" data-l="tech:${i}"><i></i><b>${t.name}</b><small>${iso(t.text)}</small></button>` : `<button disabled><b>${t.name}</b><small>يُفتح في ${REALMS[t.realm].name}</small></button>`).join('')}</div>
          <label class="sw"><span>استعمل التقنيات تلقائياً<small>الصدّ يبقى عليك: اضغط على المشهد</small></span><input type="checkbox" data-a="opt" data-v="auto" id="o-auto" ${s.opts.auto ? 'checked' : ''}></label>
          <button class="alt" data-a="leave">انسحب إلى الجبل</button>
          <div class="log">${st.log.slice(0, 6).map(x => `<p>${x}</p>`).join('')}</div>`;
      }
      return `<div><h2>البرّية</h2><p class="sub">أحجار وأعشاب وكنوز، وأشياء تريد أكلك.</p></div><div>${ZONES.map((z, i) => {
        if (!E.zoneOpen(s, i)) return i === s.realm + 1 ? row(z.name, `يُفتح في ${REALMS[i].name}`, '') : '';
        return row(z.name, `${z.note}<br>${s.bosses[i] ? 'الزعيم هُزم' : 'الزعيم حيّ'}، ${E.bossReady(s, i) ? 'وهو جاهز لك' : iso(`${s.kills[i]} من ${E.BOSS_AT} قبل ظهوره`)}`, `<button class="${i === s.realm ? 'mini' : 'alt'}" data-a="enter" data-v="${i}">ادخل</button>`);
      }).reverse().join('')}</div>`;
    },
    bag() {
      const s = S(), it = st.item && E.find(s, st.item);
      const cell = (x, slot) => x ? `<button class="it" style="--g:${GRADES[x.g].color}" data-a="pick" data-v="${x.id}" aria-pressed="${st.item === x.id}" aria-label="${esc(x.name)}، ${GRADES[x.g].name}">${art(x)}${x.plus ? `<em>${iso('+' + x.plus)}</em>` : ''}${!slot && E.worth(x) > E.worth(s.eq[x.slot]) ? '<u title="أفضل مما تلبس"></u>' : ''}</button>` : `<div class="it none">${slot ? SLOTS[slot].name : ''}</div>`;
      return `<div><h2>الكنوز</h2></div><div class="slots">${Object.keys(SLOTS).map(k => cell(s.eq[k], k)).join('')}</div>
        ${it ? detail(s, it) : `<p class="sub">${s.inv.length ? 'اختر قطعة لترى ما فيها. السهم الأخضر يعني أنها أفضل مما تلبس.' : 'حقيبتك فارغة. وحوش البرّية تحمل أشياء لا تحتاجها هي.'}</p>`}
        ${s.inv.length ? `<div><h3>الحقيبة ${iso(`${s.inv.length} / ${E.BAG}`)}</h3><div class="bag">${[...s.inv].sort((a, b) => b.g - a.g || b.r - a.r || a.id - b.id).map(x => cell(x)).join('')}</div></div>` : ''}
        <div class="row"><div><b>فكّك تلقائياً</b><p>كل ما يسقط من هذه الدرجة أو أقل يصير أحجاراً</p></div><select id="junk" data-a="junk" aria-label="فكّك تلقائياً">${[[-1, 'لا شيء'], [0, 'فانٍ'], [1, 'روحي'], [2, 'أرضي']].map(([v, n]) => `<option value="${v}" ${s.junk === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div>`;
    },
    furnace() {
      const s = S();
      return `<div><h2>المرجل</h2><p class="sub">أعشاب من البرّية، ونار، وثقة لا مبرّر لها.</p></div><div>${PILLS.map(p => {
        const c = E.pillCost(s, p), n = s.pills[p.id] || 0, full = p.max && n >= p.max;
        return `<div class="row brew"><span class="pill" style="--c:${p.color}"></span><div><b>${p.name}${n ? iso(` ×${n}`) : ''}</b><p>${iso(p.text)}</p><span class="cost"><span data-l="herbs:${c.herbs}">${iso(c.herbs)} عشبة</span><span data-l="stones:${c.stones}">${F(c.stones)} حجر</span></span></div><button class="mini" data-a="brew" data-v="${p.id}" data-if="brew:${p.id}">${full ? 'جاهزة' : 'اصنع'}</button></div>`;
      }).join('')}</div><p class="sub">حبّة كسر الحاجز تُستهلك مع أول محاولة اختراق، نجحت أو فشلت. لا تُعاد الأموال، والخيميائي غير موجود.</p>`;
    },
  };
  const stats = (s, f) => `<div><h3>جسدك</h3><dl class="kv">${[['تشي في الثانية', F(E.rates(s).now)], ['التركيز', `<span data-l="focus"></span>`], ['الهجوم', F(f.atk)], ['الحياة', F(f.hp)], ['ضربة حرجة', pc(f.crit)], ['ضرر حرج', pc(f.critd)], ['تخفيف الضرر', pc(f.def)], ['مقاومة البرق', pc(f.trib)], ...(s.dao ? [['علامات الداو', iso(s.dao)], ['الحياة رقم', iso(s.lives)]] : [])].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></div>`;
  const medals = s => s.grades.length ? `<div><h3>ما قالته السماء عنك</h3><dl class="kv">${s.grades.map((g, i) => `<div><dt>${REALMS[i].name}</dt><dd>الدرجة ${iso(g)}</dd></div>`).join('')}</dl><p class="sub" style="margin-top:8px">مجموعها ${pc((E.rates(s).grades - 1) * 100)} تشي إلى الأبد.</p></div>` : '';
  function detail(s, it) {
    const m = E.mainStat(it), on = s.eq[it.slot]?.id === it.id, old = s.eq[it.slot], g = GRADES[it.g];
    const line = x => { const v = E.mainStat(x); return v.label[0] === '%' ? `${v.label.slice(2)} ${pc(v.val)}` : `${v.label} +${F(v.val)}`; };
    return `<div class="item" style="--g:${g.color}"><h3>${fullName(it)}</h3><p class="sub">${SLOTS[it.slot].name}، درجة ${g.name}، من عالم ${REALMS[it.r].name}</p>${it.relic ? `<p>«${RELICS[it.relic].lore}»</p>` : ''}
      <ul><li class="main">${line(it)}${!on && old ? `<span class="sub">الحالي: ${line(old)}</span>` : ''}</li>${it.aff.map(a => `<li>${affText(a)}</li>`).join('')}</ul>
      <div class="acts">${on ? `<button class="alt" data-a="off" data-v="${it.slot}" ${s.inv.length >= E.BAG ? 'disabled' : ''}>اخلعه</button>` : `<button class="mini" data-a="equip" data-v="${it.id}">البسه</button>`}
      ${it.plus < 9 ? `<button class="alt" data-a="refine" data-v="${it.id}" data-if="refine:${it.id}">اصقله ${iso(E.refineOdds(it) + '%')}، ${F(E.refineCost(it))} حجر</button>` : ''}
      ${on ? '' : `<button class="alt" data-a="scrap" data-v="${it.id}">فكّكه، ${F(E.scrapValue(it))} حجر</button>`}</div>${it.plus >= 5 && it.plus < 9 ? '<p class="sub" style="margin-top:8px">من +5 فصاعداً، الفشل يُنقص درجة صقل.</p>'.replace('+5', iso('+5')) : ''}</div>`;
  }

  const LIVE = {
    odds: e => e.textContent = iso(Math.round(E.chance(S()).total) + '%'),
    part: (e, i) => { const p = E.chance(S()).parts[i]; if (!p) return; e.textContent = i == 0 ? iso(p.v + '%') : Math.abs(p.v) < .05 ? iso('0%') : pc(p.v); e.className = i == 0 ? '' : p.v > .05 ? 'up' : p.v < -.05 ? 'down' : 'nil'; },
    focus: e => e.textContent = iso(`×${(1 + S().focus * .08).toFixed(2)}`),
    breaknote: e => { const s = S(); e.textContent = s.pending ? 'الحاجز انكسر فعلاً، والبرق ينتظرك.' : E.isFull(s) ? (s.stab < 1 ? iso(`أساسك موطّد ${Math.floor(s.stab * 100)}%. الانتظار يرفع الفرصة، والتنفّس المتقن أسرع.`) : 'أساسك موطّد بالكامل. لا عذر لك الآن.') : E.atPeak(s) ? 'املأ جسدك بالتشي أولاً.' : `يُكسر من ${s.realm === 0 ? 'الطبقة التاسعة' : 'الذروة'} فقط.`; },
    herbs: (e, v) => e.className = S().herbs < v ? 'no' : '', stones: (e, v) => e.className = S().stones < v ? 'no' : '',
    tech: (e, i) => { const f = G.fight; if (!f) return; const k = f.cd[i] / (TECHS[i].cd * (1 - f.p.cdr / 100)); e.firstElementChild.style.transform = `scaleX(${Math.min(1, k)})`; e.classList.toggle('rdy', k <= 0); },
  };
  const IF = {
    full: () => E.isFull(S()) && !G.busy, array: () => S().stones >= E.arrayCost(S()),
    refine: id => { const it = E.find(S(), +id); return it && S().stones >= E.refineCost(it); },
    brew: id => { const s = S(), p = PILLS.find(x => x.id === id), c = E.pillCost(s, p); return s.herbs >= c.herbs && s.stones >= c.stones && !(p.max && (s.pills[id] || 0) >= p.max) && !(id === 'calm' && s.demon < 1) && !(id === 'mend' && s.injury <= 0); },
  };

  // Rebuild the panel only when something it shows in words has changed.
  const sigOf = () => { const s = S(), f = G.fight; return JSON.stringify([st.tab, st.node, st.item, s.realm, s.stage, s.points, s.nodes, s.array, s.inv.length, Object.values(s.eq).map(i => i && [i.id, i.plus]), s.pills, s.mats, s.pending, s.grades.length, s.insight, s.demon >= 1, s.stab > 0, s.kills, s.bosses, f && [f.z, f.boss, G.bossNext], st.log.length && st.log[0], s.injury > 0, s.boost > 0, s.junk, st.item && E.find(s, st.item)?.plus]); };
  function render(force) {
    const sig = sigOf(); if (!force && sig === st.sig) return; st.sig = sig;
    const b = $('body'), top = b.scrollTop, a = document.activeElement, key = b.contains(a) && [a.dataset.a, a.dataset.v];
    b.innerHTML = TAB[st.tab](); b.scrollTop = top;
    if (key?.[0]) b.querySelector(`[data-a="${key[0]}"]${key[1] != null ? `[data-v="${key[1]}"]` : ''}`)?.focus({ preventScroll: true });
    tabs(); nodes(); live();
  }
  let tabSig = '';
  function tabs() {
    const s = S(), better = s.inv.filter(x => E.worth(x) > E.worth(s.eq[x.slot])).length;
    const badge = { tree: NODES.some(n => E.canOpen(s, n.id) === 'ok') ? s.points : 0, bag: better };
    const html = TABS.map(([id, name]) => `<button type="button" data-a="tab" data-v="${id}" ${st.tab === id ? 'aria-current="page"' : ''} class="${unlocked(s, id) ? '' : 'lock'}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[id]}</svg>${name}${badge[id] && unlocked(s, id) ? `<em>${badge[id]}</em>` : ''}</button>`).join('');
    if (html !== tabSig) { const f = document.activeElement?.closest?.('#tabs button')?.dataset.v; tabSig = $('tabs').innerHTML = html; tabSig = html; if (f) $('tabs').querySelector(`[data-v="${f}"]`)?.focus(); }
  }
  function nodes() {
    const box = $('nodes'), s = S(); box.hidden = st.tab !== 'tree' || G.busy || !!G.fight; if (box.hidden) return;
    if (!box.children.length) box.innerHTML = NODES.map(n => `<button type="button" class="node ${n.max === 1 ? 'cap' : ''}" style="--c:${PATHS[n.path].color}" data-a="look" data-v="${n.id}" aria-label="${n.name}، ${n.where}"><i></i><b></b></button>`).join('');
    NODES.forEach((n, i) => { const e = box.children[i], h = s.nodes[n.id] || 0; e.classList.toggle('on', !!h); e.classList.toggle('full', h === n.max); e.classList.toggle('can', E.canOpen(s, n.id) === 'ok'); e.setAttribute('aria-pressed', st.node === n.id); e.lastElementChild.textContent = h && n.max > 1 ? `${h}/${n.max}` : ''; });
  }
  const placeNodes = at => { const c = $('nodes').children; for (let i = 0; i < c.length; i++) { const [x, y] = at(NODES[i]); c[i].style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; } };
  const setText = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  function live() {
    for (const e of $('body').querySelectorAll('[data-l]')) { const [k, v] = e.dataset.l.split(':'); LIVE[k](e, v); }
    for (const e of $('body').querySelectorAll('[data-if]')) { const [k, v] = e.dataset.if.split(':'), ok = !!IF[k](v); if (e.disabled === ok) e.disabled = !ok; }
  }
  let pipSig = '';
  function hud() {
    const s = S(), R = REALMS[s.realm], r = E.rates(s), n = E.need(s), full = E.isFull(s);
    if ($('seal').dataset.k != s.realm) { $('seal').dataset.k = s.realm; $('seal').innerHTML = R.hz[0] + '<br>' + R.hz[1]; setText($('rname'), R.name); document.documentElement.style.setProperty('--chi', R.pal[7]); }
    setText($('rstage'), iso(E.stageName(s.realm, s.stage)));
    const p = s.realm + ':' + s.stage; if (p !== pipSig) { pipSig = p; $('pips').innerHTML = R.stages > 1 ? Array.from({ length: R.stages }, (_, i) => `<i class="${i <= s.stage ? 'on' : ''}"></i>`).join('') : ''; }
    setText($('stones'), F(s.stones)); setText($('herbs'), F(s.herbs));
    setText($('chi'), n === Infinity ? `${F(s.chi)} تشي` : full ? 'ممتلئ حتى الذروة' : `${F(s.chi)} / ${F(n)} تشي`);
    setText($('rate'), full && s.stab < 1 ? iso(`توطيد الأساس ${Math.floor(s.stab * 100)}%`) : `${F(r.now)} في الثانية`);
    const k = n === Infinity ? 1 : Math.min(1, s.chi / n); $('chifill').style.transform = `scaleX(${k})`; $('stabfill').style.transform = `scaleX(${full ? s.stab : 0})`; $('chibar').setAttribute('aria-valuenow', Math.round(k * 100));
    const b = []; if (s.focus) b.push(['ok', iso(`تركيز ×${r.focus.toFixed(2)}`)]); if (s.boost > 0) b.push(['ok', `تشي مضاعف ${iso(E.clock(s.boost))}`]); if (s.injury > 0) b.push(['bad', `مصاب، نصف التشي ${iso(E.clock(s.injury))}`]); if (s.demon >= 12) b.push(['bad', `شيطان القلب ${iso(Math.round(s.demon))}`]);
    const h = b.map(([c, t]) => `<span class="${c}">${t}</span>`).join(''); if ($('buffs').dataset.h !== h) { $('buffs').dataset.h = h; $('buffs').innerHTML = h; }
    const f = G.fight, T = G.trib;
    $('app').toggleAttribute('data-fight', !!f); $('foe').hidden = !f; $('me').hidden = !(f || T); $('flow').hidden = !!(f || G.busy);
    if (f) {
      setText($('fname'), f.e.name); setText($('fhp'), F(Math.max(0, f.e.hp))); $('fbar').style.transform = `scaleX(${f.e.hp / f.e.max})`;
      setText($('mname'), s.name); setText($('mhp'), F(Math.max(0, f.p.hp))); $('mbar').style.transform = `scaleX(${f.p.hp / f.p.max})`; $('mshield').style.transform = `scaleX(${Math.min(1, f.p.shield / f.p.max)})`;
    } else if (T) { setText($('mname'), 'جسدك تحت المحنة'); setText($('mhp'), iso(`الصاعقة ${Math.min(T.n, T.done + 1)} من ${T.n}`)); $('mbar').style.transform = `scaleX(${T.hp / 100})`; $('mshield').style.transform = 'scaleX(0)'; }
    $('me').classList.toggle('low', T ? T.hp < 35 : !!f && f.p.hp < f.p.max * .3);
    const ev = s.event && !f && !G.busy; $('meet').hidden = !ev; if (ev) setText($('meet').lastElementChild, EVENTS[s.event.i].t);
  }

  // ---------- words on the stage ----------
  let sayT = 0;
  function say(text) { $('say').textContent = iso(text); const e = $('elder'); e.hidden = true; void e.offsetWidth; e.hidden = false; sayT = 3.8 + text.length * .062; }
  function toast(text) { const e = document.createElement('div'); e.className = 'toast'; e.textContent = iso(text); $('toasts').append(e); while ($('toasts').children.length > 3) $('toasts').firstChild.remove(); setTimeout(() => e.remove(), 2600); }
  function splash(title, sub = '', hz = '', cls = '') { $('splash').innerHTML = `<div class="band ${cls}"><span aria-hidden="true">${hz}</span><h2>${esc(title)}</h2><p>${iso(esc(sub))}</p></div>`; clearTimeout(splash.t); splash.t = setTimeout(() => $('splash').innerHTML = '', 2850); }
  const hint = t => setText($('hint'), iso(t || ''));
  function step(dt) { if (sayT > 0 && (sayT -= dt) <= 0) $('elder').hidden = true; }

  // ---------- dialogs ----------
  const dlg = $('dlg'); let onClose = null;
  function open(html, closed) { onClose = null; if (dlg.open) dlg.close(); dlg.innerHTML = html; dlg.showModal(); dlg.scrollTop = 0; onClose = closed || null; }
  dlg.addEventListener('close', () => { const f = onClose; onClose = null; f?.(); });
  dlg.addEventListener('click', e => { if (e.target === dlg) { const r = dlg.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close(); } });
  const close = () => dlg.open && dlg.close();
  const GOT = { stones: v => `${v < 0 ? 'دفعت' : 'أحجار'} ${F(Math.abs(v))}${v < 0 ? ' حجر' : ''}`, herbs: v => `أعشاب ${iso('+' + v)}`, points: v => `إدراك ${iso('+' + v)}`, demon: v => `شيطان القلب ${iso((v > 0 ? '+' : '−') + Math.abs(v))}`, injury: v => v > 0 ? `إصابة ${iso(E.clock(v))}` : 'شُفيت إصاباتك', boost: v => `تشي مضاعف ${iso(E.clock(v))}`, stab: v => `الأساس ${pc(v * 100)}`, chi: v => `تشي +${F(v)}`, item: it => `${esc(it.name)} (${GRADES[it.g].name})` };
  const D = {
    meet() { const e = EVENTS[S().event.i]; open(`<h2>${e.t}</h2><p class="lead">${e.b}</p><div class="acts">${e.c.map((c, i) => `<button class="${i ? 'alt' : 'mini'}" data-a="choose" data-v="${i}">${c[0]}</button>`).join('')}</div>`); },
    outcome(title, o) { open(`<h2>${title}</h2><p class="lead">${o.text}</p><div class="got">${o.got.map(([k, v]) => `<span>${GOT[k](v)}</span>`).join('')}</div><button class="go" data-a="close" autofocus>أكمل الطريق</button>`); },
    grade(g, r, stats2, done) {
      const w = g >= 9 ? 'السماء نفسها تصفّق، على مضض.' : g >= 7 ? 'سيكتبون عنك في لوح يشم.' : g >= 5 ? 'محترم. لن يضحك عليك أحد في الطائفة.' : g >= 3 ? 'نجوت. الأناقة شيء آخر.' : 'تقنياً، هذا نجاح.';
      open(`<h2>${REALMS[r].name}</h2><p class="lead">«${REALMS[r].lore}»</p><p class="medal">${iso(g)}</p><div class="stars" aria-hidden="true">${Array.from({ length: 9 }, (_, i) => `<i class="${i < g ? 'on' : ''}"></i>`).join('')}</div><p style="text-align:center">الدرجة ${iso(g)} من ${iso(9)}. ${w}</p><p class="got" style="justify-content:center"><span>${pc(g * 3)} تشي إلى الأبد</span><span>إدراك ${iso('+' + (g >= 8 ? 4 : 3))}</span></p><p>${REALMS[r].perk}</p><button class="go" data-a="close" autofocus>انهض</button>`, done);
    },
    ascend() {
      const s = S(), t = s.stats;
      open(`<h2>انفتح الباب</h2><p class="lead">${esc(s.name)}، بدأتَ ذرّة غبار تتعلّم التنفّس. الآن تنظر إلى الجبل من فوق، فيبدو كأنه هو الغبار.</p><dl class="kv">${[['وقت الصقل', iso(E.clock(t.played))], ['أنفاس متقنة', F(t.perfect)], ['محاولات اختراق', F(t.tries)], ['مرات الفشل', F(t.fails)], ['وحوش', F(t.kills)], ['ضربات صُدّت', F(t.parries)], ['أعلى درجة', iso(t.best)], ['الحياة رقم', iso(s.lives)]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><p>يمكنك البقاء فوق، أو أن تولد من جديد بـ${iso('+' + E.daoFor(s))} من علامات الداو.</p><div class="acts"><button class="mini" data-a="rebirth">ابدأ حياة جديدة</button><button class="alt" data-a="close">ابقَ في السماء</button></div>`);
    },
    rebirth() { open(`<h2>عجلة الحياة</h2><p class="lead">ستعود إلى الطبقة الأولى بلا كنوز ولا أحجار ولا مسارات، ومعك ${iso(S().dao + E.daoFor(S()))} من علامات الداو تبقى إلى الأبد.</p><div class="acts"><button class="mini" data-a="rebirth2">نعم، أدِر العجلة</button><button class="alt" data-a="close">ليس الآن</button></div>`); },
    away(o) { open(`<h2>خرجت من العزلة</h2><p class="lead">غبت ${iso(E.clock(o.sec))}${o.capped ? '، وهذا أقصى ما يحتمله الجسد جالساً' : ''}. ${o.eff < 1 ? 'جسدك صقل وحده بنصف السرعة.' : 'روحك الوليدة صقلت بدلاً عنك بكامل السرعة.'}</p><div class="got"><span>تشي +${F(o.chi)}</span>${o.stages ? `<span>صعدت ${plural(o.stages, 'طبقة واحدة', 'طبقتين', 'طبقات', 'طبقة')}</span>` : ''}</div><button class="go" data-a="close" autofocus>انفض الغبار</button>`); },
    settings() {
      const o = S().opts, sw = (k, t, d) => `<label class="sw"><span>${t}<small>${d}</small></span><input type="checkbox" id="o-${k}" data-a="opt" data-v="${k}" ${o[k] ? 'checked' : ''}></label>`;
      open(`<h2>الإعدادات</h2><div>${sw('sound', 'الصوت', 'أوتار وأجراس ورعد، كلها مصنوعة داخل اللعبة')}${sw('easy', 'توقيت متسامح', 'نافذة أوسع للحلقات في كل مكان')}${sw('calm', 'مؤثرات هادئة', 'بلا اهتزاز ولا وميض قوي')}</div>
        <div>${HELP.map(([a, b]) => `<details><summary>${a}</summary><p>${iso(b)}</p></details>`).join('')}
        <details><summary>انقل حفظك</summary><p>انسخ هذا الرمز واحتفظ به، أو الصق رمزاً هنا ثم اضغط استرجاع.</p><textarea id="code" aria-label="رمز الحفظ" spellcheck="false">${E.toCode(S())}</textarea><div class="acts" style="margin:10px 0 14px"><button class="mini" data-a="copy">انسخ الرمز</button><button class="alt" data-a="import">استرجع من الرمز</button></div></details>
        <details><summary>المجسّمات ومن صنعها</summary><p>نقاط الأجساد مأخوذة من مجسّمات منشورة على Sketchfab برخصة CC BY 4.0، حُوّلت إلى غيوم نقاط وعُدّلت اتجاهاتها. المبخرة ملكية عامة CC0.</p><ul>${G.credits.map(c => `<li><a href="${c.url}" target="_blank" rel="noopener"><bdi>${esc(c.name)}</bdi></a>، <bdi>${esc(c.author)}</bdi></li>`).join('')}</ul></details>
        <details><summary>امحُ كل شيء</summary><p>يحذف الحفظ من هذا المتصفّح ويعيدك إلى أول نَفَس. لا رجعة فيه.</p><button class="alt" data-a="wipe" style="margin-bottom:14px">امحُ الحفظ نهائياً</button></details></div>
        <button class="go" data-a="close">عُد إلى الجبل</button>`);
    },
    other() { open(`<h2>أنت في مكانين</h2><p class="lead">اللعبة مفتوحة في نافذة أخرى، وهي التي تحفظ الآن. حتى تكمل من هنا، أعد التحميل.</p><button class="go" data-a="reload">أكمل من هنا</button>`); },
  };

  return { st, render, live, hud, nodes, placeNodes, say, toast, splash, hint, step, open, close, D, dlg, tabs,
    log(t) { st.log.unshift(t); st.log.length = Math.min(st.log.length, 12); },
    tab(id) { if (!unlocked(S(), id)) { toast(LOCK[id]); return false; } st.tab = id; $('app').dataset.tab = id; $('body').scrollTop = 0; render(true); return true; } };
}
