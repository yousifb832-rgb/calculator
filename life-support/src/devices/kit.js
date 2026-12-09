import * as THREE from 'three';

// Shared building blocks for the machines: materials that read well on any of the page's colour fields,
// and a few shape helpers. Every machine is modelled in centimetres, then scaled by the world.

export const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const v2 = (x = 0, y = 0) => new THREE.Vector2(x, y);
export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const lerp = (a, b, t) => a + (b - a) * t;

// Glass and clear plastic: reflections add light on dark fields, the rim darkens light fields,
// so the edge of a clear part shows whatever is behind the canvas. Premultiplied output does both.
export function glass({ tint = 0xffffff, rim = 0.55, face = 0.05, shade = 0.0, rough = 0.06, env = 1.6, side = THREE.DoubleSide } = {}) {
  const m = new THREE.MeshPhysicalMaterial({
    color: 0x000000,
    metalness: 0,
    roughness: rough,
    envMapIntensity: env,
    transparent: true,
    depthWrite: false,
    side,
  });
  m.blending = THREE.CustomBlending;
  m.blendEquation = THREE.AddEquation;
  m.blendSrc = THREE.OneFactor;
  m.blendDst = THREE.OneMinusSrcAlphaFactor;
  m.blendSrcAlpha = THREE.OneFactor;
  m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
  m.userData.u = { uTint: { value: new THREE.Color(tint) }, uRim: { value: rim }, uFace: { value: face }, uShade: { value: shade }, uFade: { value: 1 } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, m.userData.u);
    sh.fragmentShader = sh.fragmentShader
      .replace('void main() {', 'uniform vec3 uTint; uniform float uRim, uFace, uShade, uFade;\nvoid main() {')
      .replace(
        '#include <opaque_fragment>',
        `float fr = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));
        float a = mix(uFace, uRim, fr * fr * fr);
        vec3 body = uTint * (a * (1.0 - uShade));
        gl_FragColor = vec4((outgoingLight + body) * uFade, a * uFade);`
      );
  };
  m.customProgramCacheKey = () => 'glass';
  return m;
}

// Liquid: a tinted body with a soft rim, the same premultiplied trick.
export function liquid(tint, { body = 0.32, rim = 0.75 } = {}) {
  return glass({ tint, face: body, rim, shade: 0.15, env: 1.2, side: THREE.FrontSide });
}

export function metal(color = 0xdfe2e6, rough = 0.16, extra = {}) {
  return new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness: rough, envMapIntensity: 1.25, ...extra });
}

export function plastic(color, rough = 0.32, extra = {}) {
  return new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness: rough, clearcoat: 0.6, clearcoatRoughness: 0.25, envMapIntensity: 0.9, ...extra });
}

export function rubber(color = 0x1b1c1e, rough = 0.78) {
  return new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness: rough, envMapIntensity: 0.5, sheen: 0.4, sheenColor: new THREE.Color(0x777777), sheenRoughness: 0.8 });
}

// Things that give off light: filament, arcs, pulses. Additive, so they glow over any field.
export function glow(color, opacity = 1) {
  return new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
}

let glowTex = null;
export function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.18, 'rgba(255,255,255,0.55)');
  grd.addColorStop(0.45, 'rgba(255,255,255,0.14)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  glowTex = new THREE.CanvasTexture(c);
  glowTex.colorSpace = THREE.SRGBColorSpace;
  return glowTex;
}

export function sprite(color, size, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  s.scale.setScalar(size);
  return s;
}

// A profile [[r, y], ...] spun around Y.
export function lathe(points, segments = 64, phi = 0, len = Math.PI * 2) {
  const g = new THREE.LatheGeometry(points.map(([r, y]) => v2(Math.max(0.0001, r), y)), segments, phi, len);
  g.computeVertexNormals();
  return g;
}

// Round off a lathe profile: each corner becomes a short arc.
export function rounded(points, radius = 0.2, steps = 4) {
  const out = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const [px, py] = points[i - 1], [x, y] = points[i], [nx, ny] = points[i + 1];
    const d1 = Math.hypot(x - px, y - py), d2 = Math.hypot(nx - x, ny - y);
    const r = Math.min(radius, d1 / 2, d2 / 2);
    const a = [x + ((px - x) / d1) * r, y + ((py - y) / d1) * r];
    const b = [x + ((nx - x) / d2) * r, y + ((ny - y) / d2) * r];
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      // quadratic Bezier through the corner
      const qx = (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * x + t * t * b[0];
      const qy = (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * y + t * t * b[1];
      out.push([qx, qy]);
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

export function tube(points, radius, { segs = 200, radial = 16, closed = false, tension = 0.5 } = {}) {
  const curve = points.isCurve ? points : new THREE.CatmullRomCurve3(points, closed, 'catmullrom', tension);
  const g = new THREE.TubeGeometry(curve, segs, radius, radial, closed);
  g.userData.curve = curve;
  return g;
}

export function cyl(rTop, rBot, h, seg = 48, open = false) {
  return new THREE.CylinderGeometry(rTop, rBot, h, seg, 1, open);
}

export function roundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

export function extrude(shape, depth, bevel = 0.1, { curveSegments = 24, bevelSegments = 5 } = {}) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments,
    curveSegments,
  });
  g.translate(0, 0, -depth / 2);
  g.computeVertexNormals();
  return g;
}

export function mesh(geo, mat, parent, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, name } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  if (s !== 1) m.scale.setScalar(s);
  if (name) m.name = name;
  parent?.add(m);
  return m;
}

// A canvas texture for printed marks (scales, labels). draw(ctx, w, h) paints it.
export function printed(w, h, draw, { repeat = false } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// A pulse that travels along a tube: emissive band at uPulse (0..1 along its length).
export function pulsed(mat, color, width = 0.06) {
  mat.userData.pulse = { uPulse: { value: -1 }, uPulseColor: { value: new THREE.Color(color) }, uPulseW: { value: width }, uPulseGain: { value: 1 } };
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    prev?.call(mat, sh, r);
    Object.assign(sh.uniforms, mat.userData.pulse);
    sh.vertexShader = sh.vertexShader
      .replace('void main() {', 'varying vec2 vPulseUv;\nvoid main() {\nvPulseUv = uv;');
    sh.fragmentShader = sh.fragmentShader
      .replace('void main() {', 'uniform float uPulse, uPulseW, uPulseGain; uniform vec3 uPulseColor; varying vec2 vPulseUv;\nvoid main() {')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float pd = (vPulseUv.x - uPulse) / uPulseW;
        totalEmissiveRadiance += uPulseColor * exp(-pd * pd) * uPulseGain * step(0.0, uPulse);`
      );
  };
  mat.customProgramCacheKey = () => `pulsed-${mat.type}`;
  return mat;
}
