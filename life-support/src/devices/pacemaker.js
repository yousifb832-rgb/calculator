import * as THREE from 'three';
import { v3, tube, cyl, mesh, metal, plastic, glass, extrude, printed, pulsed, sprite, smooth, lerp } from './kit.js';

// A modern pacemaker: welded titanium can, clear epoxy header, two leads. Each paced beat runs down
// the leads as a pulse of light. Midway the can opens up to show the battery and the circuit.
export function pacemaker() {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  const ti = metal(0xd2cdc4, 0.24, { anisotropy: 0.7 });
  const can = canShape();
  const front = mesh(extrude(can, 0.22, 0.2, { curveSegments: 48, bevelSegments: 6 }), ti, body, { z: 0.24 });
  const back = mesh(extrude(can, 0.22, 0.2, { curveSegments: 48, bevelSegments: 6 }), ti, body, { z: -0.24 });
  // laser-etched lettering on the face
  const etch = printed(512, 256, (g, w, h) => {
    g.fillStyle = 'rgba(70,66,60,0.55)';
    g.font = '600 46px Saira, sans-serif';
    g.textAlign = 'center';
    g.fillText('DDDR  1.5 V', w / 2, h * 0.42);
    g.font = '500 30px Saira, sans-serif';
    g.fillText('SN 1958-1008', w / 2, h * 0.66);
  });
  mesh(new THREE.PlaneGeometry(3.4, 1.7), new THREE.MeshBasicMaterial({ map: etch, transparent: true, depthWrite: false }), front, { z: 0.33, y: -0.5 });

  // inside: battery, hybrid circuit, capacitor, feedthrough pins
  const inside = new THREE.Group();
  body.add(inside);
  const battery = mesh(extrude(batteryShape(), 0.5, 0.06), metal(0xa9b0b8, 0.32), inside, { y: -0.75 });
  const bl = printed(256, 128, (g, w, h) => {
    g.fillStyle = '#2f5fa8';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#e8eef8';
    g.font = '700 40px Saira, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('Li / I₂', w / 2, h / 2);
  });
  mesh(new THREE.PlaneGeometry(1.8, 0.9), new THREE.MeshBasicMaterial({ map: bl, toneMapped: false }), battery, { z: 0.33 });
  const pcbTex = printed(512, 256, (g, w, h) => {
    g.fillStyle = '#123f36';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d6a74a';
    g.lineWidth = 3;
    for (let i = 0; i < 40; i++) {
      g.beginPath();
      let x = Math.random() * w, y = Math.random() * h;
      g.moveTo(x, y);
      for (let k = 0; k < 4; k++) {
        if (k % 2) y += (Math.random() - 0.5) * 120;
        else x += (Math.random() - 0.5) * 160;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    g.fillStyle = '#d6a74a';
    for (let i = 0; i < 60; i++) g.fillRect(Math.random() * w, Math.random() * h, 8, 8);
  });
  const pcb = mesh(new THREE.BoxGeometry(3.6, 1.35, 0.1), new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.5, metalness: 0.2 }), inside, { y: 1.18, z: 0.05 });
  const chipMat = new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.35 });
  for (const [x, y, w, h] of [[-1.0, 1.25, 0.9, 0.7], [0.3, 1.05, 0.6, 0.5], [1.15, 1.32, 0.5, 0.42]]) mesh(new THREE.BoxGeometry(w, h, 0.16), chipMat, inside, { x, y, z: 0.17 });
  mesh(cyl(0.3, 0.3, 1.2, 24), metal(0x8a8f96, 0.3), inside, { x: 1.4, y: 0.6, z: 0.1, rz: Math.PI / 2 });
  const gold = metal(0xd9b25c, 0.2);
  for (const x of [-0.6, 0, 0.6]) mesh(cyl(0.04, 0.04, 0.9, 8), gold, inside, { x, y: 2.1 });

  // clear epoxy header with two connector bores
  const header = new THREE.Group();
  header.position.y = 2.72;
  body.add(header);
  mesh(extrude(roundedHeader(), 0.95, 0.18), glass({ tint: 0xdaf2ff, face: 0.16, rim: 0.7, env: 1.5 }), header);
  const ring = metal(0xd9dde2, 0.15);
  for (const y of [-0.2, 0.32]) {
    mesh(cyl(0.18, 0.18, 3.0, 24), ring, header, { y, rz: Math.PI / 2, x: 0.2 });
    for (const x of [-0.9, 0.2, 1.2]) mesh(cyl(0.24, 0.24, 0.2, 24), ring, header, { x, y, rz: Math.PI / 2 });
  }
  mesh(cyl(0.2, 0.2, 0.3, 6), metal(0x9aa0a8, 0.25), header, { x: -1.2, y: 0.62 });

  // leads: silicone-coated coils looping away to tip electrodes
  const leadMats = [];
  const tips = [];
  const routes = [
    [v3(1.8, 2.52, 0), v3(3.6, 2.6, 0.2), v3(5.4, 1.0, 0.6), v3(5.2, -2.6, 0.9), v3(3.0, -4.4, 1.2), v3(0.4, -4.6, 1.4), v3(-2.0, -5.4, 1.6), v3(-3.6, -7.6, 1.8), v3(-3.4, -10.6, 2.0), v3(-2.0, -13.2, 2.2)],
    [v3(1.8, 3.04, 0), v3(4.2, 3.4, -0.3), v3(6.6, 1.8, -0.6), v3(7.0, -2.0, -0.4), v3(5.6, -5.6, 0.0), v3(4.0, -8.0, 0.4), v3(4.4, -10.6, 0.8), v3(6.0, -12.6, 1.0)],
  ];
  for (const pts of routes) {
    const m = pulsed(plastic(0xf2f4f6, 0.42, { clearcoat: 0.6 }), 0x8fd0ff, 0.07);
    leadMats.push(m);
    const g = tube(pts, 0.13, { segs: 240, radial: 12 });
    mesh(g, m, body);
    const end = g.userData.curve.getPoint(1), dir = g.userData.curve.getTangent(1);
    const tip = new THREE.Group();
    tip.position.copy(end);
    tip.quaternion.setFromUnitVectors(v3(0, 1, 0), dir);
    body.add(tip);
    mesh(cyl(0.15, 0.15, 0.4, 16), metal(0xc9ced4, 0.15), tip, { y: 0.2 });
    const helix = [];
    for (let i = 0; i <= 60; i++) {
      const a = (i / 60) * Math.PI * 6;
      helix.push(v3(Math.cos(a) * 0.12, 0.4 + (i / 60) * 0.55, Math.sin(a) * 0.12));
    }
    mesh(tube(helix, 0.025, { segs: 120, radial: 5, tension: 0 }), metal(0xdfe3e8, 0.15), tip);
    const s = sprite(0x9fdcff, 2.6, 0);
    s.position.y = 0.6;
    tip.add(s);
    tips.push(s);
  }

  body.rotation.set(0.05, 0, -0.12);
  body.position.set(-1.4, 2.6, 0);
  let pacedAt = -10;

  return {
    group,
    radius: 9.2,
    labels: [
      { text: 'Titanium case', obj: back, at: [0.16, 0.36] },
      { text: 'Lithium–iodine battery', obj: battery, at: [0.52, 0.8] },
      { text: 'Timing circuit', obj: pcb, at: [0.52, 0.8] },
      { text: 'Leads to the heart', obj: tips[0], at: [0.16, 0.36] },
    ],
    beat(t) {
      pacedAt = t;
    },
    update(u, t, reduced) {
      const open = smooth(0.46, 0.62, u) * (1 - smooth(0.86, 0.98, u));
      // the front half swings out to the side like a door, so the camera sees straight in
      front.position.set(open * 6.2, open * 0.4, 0.24 + open * 2.4);
      front.rotation.y = open * -1.05;
      back.position.z = -0.24 - open * 0.5;
      inside.position.z = open * 0.5;
      header.position.y = 2.72 + open * 0.9;
      const p = t - pacedAt;
      for (const [i, m] of leadMats.entries()) {
        m.userData.pulse.uPulse.value = p < 0.5 ? p / 0.42 : -1;
        m.userData.pulse.uPulseGain.value = 1.8;
        tips[i].material.opacity = p > 0.38 && p < 0.9 ? Math.exp(-(p - 0.42) * 8) * 0.9 : 0;
      }
      group.rotation.y = reduced ? -0.2 : lerp(-0.55, 0.35, smooth(-0.1, 1.1, u)) + Math.sin(t * 0.36) * 0.025;
      group.rotation.x = reduced ? 0 : Math.sin(t * 0.28) * 0.03 + open * 0.1;
    },
  };
}

