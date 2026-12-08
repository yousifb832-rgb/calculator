import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// Scene layout: the signal leaves Earth along -Z. Each stop sits beside that line.
export const K = 10; // keyframes 0..10: Earth, six worlds, heliopause, Voyager 1, look back, message
const L = 170;
const zOf = (k) => (k <= 6 ? -k * L : k === 7 ? -9 * L : -10 * L);
const SIGNAL = new THREE.Color(0xa9d3ff);
const ORIGIN = new THREE.Vector3(0, 0, -0.6);
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;

// How far along the trip between keyframe k and k+1 the camera is, for a scroll fraction f.
// The camera holds still near each stop and travels in the middle of the scroll.
export function ease(k, f) {
  if (k === 6) return smooth(0.06, 0.96, f); // the long quiet stretch cruises
  return smooth(0.24, 0.76, f);
}

// r: size in scene units. look: how much of the half-height the world fills when we stop beside it.
// lat: how far from the signal's path it sits, in radii. The P versions are for tall screens.
const PLANETS = {
  moon: { r: 2.7, look: 0.46, lat: 1.55, lookP: 0.3, latP: 1.15, color: 0x8d8a86 },
  sun: { r: 24, look: 0.76, lat: 1.55, lookP: 0.34, latP: 1.15, color: 0xffa040 },
  mars: { r: 5.2, look: 0.5, lat: 1.55, lookP: 0.3, latP: 1.15, color: 0xa4512c, atmo: [0xe0905e, 0.4] },
  jupiter: { r: 28, look: 0.57, pxL: 0.75, lat: 1.55, lookP: 0.33, latP: 1.15, color: 0xb59a7c, atmo: [0xe9cfa6, 0.28] },
  saturn: { r: 20, look: 0.42, lat: 2.5, lookP: 0.21, latP: 1.7, color: 0xcdb98c, atmo: [0xeedcb0, 0.24], rings: true },
  neptune: { r: 10, look: 0.56, lat: 1.55, lookP: 0.3, latP: 1.15, color: 0x3d5fd0, atmo: [0x6d92ff, 0.6] },
};

