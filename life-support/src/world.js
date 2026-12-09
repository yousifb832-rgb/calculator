import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { stethoscope } from './devices/stethoscope.js';
import { syringe } from './devices/syringe.js';
import { xray } from './devices/xray.js';
import { ironLung } from './devices/ironlung.js';
import { dialyzer } from './devices/dialysis.js';
import { defib } from './devices/defib.js';
import { pacemaker } from './devices/pacemaker.js';
import { mri } from './devices/mri.js';
import { v3, clamp01, smooth, lerp } from './devices/kit.js';

// Keyframes: 0 the title, 1-8 the machines, 9 the closing page. Inside each segment the first
// STAY share is spent at the machine; the rest is the trip to the next one.
export const K = 9;
export const STAY = [0.5, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.78];
const SPACING = 44;
const FIT = 6; // every machine is scaled to about this radius

// Camera framing per machine. dist in fitted radii; az/el in radians at the start and end of the stay;
// side puts the machine left or right of centre on wide screens (the words go on the other side).
const VIEW = [
  null,
  { dist: 4.5, az: [-0.22, 0.18], el: [0.12, 0.06], side: 1, lift: -0.04 },
  { dist: 3.1, az: [0.2, -0.16], el: [0.1, 0.04], side: -1 },
  { dist: 4.2, az: [-0.12, 0.14], el: [0.06, 0.1], side: 1, lift: 0.1 },
  { dist: 3.3, az: [0.1, -0.1], el: [0.12, 0.08], side: -1, ward: true, push: 0.42 },
  { dist: 4.3, az: [-0.16, 0.12], el: [0.1, 0.1], side: 1, cut: true },
  { dist: 4.4, az: [0.12, -0.12], el: [0.2, 0.14], side: -1, push: 0.36 },
  { dist: 3.5, az: [-0.18, 0.16], el: [0.06, 0.1], side: 1 },
  { dist: 4.6, az: [-0.08, 0.1], el: [0.1, 0.06], side: -1 },
];

export function ease(c, t) {
  // fraction of the trip from machine c to c + 1 at segment fraction t
  return smooth(STAY[c], 1, t);
}