// The can: rounded at the bottom, flatter shoulders where the header sits.
function canShape() {
  const s = new THREE.Shape();
  s.moveTo(-2.3, 2.45);
  s.lineTo(2.3, 2.45);
  s.quadraticCurveTo(2.55, 2.45, 2.55, 2.1);
  s.lineTo(2.55, 0.2);
  s.bezierCurveTo(2.55, -1.9, 1.3, -2.55, 0, -2.55);
  s.bezierCurveTo(-1.3, -2.55, -2.55, -1.9, -2.55, 0.2);
  s.lineTo(-2.55, 2.1);
  s.quadraticCurveTo(-2.55, 2.45, -2.3, 2.45);
  return s;
}

function batteryShape() {
  const s = new THREE.Shape();
  s.moveTo(-2.1, 0.75);
  s.lineTo(2.1, 0.75);
  s.lineTo(2.1, -0.2);
  s.bezierCurveTo(2.1, -1.4, 1.1, -1.75, 0, -1.75);
  s.bezierCurveTo(-1.1, -1.75, -2.1, -1.4, -2.1, -0.2);
  s.lineTo(-2.1, 0.75);
  return s;
}

function roundedHeader() {
  const s = new THREE.Shape();
  s.moveTo(-2.3, -0.55);
  s.lineTo(2.1, -0.55);
  s.quadraticCurveTo(2.5, -0.55, 2.5, -0.1);
  s.lineTo(2.3, 0.75);
  s.quadraticCurveTo(2.2, 1.0, 1.8, 1.0);
  s.lineTo(-1.6, 1.0);
  s.quadraticCurveTo(-2.3, 1.0, -2.4, 0.4);
  s.lineTo(-2.4, -0.3);
  s.quadraticCurveTo(-2.4, -0.55, -2.3, -0.55);
  return s;
}
