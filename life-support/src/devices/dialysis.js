import * as THREE from 'three';
import { v3, lathe, rounded, cyl, mesh, plastic, glass, smooth, lerp } from './kit.js';

// A hollow-fibre dialyzer. Blood fills thousands of fibres from the red end and runs down them; cleaning
// fluid flows up around them the other way. Then the case is cut through to show the fibre ends.
const L = 22; // fibre length
export function dialyzer({ coarse = false } = {}) {
  const group = new THREE.Group();
  const body = new THREE.Group();
  body.rotation.z = -0.5;
  group.add(body);
  const clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e4);
  const planes = [clip];

  // clear polycarbonate case
  const shell = glass({ tint: 0xf4f8ff, rim: 0.42, face: 0.03, env: 1.7 });
  shell.clippingPlanes = planes;
  mesh(cyl(2.55, 2.55, L + 1.6, 96, true), shell, body);
  const inner = glass({ tint: 0xf4f8ff, rim: 0.25, face: 0.015, side: THREE.BackSide });
  inner.clippingPlanes = planes;
  mesh(cyl(2.38, 2.38, L + 1.6, 96, true), inner, body);
  // collars where the end caps join
  const collarMat = plastic(0xf1f2ee, 0.35, { clearcoat: 0.8, clippingPlanes: planes });
  for (const y of [L / 2 + 0.6, -L / 2 - 0.6]) mesh(cyl(2.85, 2.85, 1.3, 96), collarMat, body, { y });
  // end caps: red where blood goes in, blue where it comes out
  const capProfile = rounded([[2.75, 0], [2.8, 0.7], [2.35, 1.7], [1.15, 2.5], [0.58, 2.8], [0.58, 4.3], [0.78, 4.4], [0.78, 5.2], [0.001, 5.2]], 0.3, 4);
  const capRed = glass({ tint: 0xe0283c, face: 0.55, rim: 0.9, env: 1.2 });
  const capBlue = glass({ tint: 0x2f6fe0, face: 0.55, rim: 0.9, env: 1.2 });
  const top = mesh(lathe(capProfile, 72), capRed, body, { y: L / 2 + 1.25 });
  const bottom = mesh(lathe(capProfile, 72), capBlue, body, { y: -L / 2 - 1.25, rx: Math.PI });
  // side ports for the cleaning fluid
  const portMat = plastic(0xf1f2ee, 0.35, { clearcoat: 0.8, clippingPlanes: planes });
  for (const y of [L / 2 - 1.2, -L / 2 + 1.2]) {
    mesh(cyl(0.72, 0.72, 2.6, 32), portMat, body, { y, x: 3.6, rz: Math.PI / 2 });
    mesh(cyl(0.95, 0.95, 0.6, 32), portMat, body, { y, x: 4.6, rz: Math.PI / 2 });
  }

  // fibres: open tubes, so a cut shows them hollow
  const N = coarse ? 520 : 1100;
  const fibreGeo = new THREE.CylinderGeometry(0.058, 0.058, L, 7, 1, true);
  const fill = { uFill: { value: 0 }, uTime: { value: 0 } };
  const fibreMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, metalness: 0, side: THREE.DoubleSide, clippingPlanes: planes });
  fibreMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, fill);
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying float vAlong;\nvoid main() {\nvAlong = position.y;');
    sh.fragmentShader = sh.fragmentShader
      .replace('void main() {', `uniform float uFill, uTime; varying float vAlong;\nvoid main() {`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float from = ${(L / 2).toFixed(1)} - vAlong;           // distance from the red end
        float wet = 1.0 - smoothstep(uFill * ${L.toFixed(1)} - 0.6, uFill * ${L.toFixed(1)}, from);
        float flow = 0.82 + 0.18 * sin(vAlong * 5.0 + uTime * 9.0);
        vec3 dry = vec3(0.93, 0.9, 0.82);
        vec3 blood = vec3(0.62, 0.035, 0.06) * flow;
        diffuseColor.rgb = mix(dry, blood, wet);
        if (!gl_FrontFacing) diffuseColor.rgb *= 0.55;`
      );
  };
  const fibres = new THREE.InstancedMesh(fibreGeo, fibreMat, N);
  const m4 = new THREE.Matrix4(), golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) {
    const r = 2.22 * Math.sqrt((i + 0.5) / N), a = i * golden;
    m4.makeTranslation(Math.cos(a) * r, 0, Math.sin(a) * r);
    fibres.setMatrixAt(i, m4);
  }
  body.add(fibres);

  // cleaning fluid: specks drifting up between the fibres, against the blood
  const M = coarse ? 160 : 320;
  const pos = new Float32Array(M * 3), seed = new Float32Array(M);
  for (let i = 0; i < M; i++) {
    const r = 2.3 * Math.sqrt(Math.random()), a = Math.random() * Math.PI * 2;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = (Math.random() - 0.5) * L;
    pos[i * 3 + 2] = Math.sin(a) * r;
    seed[i] = Math.random();
  }
  const specksGeo = new THREE.BufferGeometry();
  specksGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  specksGeo.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const speckMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uOn: { value: 0 }, uPx: { value: 1 }, uClip: { value: 1e4 } },
    vertexShader: `attribute float seed; uniform float uTime, uPx; varying float vA; varying float vY;
      void main(){
        vec3 p = position;
        p.y = mod(p.y + ${(L / 2).toFixed(1)} + uTime * (1.6 + seed), ${L.toFixed(1)}) - ${(L / 2).toFixed(1)};
        vY = p.y;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vA = 0.5 + 0.5 * seed;
        gl_PointSize = uPx * (2.2 + 2.0 * seed) * (60.0 / -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform float uOn, uClip; varying float vA; varying float vY;
      void main(){
        if (vY > uClip) discard;
        float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.1, d) * vA * uOn;
        gl_FragColor = vec4(vec3(1.0, 0.92, 0.6) * a, a);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const specks = new THREE.Points(specksGeo, speckMat);
  specks.frustumCulled = false;
  body.add(specks);

  const wp = new THREE.Vector3(), wn = new THREE.Vector3(), nm = new THREE.Matrix3();
  return {
    group,
    radius: 15,
    usesClipping: true,
    labels: [
      { text: 'Blood in', obj: top, at: [0.16, 0.4] },
      { text: 'Blood out, cleaned', obj: bottom, at: [0.16, 0.4] },
      { text: 'Hollow fibres', obj: fibres, at: [0.56, 0.82], off: [0, 4] },
    ],
    setPixelRatio(px) {
      speckMat.uniforms.uPx.value = px;
    },
    update(u, t, reduced) {
      fill.uFill.value = smooth(0.08, 0.4, u);
      fill.uTime.value = reduced ? 0 : t;
      speckMat.uniforms.uTime.value = reduced ? 0 : t;
      speckMat.uniforms.uOn.value = smooth(0.2, 0.4, u) * (1 - smooth(1.0, 1.15, u));
      // the cut: slice down from the red end, lift the cap away, look into the bundle
      const cut = smooth(0.5, 0.66, u) * (1 - smooth(0.94, 1.1, u));
      const yCut = lerp(L / 2 + 6, L / 2 - 6.5, cut);
      top.position.y = L / 2 + 1.25 + cut * 9;
      top.material.userData.u.uFade.value = 1 - cut * 0.85;
      speckMat.uniforms.uClip.value = cut > 0.001 ? yCut : 1e4;
      group.rotation.y = reduced ? 0 : lerp(-0.4, 0.45, smooth(-0.1, 1.1, u)) + Math.sin(t * 0.33) * 0.02;
      group.rotation.x = reduced ? 0.3 * cut : lerp(0.1, 0.4, cut) + Math.sin(t * 0.27) * 0.015;
      // keep the cutting plane in world space, across the case at yCut
      body.updateWorldMatrix(true, false);
      if (cut <= 0.001) {
        clip.set(wn.set(0, -1, 0), 1e4);
        return;
      }
      wp.set(0, yCut, 0).applyMatrix4(body.matrixWorld);
      nm.getNormalMatrix(body.matrixWorld);
      wn.set(0, -1, 0).applyMatrix3(nm).normalize();
      clip.setFromNormalAndCoplanarPoint(wn, wp);
    },
  };
}
