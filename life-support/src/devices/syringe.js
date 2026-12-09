import * as THREE from 'three';
import { v3, lathe, rounded, cyl, mesh, metal, plastic, rubber, glass, liquid, printed, extrude, smooth, lerp, sprite } from './kit.js';

// A 10 ml syringe with an orange 25-gauge needle. Scrolling pushes the plunger home and a drop forms at the tip.
const TOP = 4.2; // inside front of the barrel
const START = -2.4; // where the stopper starts (about 6.6 ml)
const END = 4.0;

export function syringe() {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  // barrel, with shoulder and Luer tip
  const barrelProfile = rounded(
    [[0.8, -4.45], [0.86, -4.45], [0.86, 4.15], [0.76, 4.45], [0.34, 4.62], [0.24, 4.7], [0.19, 5.55], [0.12, 5.6]],
    0.08,
    3
  );
  mesh(lathe(barrelProfile, 72), glass({ rim: 0.62, face: 0.045, tint: 0xeaf6ff }), body);
  // inside wall, so the barrel reads as thick moulded plastic
  mesh(lathe([[0.78, -4.4], [0.78, 4.12]], 72), glass({ rim: 0.32, face: 0.02, tint: 0xeaf6ff, side: THREE.BackSide }), body);

  // finger flange
  const fl = new THREE.Shape();
  fl.absellipse(0, 0, 1.95, 0.95, 0, Math.PI * 2, false, 0);
  fl.holes.push(new THREE.Path().absarc(0, 0, 0.8, 0, Math.PI * 2, true));
  const flange = mesh(extrude(fl, 0.16, 0.05), glass({ rim: 0.7, face: 0.08, tint: 0xeaf6ff }), body, { y: -4.5, rx: Math.PI / 2 });
  void flange;

  // printed scale: 10 ml, a line every 0.2 ml, numbers every 1 ml
  const scale = printed(1024, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#101418';
    g.font = '600 40px Saira, sans-serif';
    g.textBaseline = 'middle';
    for (let i = 0; i <= 50; i++) {
      const y = h - 30 - (i / 50) * (h - 60);
      const major = i % 5 === 0;
      g.fillRect(w * 0.06, y - (major ? 2.5 : 1.5), major ? w * 0.16 : w * 0.09, major ? 5 : 3);
      if (major && i > 0) {
        g.save();
        g.translate(w * 0.245, y);
        g.fillText(String(i / 5), 0, 0);
        g.restore();
      }
    }
  });
  const scaleMat = new THREE.MeshBasicMaterial({ map: scale, transparent: true, depthWrite: false, side: THREE.FrontSide, opacity: 0.92 });
  // a cylinder band that covers the front third of the barrel; texture u runs around, v along
  const band = new THREE.CylinderGeometry(0.868, 0.868, 7.2, 64, 1, true, -Math.PI * 0.62, Math.PI * 0.9);
  const sm = mesh(band, scaleMat, body, { y: 0.35 });
  sm.rotation.y = 0.15;

  // liquid
  const liq = mesh(cyl(0.74, 0.74, 1, 64), liquid(0xa8e4ff, { body: 0.2, rim: 0.6 }), body);
  const tipLiq = mesh(lathe([[0.74, 4.15], [0.3, 4.52], [0.1, 5.5]], 40), liquid(0xa8e4ff, { body: 0.2, rim: 0.6 }), body);

  // plunger: rubber stopper, cross-ribbed rod, thumb press
  const plunger = new THREE.Group();
  body.add(plunger);
  const black = rubber(0x17181b, 0.55);
  mesh(
    lathe(
      [[0.001, 0.3], [0.42, 0.22], [0.76, 0.02], [0.78, -0.12], [0.7, -0.24], [0.78, -0.38], [0.7, -0.54], [0.78, -0.7], [0.74, -0.98], [0.001, -0.98]],
      64
    ),
    black,
    plunger
  );
  const rodMat = plastic(0xf3f4f1, 0.4, { clearcoat: 0.3 });
  const ribA = new THREE.BoxGeometry(1.22, 9.4, 0.13);
  mesh(ribA, rodMat, plunger, { y: -5.75 });
  mesh(ribA, rodMat, plunger, { y: -5.75, ry: Math.PI / 2 });
  mesh(cyl(0.32, 0.32, 0.5, 24), rodMat, plunger, { y: -1.2 });
  const thumb = mesh(cyl(1.18, 1.18, 0.2, 64), rodMat, plunger, { y: -10.5 });
  mesh(new THREE.TorusGeometry(1.1, 0.07, 8, 64), rodMat, plunger, { y: -10.4, rx: Math.PI / 2 });

  // needle hub (orange: 25 gauge) and needle
  const hubMat = glass({ tint: 0xff8a1f, face: 0.42, rim: 0.85, env: 1.1 });
  mesh(lathe(rounded([[0.4, 4.9], [0.46, 5.3], [0.4, 6.4], [0.22, 6.75], [0.12, 6.9]], 0.06, 3), 48), hubMat, body);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    mesh(new THREE.BoxGeometry(0.08, 1.1, 0.22), hubMat, body, { x: Math.cos(a) * 0.46, z: Math.sin(a) * 0.46, y: 5.6, ry: -a });
  }
  const steel = metal(0xe8eaee, 0.12);
  mesh(cyl(0.05, 0.05, 3.6, 16), steel, body, { y: 8.6 });
  // bevelled point
  const point = mesh(cyl(0.0, 0.05, 0.5, 16), steel, body, { y: 10.65 });
  point.scale.set(1, 1, 0.5);

  // the drop
  const drop = mesh(new THREE.SphereGeometry(0.16, 24, 16), liquid(0xa8e4ff, { body: 0.35, rim: 0.85 }), body, { y: 10.95 });
  const sparkle = sprite(0xffffff, 0.9, 0);
  drop.add(sparkle);

  body.rotation.z = -0.82; // needle up and to the right
  body.position.set(-0.6, 0.4, 0);

  return {
    group,
    radius: 11.5,
    labels: [
      { text: 'Hollow needle', obj: point, at: [0.24, 0.42] },
      { text: 'Plunger', obj: thumb, at: [0.24, 0.42] },
    ],
    update(u, t, reduced) {
      const push = smooth(0.44, 0.8, u);
      const s = lerp(START, END, push);
      plunger.position.y = s;
      const len = Math.max(0.0001, TOP - s);
      liq.scale.y = len;
      liq.position.y = s + len / 2 + 0.15;
      liq.visible = len > 0.05;
      // the drop swells at the tip once the barrel is nearly empty, then falls away
      const d = smooth(0.66, 0.8, u), fall = smooth(0.84, 0.98, u);
      drop.scale.setScalar(Math.max(0.001, d * (1 - fall * 0.2)));
      // the body is turned 0.82 rad, so straight down on screen is (0.73, -0.68) in its frame
      drop.position.x = fall * 2.2;
      drop.position.y = 10.95 + d * 0.12 - fall * 2.05;
      drop.material.userData.u.uFade.value = 1 - fall;
      sparkle.material.opacity = d * (1 - fall) * 0.7;
      tipLiq.visible = push < 0.995;
      group.rotation.y = reduced ? 0.2 : lerp(-0.55, 0.65, smooth(-0.1, 1.1, u)) + Math.sin(t * 0.37) * 0.025;
      group.rotation.x = reduced ? 0 : 0.18 + Math.sin(t * 0.3) * 0.025;
    },
  };
}