const PRE = `varying vec3 vW; varying vec3 vN; varying vec2 vUv;
void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal);
vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;

const EARTH_FRAG = `uniform sampler2D uDay, uNight, uClouds, uSpec; uniform vec3 uSun; uniform float uShift;
varying vec3 vW; varying vec3 vN; varying vec2 vUv;
void main(){
  vec3 n = normalize(vN); vec3 v = normalize(cameraPosition - vW);
  float ndl = dot(n, uSun);
  float day = smoothstep(-0.12, 0.22, ndl);
  vec3 albedo = texture2D(uDay, vUv).rgb;
  float cl = texture2D(uClouds, vUv + vec2(uShift, 0.0)).r;
  float lights = texture2D(uNight, vUv).r;
  float ocean = texture2D(uSpec, vUv).r;
  vec3 col = albedo * (max(ndl, 0.0) * 1.35 + 0.012);
  col = mix(col, vec3(0.95) * (max(ndl, 0.0) * 1.3 + 0.008), cl * 0.9);
  col += vec3(1.0, 0.66, 0.36) * pow(lights, 1.6) * 1.7 * (1.0 - day) * (1.0 - cl * 0.75);
  vec3 h = normalize(uSun + v);
  col += vec3(1.0, 0.85, 0.65) * pow(max(dot(n, h), 0.0), 70.0) * ocean * (1.0 - cl) * step(0.0, ndl) * 0.9;
  float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  float twi = smoothstep(0.4, 0.0, ndl) * smoothstep(-0.35, 0.0, ndl);
  col += mix(vec3(0.28, 0.55, 1.0), vec3(1.0, 0.5, 0.22), twi) * fres * smoothstep(-0.3, 0.35, ndl) * 1.6;
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// A shell around a planet that glows where sight lines graze its edge.
const SHELL_FRAG = `uniform vec3 uCenter, uSun, uColor, uTwilight; uniform float uR, uRs, uIntensity, uTw;
varying vec3 vW; varying vec3 vN; varying vec2 vUv;
void main(){
  vec3 dir = normalize(vW - cameraPosition);
  vec3 p = cameraPosition + dir * dot(uCenter - cameraPosition, dir);
  float d = length(p - uCenter);
  float alt = clamp((d - uR) / (uRs - uR), 0.0, 1.0);
  float glow = pow(1.0 - alt, 2.4) * smoothstep(-0.02, 0.06, (d - uR) / uR + 0.02);
  float ndl = dot(normalize(p - uCenter), uSun);
  float lit = smoothstep(-0.3, 0.3, ndl);
  float tw = smoothstep(0.35, 0.0, ndl) * smoothstep(-0.45, -0.05, ndl) * uTw;
  vec3 col = mix(uColor, uTwilight, tw);
  gl_FragColor = vec4(col * 1.3, clamp(glow * (lit * 0.85 + tw) * uIntensity, 0.0, 1.0));
  #include <colorspace_fragment>
}`;

const SUN_FRAG = `uniform sampler2D uMap; uniform float uTime, uFade;
varying vec3 vW; varying vec3 vN; varying vec2 vUv;
void main(){
  vec3 v = normalize(cameraPosition - vW);
  float mu = clamp(dot(normalize(vN), v), 0.0, 1.0);
  vec3 a = texture2D(uMap, vUv + vec2(uTime * 0.0015, 0.0)).rgb;
  vec3 b = texture2D(uMap, vUv * 1.6 - vec2(uTime * 0.0024, uTime * 0.0009)).rgb;
  vec3 c = mix(a, b, 0.4);
  vec3 col = c * vec3(3.6, 2.2, 1.15) * (0.5 + 0.5 * pow(mu, 0.5)) + vec3(1.0, 0.45, 0.12) * pow(1.0 - mu, 2.5) * 0.8;
  gl_FragColor = vec4(col * uFade, smoothstep(0.0, 0.35, uFade));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const STAR_VERT = `attribute float aSize; attribute vec3 aColor; uniform float uPR, uTime, uCool;
varying vec3 vColor; varying float vTw;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
  gl_PointSize = aSize * uPR;
  vColor = mix(aColor, aColor * vec3(0.78, 0.9, 1.2), uCool);
  vTw = 0.82 + 0.18 * sin(uTime * 1.3 + position.x * 0.031 + position.y * 0.017);
}`;
const STAR_FRAG = `varying vec3 vColor; varying float vTw;
void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.05, d); gl_FragColor = vec4(vColor, a * a * vTw);
#include <colorspace_fragment>
}`;

const SKY_FRAG = `uniform sampler2D uMap; uniform float uGain; varying vec3 vW; varying vec3 vN; varying vec2 vUv;
void main(){ vec3 c = pow(texture2D(uMap, vUv).rgb, vec3(1.1)) * uGain; float a = clamp(max(c.r, max(c.g, c.b)) * 1.4, 0.0, 1.0);
gl_FragColor = vec4(c / max(a, 0.001), a);
#include <colorspace_fragment>
}`;

const DUST_VERT = `attribute float aEnd; uniform vec3 uVel, uCam; uniform float uAlpha; varying float vA;
void main(){ float d = distance(position, uCam); vA = (1.0 - smoothstep(14.0, 70.0, d)) * (1.0 - aEnd * 0.92) * uAlpha;
gl_Position = projectionMatrix * viewMatrix * vec4(position - uVel * aEnd, 1.0); }`;
const DUST_FRAG = `varying float vA; void main(){ gl_FragColor = vec4(0.82, 0.9, 1.0, vA);
#include <colorspace_fragment>
}`;

const BEAM_VERT = `varying float vF; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0);
vec3 n = normalize(normalMatrix * normal); vF = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }`;
const BEAM_FRAG = `uniform vec3 uColor; uniform float uOpacity, uPow; varying float vF;
void main(){ gl_FragColor = vec4(uColor, pow(vF, uPow) * uOpacity);
#include <colorspace_fragment>
}`;

const NOISE = `float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a * noise(p); p = p * 2.03 + 17.0; a *= 0.5; } return s; }`;

// The heliopause: a slow, warped curtain with bright ridges where the solar wind meets the galaxy's.
const VEIL_FRAG = `uniform float uTime, uFade; varying vec3 vW; varying vec3 vN; varying vec2 vUv;
${NOISE}
void main(){
  vec2 p = vec2(vUv.x * 11.0, vUv.y * 2.4);
  vec2 q = vec2(fbm(p * 0.5 + vec2(0.0, uTime * 0.025)), fbm(p * 0.5 + vec2(5.2, 1.3) + vec2(uTime * 0.018, 0.0)));
  float n = fbm(p + q * 1.7);
  float ridge = 1.0 - abs(n * 2.0 - 1.0);
  float fil = pow(ridge, 14.0);
  float sheet = smoothstep(0.38, 0.78, n) * 0.16;
  float edge = smoothstep(0.0, 0.3, vUv.x) * smoothstep(1.0, 0.7, vUv.x) * smoothstep(0.05, 0.4, vUv.y) * smoothstep(1.0, 0.6, vUv.y);
  vec3 col = mix(vec3(0.66, 0.5, 1.0), vec3(0.42, 0.66, 1.0), smoothstep(0.35, 0.7, q.x));
  col = mix(col, vec3(0.98, 0.56, 0.86), smoothstep(0.6, 0.82, q.y) * 0.35);
  float prox = smoothstep(2.0, 60.0, distance(cameraPosition, vW));
  float a = (fil * 0.6 + sheet) * edge * uFade * prox;
  gl_FragColor = vec4(col * (0.9 + fil * 0.5), clamp(a, 0.0, 0.6));
  #include <colorspace_fragment>
}`;

const DOT_VERT = `uniform float uSize, uPR; void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = uSize * uPR; }`;
const DOT_FRAG = `uniform float uOpacity; void main(){ float d = length(gl_PointCoord - 0.5);
float core = smoothstep(0.16, 0.02, d); float halo = smoothstep(0.5, 0.0, d) * 0.32;
gl_FragColor = vec4(mix(vec3(0.66, 0.83, 1.0), vec3(1.0), core * 0.4), (core + halo) * uOpacity);
#include <colorspace_fragment>
}`;

// A soft diagonal shaft of scattered sunlight through the dot, after the 1990 Voyager photo.
const BAND_FRAG = `uniform float uOpacity, uAspect; uniform vec2 uDot; varying vec3 vW; varying vec3 vN; varying vec2 vUv;
void main(){ vec2 p = (vUv - uDot) * vec2(uAspect, 1.0); vec2 nrm = normalize(vec2(1.0, -0.28));
float d = dot(p, nrm); float band = exp(-pow(d / 0.075, 2.0)) + exp(-pow((d + 0.26) / 0.035, 2.0)) * 0.45 + exp(-pow((d - 0.31) / 0.05, 2.0)) * 0.3;
float along = smoothstep(1.2, 0.0, abs(dot(p, vec2(-nrm.y, nrm.x))));
gl_FragColor = vec4(vec3(0.96, 0.7, 0.5), band * along * uOpacity);
#include <colorspace_fragment>
}`;

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.12, 'rgba(255,255,255,0.7)');
  gr.addColorStop(0.35, 'rgba(255,255,255,0.18)');
  gr.addColorStop(0.7, 'rgba(255,255,255,0.04)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function streakTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 32;
  const g = c.getContext('2d');
  const gx = g.createLinearGradient(0, 0, 512, 0);
  gx.addColorStop(0, 'rgba(255,255,255,0)');
  gx.addColorStop(0.5, 'rgba(255,255,255,1)');
  gx.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gx;
  g.fillRect(0, 0, 512, 32);
  g.globalCompositeOperation = 'destination-in';
  const gy = g.createLinearGradient(0, 0, 0, 32);
  gy.addColorStop(0, 'rgba(0,0,0,0)');
  gy.addColorStop(0.5, 'rgba(0,0,0,1)');
  gy.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gy;
  g.fillRect(0, 0, 512, 32);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const blank = (rgb) => {
  const t = new THREE.DataTexture(new Uint8Array([...rgb, 255]), 1, 1);
  t.needsUpdate = true;
  return t;
};

function shell(center, r, rs, color, intensity, twilight = 0) {
  const mat = new THREE.ShaderMaterial({
    vertexShader: PRE,
    fragmentShader: SHELL_FRAG,
    uniforms: {
      uCenter: { value: center },
      uSun: { value: v3(1, 0, 0) },
      uColor: { value: new THREE.Color(color) },
      uTwilight: { value: new THREE.Color(0xff8a45) },
      uR: { value: r },
      uRs: { value: rs },
      uIntensity: { value: intensity },
      uTw: { value: twilight },
    },
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(rs, 96, 48), mat);
  m.position.copy(center);
  m.renderOrder = 2;
  return m;
}

// The model ships as glTF JSON with its buffer embedded, since the artifact host serves no .glb files.
// Repack it as a GLB in memory so the loader reads the buffer directly instead of fetching a data: URI.
function toGlb(bytes) {
  if (String.fromCharCode(...new Uint8Array(bytes, 0, 4)) === 'glTF') return bytes;
  const json = JSON.parse(new TextDecoder().decode(bytes));
  const uri = json.buffers[0].uri;
  const bin = atob(uri.slice(uri.indexOf(',') + 1));
  delete json.buffers[0].uri;
  const text = new TextEncoder().encode(JSON.stringify(json));
  const jl = (text.length + 3) & ~3, bl = (bin.length + 3) & ~3;
  const out = new Uint8Array(28 + jl + bl), dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546c67, true); // "glTF"
  dv.setUint32(4, 2, true);
  dv.setUint32(8, out.length, true);
  dv.setUint32(12, jl, true);
  dv.setUint32(16, 0x4e4f534a, true); // "JSON"
  out.fill(0x20, 20, 20 + jl);
  out.set(text, 20);
  dv.setUint32(20 + jl, bl, true);
  dv.setUint32(24 + jl, 0x004e4942, true); // "BIN"
  for (let i = 0, o = 28 + jl; i < bin.length; i++) out[o + i] = bin.charCodeAt(i);
  return out.buffer;
}

export class World {
  constructor(canvas, { order, reduced, coarse }) {
    this.order = order;
    this.reduced = reduced;
    this.coarse = coarse;
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !coarse, alpha: true, powerPreference: 'high-performance' }));
    r.setClearColor(0x000000, 0);
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    this.pr = Math.min(window.devicePixelRatio || 1, coarse ? 1.75 : 2);
    r.setPixelRatio(this.pr);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 12000);
    this.scene.add(this.camera);
    this.glow = glowTexture();
    this.streak = streakTexture();
    this.time = 0;
    this.prevPos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.crossed = false;
    this.events = [];
    this.pulse = -1;
    this.home = { on: 0, x: 0, y: 0, ahead: false }; // where Earth's dot lands on screen, for the label

    this.scene.add(new THREE.AmbientLight(0xffffff, 0.035));
    this.key = new THREE.DirectionalLight(0xfff3e4, 2.6);
    this.scene.add(this.key, this.key.target);
    this.headLight = new THREE.PointLight(SIGNAL, 0, 14, 1.5);
    this.scene.add(this.headLight);

    this.buildSky();
    this.buildEarth();
    this.buildPlanets();
    this.buildBeam();
    this.buildDust();
    this.buildVeil();
    this.buildHome();
    this.vPos = v3(0, 0, zOf(8)); // on the signal's path: the signal ends at the dish
    this.voyager = new THREE.Group();
    this.voyager.position.copy(this.vPos);
    this.scene.add(this.voyager);
    this.resize(window.innerWidth, window.innerHeight);
  }

  // ---------- building ----------
  buildSky() {
    const n = this.coarse ? 5000 : 8000;
    const pos = new Float32Array(n * 3), size = new Float32Array(n), col = new Float32Array(n * 3);
    const tint = [
      [1, 0.84, 0.68],
      [1, 0.95, 0.88],
      [0.86, 0.92, 1],
      [0.74, 0.84, 1],
    ];
    for (let i = 0; i < n; i++) {
      const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      pos.set([Math.cos(a) * s * 4000, u * 4000, Math.sin(a) * s * 4000], i * 3);
      const b = Math.random();
      size[i] = 0.7 + Math.pow(b, 9) * 3.4;
      const t = tint[(Math.random() * 4) | 0], k = 0.45 + Math.pow(Math.random(), 3) * 0.75;
      col.set([t[0] * k, t[1] * k, t[2] * k], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    this.starMat = new THREE.ShaderMaterial({
      vertexShader: STAR_VERT,
      fragmentShader: STAR_FRAG,
      uniforms: { uPR: { value: this.pr }, uTime: { value: 0 }, uCool: { value: 0 } },
      transparent: true,
      depthWrite: false,
    });
    this.stars = new THREE.Points(g, this.starMat);
    this.stars.renderOrder = -1;
    this.stars.frustumCulled = false;
    this.scene.add(this.stars);

    this.skyMat = new THREE.ShaderMaterial({
      vertexShader: PRE,
      fragmentShader: SKY_FRAG,
      uniforms: { uMap: { value: blank([0, 0, 0]) }, uGain: { value: 5 } },
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(4600, 64, 32), this.skyMat);
    // Galactic centre straight ahead: Voyager 1 is heading toward Ophiuchus, beside Sagittarius.
    this.sky.quaternion
      .setFromAxisAngle(v3(0, 0, 1), -0.42)
      .multiply(new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), Math.PI / 2));
    this.sky.renderOrder = -2;
    this.sky.frustumCulled = false;
    this.scene.add(this.sky);
  }

  buildEarth() {
    const R = 10;
    this.earthCenter = v3(0, -R, 0);
    this.earthMat = new THREE.ShaderMaterial({
      vertexShader: PRE,
      fragmentShader: EARTH_FRAG,
      uniforms: {
        uDay: { value: blank([20, 40, 80]) },
        uNight: { value: blank([0, 0, 0]) },
        uClouds: { value: blank([0, 0, 0]) },
        uSpec: { value: blank([0, 0, 0]) },
        uSun: { value: v3(0, 0, -1) },
        uShift: { value: 0 },
      },
    });
    const earth = (this.earth = new THREE.Mesh(new THREE.SphereGeometry(R, 192, 128), this.earthMat));
    earth.position.copy(this.earthCenter);
    // Put the Gulf (30°N, 47°E) under the camera with east straight ahead, so dawn rises in front.
    const lat = THREE.MathUtils.degToRad(30), lon = THREE.MathUtils.degToRad(47);
    const up = v3(Math.cos(lat) * Math.cos(lon), Math.sin(lat), -Math.cos(lat) * Math.sin(lon));
    const east = v3(-Math.sin(lon), 0, -Math.cos(lon));
    const third = east.clone().cross(up);
    const src = new THREE.Matrix4().makeBasis(east, up, third).transpose();
    const dst = new THREE.Matrix4().makeBasis(v3(0, 0, -1), v3(0, 1, 0), v3(0, 0, -1).cross(v3(0, 1, 0)));
    earth.quaternion.setFromRotationMatrix(dst.multiply(src));
    this.scene.add(earth);
    this.earthAtmo = shell(this.earthCenter, R, R * 1.028, 0x5d9bff, 1.15, 1);
    this.scene.add(this.earthAtmo);

    const sprite = (opts) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, transparent: true, depthWrite: false, ...opts }));
      s.renderOrder = 5;
      this.scene.add(s);
      return s;
    };
    this.dawn = sprite({ color: 0xfff1d8 });
    this.dawnBloom = sprite({ color: 0xffb070, depthTest: false, opacity: 0.55 });
    this.dawnStreak = sprite({ map: this.streak, color: 0xffd2a0, depthTest: false, opacity: 0.5 });
  }

  buildPlanets() {
    this.planets = {};
    this.order.forEach((id, i) => {
      const k = i + 1, p = PLANETS[id], side = k % 2 ? 1 : -1;
      const center = v3(side * p.r * p.lat, 0, zOf(k));
      const group = new THREE.Group();
      group.position.copy(center);
      let mat, mesh;
      const glows = [];
      if (id === 'sun') {
        mat = new THREE.ShaderMaterial({
          vertexShader: PRE,
          fragmentShader: SUN_FRAG,
          uniforms: { uMap: { value: blank([255, 160, 60]) }, uTime: { value: 0 }, uFade: { value: 1 } },
          transparent: true,
        });
        mesh = new THREE.Mesh(new THREE.SphereGeometry(p.r, 96, 64), mat);
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: 0xffa24a, transparent: true, depthWrite: false, opacity: 0.9 }));
        halo.scale.setScalar(p.r * 7);
        const halo2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: 0xff7a2a, transparent: true, depthWrite: false, opacity: 0.35 }));
        halo2.scale.setScalar(p.r * 16);
        const st = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.streak, color: 0xffc890, transparent: true, depthWrite: false, opacity: 0.35 }));
        st.scale.set(p.r * 26, p.r * 1.3, 1);
        for (const s of [halo, halo2, st]) {
          s.renderOrder = 5;
          s.userData.base = s.material.opacity;
          glows.push(s);
          group.add(s);
        }
      } else {
        mat = new THREE.MeshStandardMaterial({ color: p.color, roughness: 1, metalness: 0, transparent: true });
        mesh = new THREE.Mesh(new THREE.SphereGeometry(p.r, 128, 64), mat);
      }
      group.add(mesh);
      let shellMesh = null, ringMat = null;
      if (p.atmo) {
        shellMesh = shell(center, p.r, p.r * 1.05, p.atmo[0], p.atmo[1]);
        shellMesh.position.set(0, 0, 0);
        group.add(shellMesh);
      }
      if (p.rings) {
        const inner = p.r * 1.24, outer = p.r * 2.27;
        const g = new THREE.RingGeometry(inner, outer, 192, 1);
        const pos = g.attributes.position, uv = g.attributes.uv;
        for (let j = 0; j < pos.count; j++) {
          const rr = Math.hypot(pos.getX(j), pos.getY(j));
          uv.setXY(j, (rr - inner) / (outer - inner), 0.5);
        }
        ringMat = new THREE.MeshStandardMaterial({ color: 0xd9c9a3, roughness: 1, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
        const ring = new THREE.Mesh(g, ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.renderOrder = 1;
        const tilt = new THREE.Group();
        tilt.rotation.set(0.42, 0, 0.32);
        tilt.add(ring);
        group.add(tilt);
        mesh.rotation.set(0.42, 0, 0.32);
      }
      group.visible = false;
      this.scene.add(group);
      this.planets[id] = {
        ...p, id, k, side, center, group, mesh, mat, glows, ringMat, ringReady: 0,
        shell: shellMesh, shellBase: p.atmo ? p.atmo[1] : 0, fade: -1, base: new THREE.Color(p.color),
      };
    });
  }

  // Worlds come out of the dark as we approach, so the far ones never clutter the view: each turns
  // solid while still dim, then brightens, so a half-faded world never shows the stars through it.
  fadePlanet(p, f) {
    if (p.fade === f) return;
    p.fade = f;
    p.group.visible = f > 0.002;
    const solid = smooth(0, 0.35, f);
    if (p.id === 'sun') p.mat.uniforms.uFade.value = f;
    else {
      p.mat.opacity = solid;
      p.mat.color.copy(p.base).multiplyScalar(f);
    }
    p.mat.depthWrite = solid > 0.98;
    for (const s of p.glows) s.material.opacity = s.userData.base * f;
    if (p.shell) p.shell.material.uniforms.uIntensity.value = p.shellBase * f;
    if (p.ringMat) p.ringMat.opacity = p.ringReady * f;
  }

  buildBeam() {
    const cyl = (radius) => {
      const g = new THREE.CylinderGeometry(radius, radius, 1, 12, 1, true);
      g.translate(0, 0.5, 0);
      g.rotateX(-Math.PI / 2);
      return g;
    };
    const mat = (pow, opacity) =>
      new THREE.ShaderMaterial({
        vertexShader: BEAM_VERT,
        fragmentShader: BEAM_FRAG,
        uniforms: { uColor: { value: SIGNAL.clone() }, uOpacity: { value: opacity }, uPow: { value: pow } },
        transparent: true,
        depthWrite: false,
      });
    this.beamCore = new THREE.Mesh(cyl(0.03), mat(0.5, 1));
    this.beamGlow = new THREE.Mesh(cyl(0.32), mat(3.2, 0.42));
    for (const b of [this.beamCore, this.beamGlow]) {
      b.position.copy(ORIGIN);
      b.renderOrder = 4;
      b.frustumCulled = false;
      this.scene.add(b);
    }
    const mk = (color, opacity, scale) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color, transparent: true, depthWrite: false, opacity }));
      s.scale.setScalar(scale);
      s.renderOrder = 6;
      this.scene.add(s);
      return s;
    };
    this.head = mk(SIGNAL, 0.95, 7);
    this.headCore = mk(0xffffff, 1, 1.4);
    this.front = new THREE.Mesh(
      new THREE.RingGeometry(0.96, 1, 96),
      new THREE.MeshBasicMaterial({ color: SIGNAL, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })
    );
    this.front.renderOrder = 6;
    this.scene.add(this.front);

    const n = 70;
    this.packetZ = new Float32Array(n);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    this.packets = new THREE.Points(
      g,
      new THREE.PointsMaterial({ color: 0xdff0ff, size: 0.22, map: this.glow, transparent: true, depthWrite: false, opacity: 0.9 })
    );
    this.packets.frustumCulled = false;
    this.packets.renderOrder = 6;
    this.scene.add(this.packets);

    this.pulseSprite = mk(0xffffff, 0, 9);
  }

  buildDust() {
    const n = this.coarse ? 900 : 1800;
    const pos = new Float32Array(n * 6), end = new Float32Array(n * 2);
    const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.3;
    for (let i = 0; i < n; i++) {
      const x = gauss() * 30, y = gauss() * 20, z = 40 - Math.random() * 1800;
      pos.set([x, y, z, x, y, z], i * 6);
      end.set([0, 1], i * 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
    this.dustMat = new THREE.ShaderMaterial({
      vertexShader: DUST_VERT,
      fragmentShader: DUST_FRAG,
      uniforms: { uVel: { value: v3(0, 0, 0) }, uCam: { value: v3(0, 0, 0) }, uAlpha: { value: 0 } },
      transparent: true,
      depthWrite: false,
    });
    this.dust = new THREE.LineSegments(g, this.dustMat);
    this.dust.frustumCulled = false;
    this.dust.renderOrder = 3;
    this.scene.add(this.dust);
  }

  buildVeil() {
    this.veilMat = new THREE.ShaderMaterial({
      vertexShader: PRE,
      fragmentShader: VEIL_FRAG,
      uniforms: { uTime: { value: 0 }, uFade: { value: 0 } },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.veil = new THREE.Mesh(new THREE.PlaneGeometry(900, 560), this.veilMat);
    this.veil.position.set(0, 0, zOf(7));
    this.veil.renderOrder = 7;
    this.scene.add(this.veil);
  }

  buildHome() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0]), 3));
    this.dotMat = new THREE.ShaderMaterial({
      vertexShader: DOT_VERT,
      fragmentShader: DOT_FRAG,
      uniforms: { uSize: { value: 20 }, uPR: { value: this.pr }, uOpacity: { value: 0 } },
      transparent: true,
      depthWrite: false,
    });
    this.dot = new THREE.Points(g, this.dotMat);
    this.dot.position.copy(this.earthCenter);
    this.dot.renderOrder = 9;
    this.dot.frustumCulled = false;
    this.scene.add(this.dot);

    this.bandMat = new THREE.ShaderMaterial({
      vertexShader: PRE,
      fragmentShader: BAND_FRAG,
      uniforms: { uOpacity: { value: 0 }, uAspect: { value: 1 }, uDot: { value: new THREE.Vector2(0.5, 0.5) } },
      transparent: true,
      depthWrite: false,
      depthTest: false,
    });
    this.band = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.bandMat);
    this.band.position.set(0, 0, -50);
    this.band.renderOrder = 8;
    this.band.frustumCulled = false;
    this.camera.add(this.band);
  }

  // ---------- assets ----------
  setTexture(name, tex) {
    const color = ['earth_day', 'moon', 'sun', 'mars', 'jupiter', 'saturn', 'neptune', 'milkyway', 'saturn_ring'];
    tex.colorSpace = color.includes(name) ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    tex.needsUpdate = true;
    const u = this.earthMat.uniforms;
    if (name === 'earth_day') u.uDay.value = tex;
    else if (name === 'earth_night') u.uNight.value = tex;
    else if (name === 'earth_clouds') {
      tex.wrapS = THREE.RepeatWrapping;
      u.uClouds.value = tex;
    } else if (name === 'earth_spec') u.uSpec.value = tex;
    else if (name === 'milkyway') this.skyMat.uniforms.uMap.value = tex;
    else if (name === 'saturn_ring') {
      const s = this.planets.saturn;
      s.ringMat.map = tex;
      s.ringMat.color.set(0xffffff);
      s.ringReady = 1;
      s.ringMat.opacity = Math.max(0, s.fade);
      s.ringMat.needsUpdate = true;
    } else if (this.planets[name]) {
      const p = this.planets[name];
      if (name === 'sun') p.mat.uniforms.uMap.value = tex;
      else {
        p.mat.map = tex;
        p.base.set(0xffffff);
        p.mat.color.copy(p.base).multiplyScalar(Math.max(0, p.fade));
        p.mat.needsUpdate = true;
      }
    }
  }

  async setVoyager(buffer) {
    const gltf = await new GLTFLoader().parseAsync(toGlb(buffer), '');
    const model = gltf.scene;
    model.rotation.x = Math.PI / 2; // dish (+Y in the file) turns to face Earth (+Z here)
    model.updateMatrixWorld(true);
    // Centre on the body and dish; the 13 m magnetometer boom would skew a plain bounding box.
    const all = new THREE.Box3().setFromObject(model);
    const span = all.getSize(v3(0, 0, 0)).length();
    const core = new THREE.Box3();
    model.traverse((o) => {
      if (!o.isMesh) return;
      const b = new THREE.Box3().setFromObject(o);
      if (b.getSize(v3(0, 0, 0)).length() < span * 0.4) core.union(b);
    });
    const c = core.getCenter(v3(0, 0, 0));
    const s = 2.3 / Math.max(...core.getSize(v3(0, 0, 0)).toArray());
    const pivot = new THREE.Group();
    model.position.sub(c);
    pivot.add(model);
    pivot.scale.setScalar(s);
    const pm = new THREE.PMREMGenerator(this.renderer);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    model.traverse((o) => {
      if (!o.isMesh) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        m.envMap = env;
        m.envMapIntensity = m.metalness > 0.5 ? 1.1 : 0.45;
      }
    });
    this.voyager.add(pivot);
    this.voyagerReady = true;
  }

  // ---------- framing ----------
  resize(w, h) {
    this.w = w;
    this.h = h;
    this.renderer.setSize(w, h, false);
    const aspect = (this.aspect = w / h);
    this.camera.aspect = aspect;
    this.portrait = aspect < 0.9;
    this.baseFov = this.portrait ? 54 : 40;
    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();
    this.bandMat.uniforms.uAspect.value = aspect;
    const bh = 2 * 50 * Math.tan(THREE.MathUtils.degToRad(this.baseFov + 10) / 2);
    this.band.scale.set(bh * aspect, bh, 1);
    this.buildFrames();
  }

  buildFrames() {
    const portrait = this.portrait;
    const ty = Math.tan(THREE.MathUtils.degToRad(this.baseFov) / 2), tx = ty * this.aspect;
    const F = [];
    F[0] = portrait ? { pos: v3(0, 0.9, 5.4), target: v3(0, 0.2, -10) } : { pos: v3(0, 0.9, 4.2), target: v3(0, -1.2, -9.8) };
    // Each stop: ride just above the signal's path and turn toward the world, so the world sits to one
    // side (low on wide screens, under its name on tall ones) and the signal runs straight down the frame.
    const shape = portrait ? { px: 0.25, py: 0.12, lift: 0.31 } : { px: 0.66, py: -0.28, lift: 0.34 };
    for (const id of this.order) {
      const p = this.planets[id], R = p.r;
      const lat = portrait ? p.latP : p.lat;
      const look = portrait ? p.lookP : p.look * Math.min(1, this.aspect / 1.6);
      p.center.x = p.side * lat * R;
      p.group.position.copy(p.center);
      const c = p.center, dz = R / (look * ty);
      const pos = v3(0, shape.lift * dz * (portrait ? 1 : ty), c.z + dz);
      const px = (!portrait && p.pxL) || shape.px;
      const target = v3(p.side * (lat * R - px * dz * tx), -shape.py * dz * ty, c.z);
      F[p.k] = { pos, target, drift: R * 0.03 };
    }
    const Z7 = zOf(7), V = this.vPos, d7 = 60;
    F[7] = {
      pos: v3(0, shape.lift * d7 * (portrait ? 1 : ty), Z7 + d7),
      target: v3(0, -shape.py * d7 * ty, Z7),
    };
    F[8] = portrait
      ? { pos: V.clone().add(v3(-2.8, 1.4, 12.5)), target: V.clone().add(v3(0, -1.5, 0)) }
      : { pos: V.clone().add(v3(-4.2, 1.5, 7.4)), target: V.clone().add(v3(-2.6, 0.75, 0)) };
    F[9] = portrait
      ? { pos: V.clone().add(v3(2.4, 0.6, -9.5)), target: V.clone().add(v3(-0.4, 7, 40)) }
      : { pos: V.clone().add(v3(2.3, 1.0, -6.4)), target: V.clone().add(v3(-0.9, 0.7, 40)) };
    F[10] = portrait
      ? { pos: V.clone().add(v3(3.2, 0.9, -12)), target: V.clone().add(v3(-1.6, -6, 40)) } // dot and dish above the form
      : { pos: V.clone().add(v3(3.4, 1.7, -9.6)), target: V.clone().add(v3(1.5, 0.9, 40)) };
    this.frames = F;
    this.posCurve = new THREE.CatmullRomCurve3(F.slice(0, 9).map((f) => f.pos), false, 'centripetal');
    this.tgtCurve = new THREE.CatmullRomCurve3(F.slice(0, 9).map((f) => f.target), false, 'centripetal');

    // Dawn: the Sun sits on the horizon straight ahead of the opening shot, a little to the right.
    const cam = F[0].pos, rel = cam.clone().sub(this.earthCenter), dist = rel.length(), up = rel.clone().divideScalar(dist);
    const ahead = v3(0, 0, -1);
    const fwd = ahead.clone().addScaledVector(up, -up.dot(ahead)).normalize();
    const dip = Math.acos(10 / dist) - 0.012;
    const horizon = fwd.multiplyScalar(Math.cos(dip)).addScaledVector(up, -Math.sin(dip));
    const sun = horizon.applyAxisAngle(up, portrait ? -0.12 : -0.3).normalize();
    this.earthMat.uniforms.uSun.value.copy(sun);
    this.earthAtmo.material.uniforms.uSun.value.copy(sun);
    const at = cam.clone().addScaledVector(sun, 900);
    this.dawn.position.copy(at);
    this.dawn.scale.setScalar(150);
    this.dawnBloom.position.copy(at);
    this.dawnBloom.scale.setScalar(620);
    this.dawnStreak.position.copy(at);
    this.dawnStreak.scale.set(2400, 70, 1);
  }

  lightDir(k) {
    if (k >= 8) return v3(-0.35, 0.45, 1).normalize();
    if (k === 7 || k === 0) return v3(0.4, 0.6, 1).normalize();
    const p = this.planets[this.order[k - 1]];
    return v3(-p.side * 0.85, 0.35, 0.5).normalize();
  }

  anchor(k) {
    if (k >= 8) return this.vPos;
    if (k >= 1 && k <= 6) return this.planets[this.order[k - 1]].center;
    return this.frames[k].target;
  }

  // ---------- per frame ----------
  update(s, dt, t) {
    this.time = t;
    s = Math.min(K, Math.max(0, s));
    const k = Math.min(Math.floor(s), K - 1), f = s - k, u = ease(k, f);
    const cam = this.camera, F = this.frames;
    const pos = v3(0, 0, 0), tgt = v3(0, 0, 0);
    if (k < 8) {
      this.posCurve.getPoint((k + u) / 8, pos);
      this.tgtCurve.getPoint((k + u) / 8, tgt);
    } else {
      // Swing around Voyager rather than through it. From Voyager to the look-back, first circle the
      // spacecraft while looking at it, then turn from it toward Earth once we are behind it: on a
      // narrow screen any earlier turn would lose it out of the side of the frame.
      const V = this.vPos;
      const swing = k === 8 ? smooth(0, 0.75, u) : u, turn = k === 8 ? smooth(0.6, 1, u) : u;
      const a = new THREE.Spherical().setFromVector3(F[k].pos.clone().sub(V));
      const b = new THREE.Spherical().setFromVector3(F[k + 1].pos.clone().sub(V));
      let dth = b.theta - a.theta;
      if (dth > Math.PI) dth -= Math.PI * 2;
      if (dth < -Math.PI) dth += Math.PI * 2;
      pos.setFromSpherical(new THREE.Spherical(lerp(a.radius, b.radius, swing), lerp(a.phi, b.phi, swing), a.theta + dth * swing)).add(V);
      tgt.lerpVectors(F[k].target, F[k + 1].target, turn);
    }
    if (!this.reduced) {
      const amp = lerp(F[k].drift || 0.06, F[k + 1].drift || 0.06, u);
      pos.x += Math.sin(t * 0.21) * amp;
      pos.y += Math.sin(t * 0.17 + 1.3) * amp * 0.6;
    }
    cam.position.copy(pos);
    cam.lookAt(tgt);

    if (dt > 0) {
      const raw = pos.clone().sub(this.prevPos).divideScalar(dt);
      this.vel.lerp(raw, 1 - Math.exp(-dt * 8));
    }
    this.prevPos.copy(pos);
    const speed = this.vel.length();
    cam.fov = this.baseFov + (this.reduced ? 0 : Math.min(10, speed * 0.05));
    cam.updateProjectionMatrix();

    // Background follows the camera so it reads as infinitely far away.
    this.stars.position.copy(pos);
    this.sky.position.copy(pos);
    this.starMat.uniforms.uTime.value = t;
    const z7 = zOf(7);
    this.starMat.uniforms.uCool.value = smooth(z7 + 5, z7 - 60, pos.z);

    // Light follows the stop we are at.
    const ld = this.lightDir(k).lerp(this.lightDir(k + 1), u).normalize();
    const an = this.anchor(k).clone().lerp(this.anchor(k + 1), u);
    this.key.target.position.copy(an);
    this.key.position.copy(an).addScaledVector(ld, 200);
    for (const id of this.order) {
      const p = this.planets[id];
      // In over the second half of the approach; we fly past it on the way out, then it goes.
      this.fadePlanet(p, smooth(p.k - 0.62, p.k - 0.3, s) * (1 - smooth(p.k + 0.75, p.k + 0.95, s)));
      p.mesh.rotation.y += dt * 0.025;
      if (p.shell) p.shell.material.uniforms.uSun.value.copy(ld);
      if (id === 'sun') p.mat.uniforms.uTime.value = t;
    }
    this.earthMat.uniforms.uShift.value = (t * 0.0012) % 1;

    // The signal: a line from home to its leading edge.
    let headZ;
    if (k >= 8) headZ = zOf(8);
    else headZ = lerp(zOf(k), zOf(k + 1), clamp01(u * 1.12));
    if (s < 0.001) headZ = ORIGIN.z;
    headZ = Math.min(headZ, ORIGIN.z);
    const len = Math.max(0.0001, ORIGIN.z - headZ);
    this.beamCore.scale.set(1, 1, len);
    this.beamGlow.scale.set(1, 1, len);
    const on = smooth(0.0, 0.06, s);
    this.beamCore.material.uniforms.uOpacity.value = on;
    this.beamGlow.material.uniforms.uOpacity.value = 0.42 * on;
    const head = v3(0, 0, headZ);
    const travelling = k < 8 ? Math.sin(Math.PI * u) : 0;
    const atV = smooth(7.7, 8.0, s); // at Voyager the dish takes over from the glow
    this.head.position.copy(head);
    this.head.scale.setScalar(lerp(6, 11, travelling));
    this.head.material.opacity = 0.9 * on * (1 - 0.85 * atV);
    this.headCore.position.copy(head);
    this.headCore.material.opacity = on * (1 - atV);
    // The expanding wavefront keeps a steady size on screen and stays out of the way up close.
    const ph = (t * 0.7) % 1, toHead = head.distanceTo(pos);
    this.front.position.copy(head);
    this.front.scale.setScalar((0.5 + ph * 9) * (toHead / 75));
    this.front.material.opacity = (1 - ph) * 0.32 * on * smooth(3, 14, toHead) * (1 - atV);
    const pp = this.packets.geometry.attributes.position;
    for (let i = 0; i < this.packetZ.length; i++) {
      const z = ORIGIN.z - ((t * 22 + i * 37.7) % Math.max(1, len));
      pp.setXYZ(i, 0, 0, z);
    }
    pp.needsUpdate = true;
    this.packets.material.opacity = 0.9 * on;
    this.headLight.position.copy(head).add(v3(0.4, 0.6, 2.5));
    this.headLight.intensity = smooth(7.6, 8, s) * 6;

    // A message pulse running from home toward Voyager after "Transmit".
    if (this.pulse >= 0) {
      this.pulse += dt / 3.2;
      const e = Math.min(1, this.pulse);
      const z = lerp(ORIGIN.z, zOf(8), e * e * (3 - 2 * e));
      this.pulseSprite.position.set(0, 0, z);
      this.pulseSprite.material.opacity = Math.sin(Math.PI * e) * 0.95;
      this.pulseSprite.scale.setScalar(3 + 5 * e);
      this.headLight.intensity += Math.max(0, 1 - Math.abs(e - 0.98) * 12) * 18;
      if (this.pulse >= 1) {
        this.pulse = -1;
        this.pulseSprite.material.opacity = 0;
        this.events.push('arrived');
      }
    }

    // Dust streaks stretch with speed.
    const streak = this.reduced ? 0 : 0.055;
    this.dustMat.uniforms.uVel.value.copy(this.vel).multiplyScalar(streak).clampLength(0, 40);
    this.dustMat.uniforms.uCam.value.copy(pos);
    this.dustMat.uniforms.uAlpha.value = this.reduced ? 0 : smooth(4, 40, speed) * 0.55;

    // The heliopause veil, and the moment we pass through it.
    this.veilMat.uniforms.uTime.value = t;
    this.veilMat.uniforms.uFade.value = smooth(6.5, 6.9, s) * (1 - smooth(7.35, 7.7, s));
    const past = pos.z < z7;
    if (past !== this.crossed) {
      this.crossed = past;
      if (past) this.events.push('heliopause');
    }

    // Near home: dawn sprites. Far out: hide the worlds and show Earth as one pale dot.
    const near = 1 - smooth(0.12, 0.6, s);
    this.dawn.visible = this.dawnBloom.visible = this.dawnStreak.visible = near > 0.001;
    this.dawn.material.opacity = near;
    this.dawnBloom.material.opacity = 0.55 * near;
    this.dawnStreak.material.opacity = 0.5 * near;
    const back = s > 8.25;
    this.earth.visible = this.earthAtmo.visible = !back;
    const dotOn = smooth(8.3, 8.9, s);
    this.dotMat.uniforms.uOpacity.value = dotOn * (0.9 + 0.1 * Math.sin(t * 2.1));
    this.dot.visible = dotOn > 0.001;
    this.band.visible = dotOn > 0.001;
    this.bandMat.uniforms.uOpacity.value = dotOn * 0.3;
    this.home.on = dotOn;
    if (this.band.visible) {
      const sp = this.dot.position.clone().project(cam);
      // The band's plane is a little wider than the view, so map screen position into its UVs.
      const deg = THREE.MathUtils.degToRad;
      const fit = Math.tan(deg(cam.fov) / 2) / Math.tan(deg(this.baseFov + 10) / 2);
      this.bandMat.uniforms.uDot.value.set(0.5 + sp.x * 0.5 * fit, 0.5 + sp.y * 0.5 * fit);
      this.home.x = sp.x;
      this.home.y = sp.y;
      this.home.ahead = sp.z < 1;
    }
    this.voyager.rotation.y = this.reduced ? 0 : Math.sin(t * 0.05) * 0.06;
  }

  transmit() {
    this.pulse = 0;
  }

  takeEvents() {
    const e = this.events;
    this.events = [];
    return e;
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
