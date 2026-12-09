import * as THREE from 'three';
import { v3, lathe, rounded, tube, cyl, mesh, metal, plastic, rubber, pulsed, smooth, lerp, glow } from './kit.js';

// A modern two-sided stethoscope, laid out like a product shot: chestpiece low left, headset high right.
// Each heartbeat sends a bright pulse up the tubing from the chestpiece to the ears.
export function stethoscope() {
  const group = new THREE.Group();
  const steel = metal(0xe9ebee, 0.1);
  const tubeCol = 0x3f8fc0;
  const black = rubber(0x16171a, 0.62);

  // ----- chestpiece: diaphragm on one face, bell on the other, turning on its stem -----
  const chest = new THREE.Group();
  chest.position.set(-12, -9, 0);
  group.add(chest);
  const head = new THREE.Group(); // spins about the stem (local X) to show either face
  chest.add(head);
  const body = rounded(
    [
      [1.95, 0.92], [2.34, 0.92], [2.44, 0.76], [2.44, 0.26], [2.2, 0.02], [1.55, -0.32], [1.02, -0.64],
      [0.92, -0.92], [1.06, -1.28], [1.46, -1.76], [1.62, -2.06], [1.52, -2.14], [1.36, -2.0], [0.9, -1.56],
      [0.42, -1.27], [0.0, -1.2],
    ],
    0.16,
    5
  );
  const shell = mesh(lathe(body, 96), steel, head);
  shell.rotation.x = Math.PI / 2; // diaphragm (+Y) faces the camera (+Z)
  const membraneMat = plastic(0x2b3036, 0.22, { clearcoat: 1, clearcoatRoughness: 0.08 });
  const membrane = mesh(cyl(2.0, 2.0, 0.08, 96), membraneMat, head, { z: 0.9, rx: Math.PI / 2 });
  const rimRing = mesh(new THREE.TorusGeometry(2.18, 0.17, 20, 120), black, head, { z: 0.93 });
  const bellRing = mesh(new THREE.TorusGeometry(1.5, 0.11, 16, 96), black, head, { z: -2.1 });
  // concentric ridges on the diaphragm, the way the real ones catch the light
  for (const r of [0.55, 1.05, 1.5]) mesh(new THREE.TorusGeometry(r, 0.025, 8, 96), membraneMat, head, { z: 0.95 });
  void rimRing;
  void bellRing;

  // stem
  const stem = mesh(cyl(0.3, 0.3, 2.6, 32), steel, chest, { x: 3.0, z: -0.55, rz: Math.PI / 2 });
  mesh(cyl(0.42, 0.42, 0.5, 32), steel, chest, { x: 2.0, z: -0.55, rz: Math.PI / 2 });
  mesh(cyl(0.5, 0.46, 0.8, 32), black, chest, { x: 4.4, z: -0.55, rz: Math.PI / 2 });
  void stem;

  // ----- tubing -----
  const P = (x, y, z) => v3(x, y, z).add(chest.position);
  const mainPts = [P(4.7, 0, -0.55), P(7.4, -0.6, -1.2), P(11.5, 1.2, -2.0), P(15.2, 5.4, -1.6), P(16.1, 10.6, -0.4), P(15.2, 14.6, 0.4)];
  const J = mainPts[mainPts.length - 1];
  const mainMat = pulsed(plastic(tubeCol, 0.34, { clearcoat: 0.8, clearcoatRoughness: 0.2 }), 0xbfe8ff, 0.09);
  mesh(tube(mainPts, 0.44, { segs: 260, radial: 20 }), mainMat, group);

  const branchMat = pulsed(plastic(tubeCol, 0.34, { clearcoat: 0.8, clearcoatRoughness: 0.2 }), 0xbfe8ff, 0.18);
  const ends = [];
  for (const side of [-1, 1]) {
    const a = J.clone(), b = v3(J.x + side * 1.35, J.y + 3.6, J.z), c = v3(J.x + side * 1.55, J.y + 4.6, J.z);
    mesh(tube([a, v3(J.x + side * 0.6, J.y + 1.6, J.z), b, c], 0.34, { segs: 60, radial: 16 }), branchMat, group);
    mesh(cyl(0.36, 0.36, 0.8, 24), steel, group, { x: c.x, y: c.y + 0.2, z: c.z, rz: side * -0.12 });
    ends.push(c);
  }
  // the split, wrapped in a metal yoke
  mesh(cyl(0.62, 0.5, 1.2, 32), steel, group, { x: J.x, y: J.y + 0.15, z: J.z });

  // ----- headset: two steel binaurals that spread apart, then curl in toward the ears -----
  const tips = [];
  for (const [i, side] of [-1, 1].entries()) {
    const c = ends[i];
    const pts = [
      v3(c.x, c.y + 0.5, c.z),
      v3(c.x + side * 1.2, c.y + 4.0, c.z),
      v3(c.x + side * 2.9, c.y + 8.6, c.z - 0.2),
      v3(c.x + side * 3.4, c.y + 11.4, c.z),
      v3(c.x + side * 2.7, c.y + 13.0, c.z + 0.9),
      v3(c.x + side * 1.6, c.y + 13.4, c.z + 1.9),
    ];
    const g = tube(pts, 0.19, { segs: 140, radial: 14, tension: 0.5 });
    mesh(g, steel, group);
    const curve = g.userData.curve;
    const end = curve.getPoint(1), dir = curve.getTangent(1);
    const tip = mesh(
      lathe(rounded([[0.001, -0.15], [0.32, -0.15], [0.5, 0.15], [0.78, 0.42], [0.72, 0.82], [0.38, 1.04], [0.001, 1.08]], 0.12, 4), 48),
      black,
      group
    );
    tip.position.copy(end);
    tip.quaternion.setFromUnitVectors(v3(0, 1, 0), dir);
    tips.push(tip);
  }

  // A soft ring of light that leaves the diaphragm on each beat.
  const ripple = mesh(new THREE.RingGeometry(2.3, 2.6, 96), glow(0x9fdcff, 0), chest, { z: 1.0 });

  group.position.y = -5.4; // centre the whole instrument on its origin
  group.position.x = -1.5;
  const wrap = new THREE.Group();
  wrap.add(group);

  let beatAt = -10;
  return {
    group: wrap,
    radius: 19,
    labels: [
      { text: 'Diaphragm', obj: membrane, at: [0.3, 0.55] },
      { text: 'Bell', obj: bellRing, at: [0.62, 0.86] },
    ],
    beat(t) {
      beatAt = t;
    },
    update(u, t, reduced) {
      // Turn the head over on its stem halfway through: diaphragm first, then the bell.
      const flip = smooth(0.5, 0.66, u);
      head.rotation.x = flip * Math.PI;
      wrap.rotation.y = reduced ? 0 : lerp(-0.28, 0.32, smooth(-0.1, 1.1, u)) + Math.sin(t * 0.4) * 0.03;
      wrap.rotation.x = reduced ? 0 : Math.sin(t * 0.33) * 0.03;
      // heartbeat: the diaphragm flexes, a ripple leaves it, and a pulse runs to the ears
      const p = t - beatAt;
      const k = p < 0.5 ? Math.exp(-p * 9) : 0;
      membrane.scale.set(1, 1 + k * 0.9, 1);
      ripple.material.opacity = p < 0.7 ? (1 - p / 0.7) * 0.55 * (1 - flip) : 0;
      ripple.scale.setScalar(1 + p * 0.9);
      const q = p / 0.55;
      mainMat.userData.pulse.uPulse.value = q < 1 ? q / 0.82 : -1;
      branchMat.userData.pulse.uPulse.value = q < 1.25 && q > 0.8 ? (q - 0.8) / 0.4 : -1;
      mainMat.userData.pulse.uPulseGain.value = branchMat.userData.pulse.uPulseGain.value = 1.6;
    },
  };
}
