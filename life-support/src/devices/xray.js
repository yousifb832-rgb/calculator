import * as THREE from 'three';
import { v3, lathe, rounded, tube, cyl, mesh, metal, glass, glow, sprite, printed, smooth, lerp } from './kit.js';

// A rotating-anode X-ray tube. Electrons boil off a hot filament, slam into a spinning tungsten disc,
// and X-rays leave through the side of the glass, down onto a print of the first X-ray of a person.
export function xray() {
  const group = new THREE.Group();
  const tubeG = new THREE.Group();
  tubeG.rotation.z = Math.PI / 2; // anode to the left, X-ray window facing down
  tubeG.position.set(0.6, 6.2, 0);
  group.add(tubeG);

  const env = glass({ tint: 0xd8f0ff, rim: 0.5, face: 0.035, env: 1.8 });
  mesh(
    lathe(
      rounded(
        [[0.95, -11.6], [0.95, -10.1], [1.7, -9.0], [3.3, -7.6], [3.55, -6.2], [3.55, 3.4], [3.3, 5.1], [2.15, 6.2], [1.75, 6.9], [1.75, 10.4], [1.3, 11.0], [0.55, 11.2]],
        0.45,
        6
      ),
      96
    ),
    env,
    tubeG
  );

  // cathode: support rod, focusing cup, a tiny coiled filament
  const steel = metal(0xd9dce0, 0.22);
  mesh(tube([v3(0, -11.8, 0), v3(0, -8.6, 0), v3(-0.6, -6.2, 0), v3(-2.0, -4.1, 0), v3(-2.3, -3.1, 0)], 0.3, { segs: 60, radial: 12 }), steel, tubeG);
  mesh(lathe(rounded([[0.001, -3.2], [0.95, -3.2], [1.0, -2.55], [0.82, -2.4], [0.45, -2.62], [0.001, -2.62]], 0.08, 3), 48), steel, tubeG, { x: -2.3 });
  const coil = [];
  for (let i = 0; i <= 80; i++) {
    const a = (i / 80) * Math.PI * 2 * 7;
    coil.push(v3(-2.3 + Math.cos(a) * 0.09, -2.66 + Math.sin(a) * 0.09, -0.4 + (i / 80) * 0.8));
  }
  const filMat = new THREE.MeshBasicMaterial({ color: 0xff7a1a, toneMapped: false });
  mesh(tube(coil, 0.025, { segs: 160, radial: 6, tension: 0 }), filMat, tubeG);
  const filGlow = sprite(0xff8a2a, 2.2, 0);
  filGlow.position.set(-2.3, -2.55, 0);
  tubeG.add(filGlow);

  // anode assembly: bevelled tungsten disc, molybdenum stem, copper rotor, bearing shaft
  const spin = new THREE.Group();
  tubeG.add(spin);
  const tungsten = metal(0xbdb9b1, 0.3);
  mesh(lathe(rounded([[0.001, 1.6], [2.45, 1.6], [2.62, 1.45], [2.62, 1.28], [1.75, 0.86], [0.7, 0.8], [0.001, 0.8]], 0.08, 3), 96), tungsten, spin);
  // the focal track: a ring on the bevel that glows when the beam hits it
  const trackMat = glow(0xffa040, 0);
  mesh(lathe([[2.5, 1.22], [2.0, 0.99]], 96), trackMat, spin);
  // slots cut in the disc, so you can see it turn
  const slotMat = new THREE.MeshStandardMaterial({ color: 0x2a2724, metalness: 0.6, roughness: 0.6 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    mesh(new THREE.BoxGeometry(0.9, 0.82, 0.07), slotMat, spin, { x: Math.cos(a) * 1.95, z: Math.sin(a) * 1.95, y: 1.2, ry: -a });
  }
  mesh(cyl(0.38, 0.38, 2.1, 24), metal(0xa9a49c, 0.32), spin, { y: 2.6 });
  const copper = metal(0xc27a46, 0.28);
  mesh(cyl(1.2, 1.2, 4.0, 64), copper, spin, { y: 5.6 });
  mesh(cyl(1.26, 1.26, 0.3, 64), metal(0x8d5a36, 0.3), spin, { y: 3.75 });
  mesh(cyl(0.55, 0.55, 4.6, 24), steel, tubeG, { y: 9.9 });
  // stator windings outside the glass
  const stator = printed(512, 64, (g, w, h) => {
    g.fillStyle = '#6b3a1c';
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 4) {
      g.fillStyle = x % 8 ? '#c98a55' : '#a35f31';
      g.fillRect(x, 0, 2, h);
    }
  });
  stator.wrapS = THREE.RepeatWrapping;
  stator.repeat.set(6, 1);
  mesh(lathe(rounded([[2.0, 4.0], [3.05, 4.0], [3.05, 7.3], [2.0, 7.3]], 0.25, 4), 96), new THREE.MeshStandardMaterial({ map: stator, metalness: 0.7, roughness: 0.35 }), tubeG);

  // electron beam and focal spot
  const eBeam = mesh(cyl(0.05, 0.05, 3.5, 8, true), glow(0x9fd3ff, 0), tubeG, { x: -2.25, y: -0.75 });
  const spot = sprite(0xfff1d6, 3.4, 0);
  spot.position.set(-2.25, 1.0, 0);
  tubeG.add(spot);

  // the X-ray cone, from the focal spot down through the window to the print
  const coneMat = new THREE.ShaderMaterial({
    uniforms: { uOn: { value: 0 }, uTime: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uOn, uTime; varying vec2 vUv;
      void main(){
        float along = 1.0 - vUv.y;            // 0 at the spot, 1 at the print
        float edge = sin(vUv.x * 3.14159 * 2.0) * 0.5 + 0.5;
        float flick = 0.85 + 0.15 * sin(uTime * 37.0 + along * 20.0);
        float a = uOn * flick * (0.95 - along * 0.55) * (0.5 + 0.5 * edge);
        gl_FragColor = vec4(vec3(0.62, 0.74, 1.0) * a, a * 0.3);
      }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(4.3, 12, 64, 1, true), coneMat);
  cone.position.set(-1.05 + 0.6, 6.2 - 2.25 - 6, 0); // apex at the focal spot, opening downward
  group.add(cone);

  // the print: blank paper that the hand develops onto
  const card = new THREE.Group();
  card.position.set(-0.4, -9.6, 0.6);
  card.rotation.set(-0.08, 0.04, 0.035);
  group.add(card);
  const W = 8.2, H = W * (1296 / 885);
  const shadowTex = printed(256, 256, (g) => {
    const grd = g.createRadialGradient(128, 128, 30, 128, 128, 128);
    grd.addColorStop(0, 'rgba(0,0,0,0.55)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 256, 256);
  });
  mesh(new THREE.PlaneGeometry(W * 1.5, H * 1.3), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, toneMapped: false }), card, { z: -0.4, y: -0.5, x: 0.4 });
  mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ color: 0xece9e1, toneMapped: false }), card);
  const imgMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, toneMapped: false });
  mesh(new THREE.PlaneGeometry(W, H), imgMat, card, { z: 0.01 });

  return {
    group,
    radius: 15.5,
    labels: [
      { text: 'Hot filament', obj: filGlow, at: [0.2, 0.37] },
      { text: 'Spinning tungsten disc', obj: spot, at: [0.24, 0.37] },
      { text: 'X-rays', obj: cone, at: [0.42, 0.62], off: [0, -2] },
    ],
    setTexture(name, tex) {
      if (name !== 'hand') return;
      tex.colorSpace = THREE.SRGBColorSpace;
      imgMat.map = tex;
      imgMat.needsUpdate = true;
    },
    update(u, t, reduced, dt) {
      const on = smooth(0.08, 0.2, u); // filament heats as we arrive
      const rpm = smooth(0.18, 0.36, u) * (1 - smooth(0.7, 0.9, u) * 0.6);
      const fire = smooth(0.38, 0.42, u) * (1 - smooth(0.6, 0.64, u));
      spin.rotation.y += dt * rpm * (reduced ? 1.5 : 7);
      filMat.color.setRGB(1, 0.48 * on + 0.1, 0.1 * on).multiplyScalar(0.3 + on * 1.4);
      filGlow.material.opacity = on * (0.7 + fire * 0.3);
      eBeam.material.opacity = fire * 0.8;
      spot.material.opacity = fire * (0.9 + 0.1 * Math.sin(t * 40));
      trackMat.opacity = fire * 0.85 + smooth(0.6, 0.9, u) * 0 + (u > 0.6 ? Math.max(0, 1 - (u - 0.6) * 4) * 0.4 : 0);
      coneMat.uniforms.uOn.value = fire;
      coneMat.uniforms.uTime.value = t;
      imgMat.opacity = smooth(0.42, 0.62, u);
      group.rotation.y = reduced ? 0 : lerp(0.32, -0.3, smooth(-0.1, 1.1, u)) + Math.sin(t * 0.35) * 0.02;
      group.rotation.x = reduced ? 0 : 0.06 + Math.sin(t * 0.29) * 0.02;
    },
  };
}
