// The thin layer over the scene: timing rings, the needle of fate, meridians, numbers.
import { NODES, PATHS } from './data.js';
const TAU = Math.PI * 2, GOLD = '#ffe19a', RED = '#ff5a45';
const BY = Object.fromEntries(NODES.map(n => [n.id, n]));

export function createOverlay(canvas) {
  const g = canvas.getContext('2d'), pops = []; let W = 0, H = 0, d = 1;
  const ring = (x, y, r, w, c, a = 1) => { if (r <= 0 || a <= 0) return; g.globalAlpha = a; g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); g.globalAlpha = 1; };
  return {
    size(w, h, dpr) { d = Math.min(2, dpr); W = w; H = h; const a = Math.round(w * d), b = Math.round(h * d); if (canvas.width !== a || canvas.height !== b) { canvas.width = a; canvas.height = b; } },
    pop(x, y, text, o = {}) { if (pops.length > 40) pops.shift(); const X = x + (Math.random() - .5) * (o.r ?? 30); for (const q of pops) if (o.r === 0 && q.t < .7 && Math.abs(q.x - X) < 90 && Math.abs(q.y - q.rise * Math.min(1, q.t * 2) - y) < 26) y -= 34; if (o.r > 60) y += (Math.random() - .5) * 64; pops.push({ x: X, y, text, t: 0, life: o.life ?? .95, size: o.size ?? 20, color: o.color ?? '#fff', big: o.big, rise: o.rise ?? 52 }); },
    draw(V, dt) {
      g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
      const { x, y, s } = V.hero, R = s * 1.2;

      if (V.tree > .01) {
        const at = n => V.node(n);
        g.lineCap = 'round';
        for (const n of NODES) {
          if (!n.from) continue;
          const [ax, ay] = at(BY[n.from]), [bx, by] = at(n), have = V.S.nodes[n.id], ready = V.S.nodes[n.from], mx = (ax + bx) / 2, my = (ay + by) / 2 + (Math.abs(ax - bx) > s * .2 ? -s * .05 : 0);
          g.globalAlpha = V.tree * (have ? 1 : ready ? .6 : .28); g.strokeStyle = PATHS[n.path].color; g.lineWidth = have ? 3 : 1.5;
          g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo(mx, my, bx, by); g.stroke();
          if (have && !V.calm) { g.globalAlpha = V.tree; g.strokeStyle = '#fff'; g.lineWidth = 2; const L = Math.hypot(ax - bx, ay - by); g.setLineDash([6, L + 10]); g.lineDashOffset = -((V.t * 60) % (L + 16)); g.stroke(); g.setLineDash([]); }
        }
        g.globalAlpha = 1;
      }

      if (V.breathA > .01) {
        const k = V.breath.on ? Math.min(1.45, V.breath.t / V.breath.T) : 0, w = V.breathWin;
        const band = .14 * w / V.breath.T;
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = V.breathA * (V.breath.on ? .3 : .13); g.lineWidth = R * band * 2; g.strokeStyle = '#ffc04d'; g.beginPath(); g.arc(x, y, R, 0, TAU); g.stroke(); g.globalCompositeOperation = 'source-over';
        ring(x, y, R, V.breath.on ? 2.5 : 1.5, GOLD, V.breathA * (V.breath.on ? 1 : .55));
        if (V.breath.on) { const near = Math.abs(k - 1) < band; ring(x, y, R * k, near ? 6 : 3.5, near ? '#fff' : '#bff7e2', 1); }
      }
      for (const r of V.rings) {
        const k = 1 - r.t / r.T, c = r.kind === 'demon' ? RED : '#fff3cf', rr = r.r * (1 + Math.max(-.3, k) * 1.9);
        ring(r.x, r.y, r.r, r.kind === 'demon' ? 1.5 : 3, r.kind === 'demon' ? RED : GOLD, .95);
        const near = r.kind !== 'demon' && Math.abs(r.t - r.T) < .12 * V.win;
        ring(r.x, r.y, rr, near ? 9 : r.last ? 7 : 5, near ? '#fff' : c, Math.min(1, r.t * 5));
        if (r.kind === 'demon') { g.font = `${Math.round(Math.min(44, s * .24))}px Rakkas`; g.textAlign = 'center'; g.direction = 'rtl'; g.fillStyle = RED; g.globalAlpha = Math.min(1, r.t * 4); g.fillText(r.whisper, r.x, r.y - r.r * 1.12); g.globalAlpha = 1; }
      }

      if (V.fate) {
        const F = V.fate, r = s * 1.28, a0 = -Math.PI / 2, a = F.chance / 100 * TAU;
        g.lineCap = 'butt'; g.globalAlpha = F.a;
        g.lineWidth = 16; g.strokeStyle = 'rgba(4,20,28,.72)'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
        g.lineWidth = 10; g.strokeStyle = '#b3402f'; g.beginPath(); g.arc(x, y, r, a0 + a, a0 + TAU); g.stroke();
        g.strokeStyle = GOLD; g.beginPath(); g.arc(x, y, r, a0, a0 + a); g.stroke();
        const n = a0 + F.at * TAU, cx = Math.cos(n), cy = Math.sin(n);
        g.lineWidth = 4; g.strokeStyle = '#fff'; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + cx * (r - 22), y + cy * (r - 22)); g.lineTo(x + cx * (r + 22), y + cy * (r + 22)); g.stroke();
        g.globalAlpha = 1;
      }

      g.textAlign = 'center'; g.direction = 'rtl'; g.lineJoin = 'round';
      for (let i = pops.length; i--;) {
        const p = pops[i]; p.t += dt; const k = p.t / p.life; if (k >= 1) { pops.splice(i, 1); continue; }
        const z = p.size * (k < .12 ? .6 + k / .12 * .5 : 1.1 - .1 * Math.min(1, (k - .12) * 4));
        g.font = `${z}px ${p.big ? 'Rakkas' : 'Rakkas'}`; g.globalAlpha = k > .6 ? 1 - (k - .6) / .4 : 1;
        const Y = p.y - p.rise * (1 - (1 - k) ** 2); g.lineWidth = Math.max(3, z * .16); g.strokeStyle = 'rgba(3,18,26,.8)'; g.strokeText(p.text, p.x, Y); g.fillStyle = p.color; g.fillText(p.text, p.x, Y);
      }
      g.globalAlpha = 1;
    },
  };
}