export class World {
  constructor(canvas, { reduced, coarse }) {
    this.reduced = reduced;
    this.coarse = coarse;
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }));
    r.setClearColor(0x000000, 0);
    r.toneMapping = THREE.NeutralToneMapping;
    r.toneMappingExposure = 1.0;
    r.localClippingEnabled = true;
    this.pr = Math.min(window.devicePixelRatio || 1, coarse ? 1.75 : 2);
    r.setPixelRatio(this.pr);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 4000);
    this.scene.add(this.camera);
    const pm = new THREE.PMREMGenerator(r);
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();

    this.hemi = new THREE.HemisphereLight(0xffffff, 0x222222, 0.7);
    this.key = new THREE.DirectionalLight(0xfff2e2, 2.2);
    this.key.position.set(-6, 10, 9);
    this.rim = new THREE.DirectionalLight(0xd5e6ff, 1.5);
    this.rim.position.set(6, 5, -9);
    this.scene.add(this.hemi, this.key, this.rim);

    this.fx = { charge: 0, shockAt: -1, knock: 0 };
    this.time = 0;
    this.devices = [null, stethoscope(), syringe(), xray(), ironLung({ coarse }), dialyzer({ coarse }), defib(), pacemaker(), mri()];
    this.stations = [v3(0, 0, 0)];
    for (let c = 1; c <= 8; c++) {
      const d = this.devices[c];
      const st = v3(c * SPACING, Math.sin(c * 1.7) * 3, Math.cos(c * 1.3) * 5);
      this.stations.push(st);
      d.fit = (FIT * (d.fitBoost || 1)) / d.radius;
      d.group.scale.setScalar(d.fit);
      d.group.position.copy(st);
      this.scene.add(d.group);
      d.setPixelRatio?.(this.pr);
      d.update(-0.2, 0, reduced, 0, this.fx);
    }
    this.buildCarousel();
    this.pos = v3();
    this.tgt = v3();
    this.labels = [];
    this.resize(window.innerWidth, window.innerHeight);
  }

  // The title: small copies of all eight machines circling the words "Life support", passing in
  // front of the letters and behind them.
  buildCarousel() {
    const ring = (this.ring = new THREE.Group());
    this.scene.add(ring);
    this.previews = [];
    for (let c = 1; c <= 8; c++) {
      const d = this.devices[c];
      d.update(c === 4 ? 0.3 : 0.32, 0, true, 0, this.fx);
      const copy = d.group.clone(true);
      copy.traverse((o) => {
        if (o.userData.noPreview) o.visible = false;
      });
      copy.position.set(0, 0, 0);
      copy.scale.setScalar(1);
      const holder = new THREE.Group();
      holder.add(copy);
      // size every preview by what's actually drawn, so a pacemaker and a scanner read as equals
      holder.updateMatrixWorld(true);
      const box = new THREE.Box3(), part = new THREE.Box3();
      copy.traverseVisible((o) => {
        if (!o.isMesh || o.isInstancedMesh || o.isSprite || o.material?.blending === THREE.AdditiveBlending) return;
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        box.union(part.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
      });
      const sphere = box.getBoundingSphere(new THREE.Sphere());
      copy.userData.base = (d.previewBoost || 1) / sphere.radius;
      copy.userData.centre = sphere.center.clone();
      ring.add(holder);
      this.previews.push(holder);
      d.update(-0.2, 0, this.reduced, 0, this.fx);
    }
  }

  // The title words, drawn into a texture so the machines can pass behind the letters.
  setTitle(lines, color) {
    const portrait = this.portrait;
    const key = `${lines.join('|')}${portrait}${color}`;
    if (this.titleKey === key) return;
    this.titleKey = key;
    const W = this.coarse ? 2048 : 4096;
    const rows = portrait ? lines : [lines.join(' ')];
    const cv = document.createElement('canvas');
    const g = cv.getContext('2d');
    // measure at a test size, then fit the widest line to the canvas
    g.font = '900 200px Saira, sans-serif';
    const widest = Math.max(...rows.map((r) => g.measureText(r).width));
    const size = Math.floor((200 * W * 0.98) / widest);
    const lineH = size * 0.86;
    cv.width = W;
    cv.height = Math.ceil(lineH * rows.length + size * 0.16);
    g.font = `900 ${size}px Saira, sans-serif`;
    g.fillStyle = color;
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    rows.forEach((r, i) => g.fillText(r, W / 2, size * 0.78 + i * lineH));
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    if (!this.title) {
      this.titleMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: true, toneMapped: false });
      this.title = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.titleMat);
      this.scene.add(this.title);
    }
    this.titleMat.map?.dispose();
    this.titleMat.map = tex;
    this.titleMat.needsUpdate = true;
    this.titleAspect = cv.width / cv.height;
    this.fitTitle();
  }

  fitTitle() {
    if (!this.title) return;
    const D = this.heroDist();
    const visW = 2 * D * Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2) * this.aspect;
    const w = visW * (this.portrait ? 0.9 : 0.9);
    this.title.scale.set(w, w / this.titleAspect, 1);
    this.title.position.set(0, this.portrait ? 1.2 : 0.6, 0);
    this.titleW = w;
  }

  heroDist() {
    return this.portrait ? 44 : 40;
  }

  setField(hex) {
    this.hemi.groundColor.set(hex);
  }

  setWard(rgb) {
    this.devices[4].setWardColor(rgb);
  }

  setTexture(name, tex) {
    for (const d of this.devices) d?.setTexture?.(name, tex);
    this.renderer.initTexture(tex);
  }

  beat(kind, t) {
    if (kind === 'sinus') this.devices[1].beat(t);
    if (kind === 'paced') this.devices[7].beat(t);
  }

  resize(w, h) {
    this.w = w;
    this.h = h;
    this.renderer.setSize(w, h, false);
    this.aspect = w / h;
    this.portrait = this.aspect < 0.9;
    this.camera.aspect = this.aspect;
    this.camera.fov = this.portrait ? 44 : 32;
    this.camera.updateProjectionMatrix();
    this.fitTitle();
  }

  // Where the camera sits for machine c at stay fraction u (0..1).
  pose(c, u, out) {
    const st = this.stations[c];
    const portrait = this.portrait;
    if (c === 0) {
      const D = this.heroDist();
      out.pos.set(0, 2.2, D);
      out.tgt.set(0, portrait ? -0.4 : 0.2, 0);
      return out;
    }
    const v = VIEW[c];
    const k = smooth(0, 1, clamp01(u));
    let dist = v.dist * FIT, el = lerp(v.el[0], v.el[1], k);
    const az = lerp(v.az[0], v.az[1], k);
    if (v.ward) {
      const back = smooth(0.48, 0.86, u) * (1 - smooth(1.05, 1.25, u));
      dist *= 1 + back * 2.3;
      el += back * 0.3;
    }
    if (v.cut) el += smooth(0.5, 0.66, u) * (1 - smooth(0.94, 1.1, u)) * 0.2;
    if (portrait) dist *= 1.28;
    const dir = v3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    out.pos.copy(st).addScaledVector(dir, dist);
    // shift the aim so the machine lands off-centre: to one side on wide screens, high on tall ones
    const fwd = dir.clone().negate();
    const right = fwd.clone().cross(v3(0, 1, 0)).normalize();
    const up = right.clone().cross(fwd).normalize();
    const ty = Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2);
    const sx = portrait ? 0 : v.side * (v.push || 0.34) * ty * this.aspect * dist;
    const sy = portrait ? 0.24 * ty * dist : (0.02 + (v.lift || 0)) * ty * dist;
    out.tgt.copy(st).addScaledVector(right, -sx).addScaledVector(up, -sy);
    return out;
  }

  update(s, dt, t) {
    this.time = t;
    const c = Math.min(Math.floor(s), K - 1), f = s - c;
    const fx = this.fx;
    // machines near the camera animate; the rest are hidden
    for (let d = 1; d <= 8; d++) {
      const dev = this.devices[d];
      const u = (s - d) / STAY[d];
      // from the start of the trip in to the end of the trip out
      const near = s > d - 1 + STAY[d - 1] - 0.02 && s < d + 1.02;
      dev.group.visible = near;
      if (near) dev.update(u, t, this.reduced, dt, fx);
    }
    this.ring.visible = s < 0.95;
    if (this.title) this.title.visible = s < 0.95;
    if (this.ring.visible) this.updateCarousel(s, t);

    const A = { pos: v3(), tgt: v3() }, B = { pos: v3(), tgt: v3() };
    if (f <= STAY[c]) {
      this.pose(c, f / STAY[c], A);
      this.pos.copy(A.pos);
      this.tgt.copy(A.tgt);
    } else {
      const w = ease(c, f);
      this.pose(c, f / STAY[c], A);
      if (c + 1 === K) this.boreView(B);
      else this.pose(c + 1, 0, B);
      const k = smooth(0, 1, w);
      this.pos.lerpVectors(A.pos, B.pos, k);
      this.tgt.lerpVectors(A.tgt, B.tgt, k);
      if (c + 1 < K) this.pos.y += Math.sin(Math.PI * k) * 6; // a little lift on the way
    }
    if (s >= K) {
      this.boreView(B);
      this.pos.copy(B.pos);
      this.tgt.copy(B.tgt);
    }
    this.camera.position.copy(this.pos);
    this.camera.lookAt(this.tgt);
    this.collectLabels(s);
  }

  // The end of the trip: inside the MRI bore, looking down it toward the light.
  boreView(out) {
    const g = this.devices[8].group;
    g.updateWorldMatrix(true, false);
    out.pos.copy(g.localToWorld(v3(0, 1, 30)));
    out.tgt.copy(g.localToWorld(v3(0, 0, -300)));
    return out;
  }

  updateCarousel(s, t) {
    const spin = (this.reduced ? 0.5 : t * 0.16) + s * 2.4;
    const W = this.titleW || 30;
    const R = W * (this.portrait ? 0.56 : 0.46);
    const size = this.portrait ? W * 0.15 : W * 0.092;
    const open = smooth(0.2, 1, s);
    this.ring.position.set(0, this.portrait ? 1.2 : 0.6, 0);
    this.ring.rotation.set(this.portrait ? 0.3 : 0.2, 0, 0);
    this.previews.forEach((p, i) => {
      const a = spin + (i / 8) * Math.PI * 2;
      const r = R * (1 + open * 1.4);
      p.position.set(Math.cos(a) * r, Math.sin(a * 2 + t * 0.4) * 0.35 - open * 4, Math.sin(a) * r);
      p.rotation.y = -a + Math.PI / 2 + (this.reduced ? 0 : t * 0.3);
      const copy = p.children[0];
      const k = size * copy.userData.base;
      copy.scale.setScalar(k);
      copy.position.copy(copy.userData.centre).multiplyScalar(-k);
    });
    if (this.title) {
      const o = 1 - smooth(0.25, 0.75, s);
      this.title.visible = o > 0.001;
      this.titleMat.opacity = o;
    }
  }

  // Screen positions for the labels of whichever machine we're at.
  collectLabels(s) {
    const out = (this.labels = []);
    const c = Math.floor(s);
    if (c < 1 || c > 8) return;
    const dev = this.devices[c];
    const u = (s - c) / STAY[c];
    if (u > 1.02) return;
    for (const [i, l] of dev.labels.entries()) {
      const [a, b] = l.at;
      const o = smooth(a, a + 0.04, u) * (1 - smooth(b - 0.04, b, u));
      if (o <= 0.001) continue;
      const p = l.pos ? v3(...l.pos) : v3();
      l.obj.updateWorldMatrix(true, false);
      l.obj.localToWorld(p);
      p.project(this.camera);
      if (p.z > 1) continue;
      out.push({ id: `${c}-${i}`, text: l.text, x: (p.x * 0.5 + 0.5) * this.w, y: (-p.y * 0.5 + 0.5) * this.h, o, off: l.off || [0, 0] });
    }
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
