import * as THREE from 'three';
import { v3, tube, cyl, mesh, metal, plastic, rubber, extrude, roundedRectShape, printed, sprite, glow, smooth, lerp } from './kit.js';

// A pair of external paddles facing each other like an open book. Holding the charge button fills
// them with current, arcs crawl between the plates, and the shock throws them all out at once.
export function defib() {
  const group = new THREE.Group();
  const plateMat = metal(0xe7e9ec, 0.12, { emissive: new THREE.Color(0xffb21e), emissiveIntensity: 0 });
  const housingMat = plastic(0x2a2c30, 0.4, { clearcoat: 0.7, clearcoatRoughness: 0.3 });
  const gripMat = rubber(0x3a3d42, 0.6);
  const cordMat = plastic(0x34373c, 0.45, { clearcoat: 0.5 });
  const paddles = [], plates = [];

  for (const side of [-1, 1]) {
    const p = new THREE.Group();
    // contact face at z = 0 facing -Z; handle out the back
    mesh(extrude(roundedRectShape(8.6, 11.4, 2.6), 0.5, 0.25), plateMat, p, { z: 0.5 });
    mesh(extrude(roundedRectShape(9.6, 12.4, 3.0), 1.4, 0.7), housingMat, p, { z: 2.0 });
    const a = v3(0, -1.2, 3.3), b = v3(0, 6.0, 11.0);
    const dir = b.clone().sub(a).normalize();
    const grip = mesh(new THREE.CapsuleGeometry(1.7, a.distanceTo(b) - 1.0, 10, 28), gripMat, p);
    grip.position.copy(a).add(b).multiplyScalar(0.5);
    grip.quaternion.setFromUnitVectors(v3(0, 1, 0), dir);
    mesh(cyl(1.35, 1.6, 1.4, 32), housingMat, p, { y: -1.4, z: 3.5, rx: Math.PI / 2 });
    // shock button on top of the grip; the right paddle also carries the charge button
    const tip = b.clone().add(dir.clone().multiplyScalar(1.3));
    const btn = mesh(cyl(0.8, 0.8, 0.6, 32), plastic(0xff5a1f, 0.3, { emissive: new THREE.Color(0xff5a1f), emissiveIntensity: 0.15 }), p);
    btn.position.copy(tip);
    btn.quaternion.copy(grip.quaternion);
    if (side > 0) {
      const c = mesh(cyl(0.62, 0.62, 0.5, 32), plastic(0xffd21f, 0.3), p);
      c.position.copy(a).lerp(b, 0.62).add(v3(1.7, 0, 0));
      c.quaternion.setFromUnitVectors(v3(0, 1, 0), v3(1, 0, 0));
    }
    // printed position label on the housing
    const label = printed(512, 128, (g, w, h) => {
      g.fillStyle = '#e9ebe7';
      g.font = '700 74px Saira, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(side < 0 ? 'APEX' : 'STERNUM', w / 2, h / 2 + 4);
    });
    mesh(new THREE.PlaneGeometry(6.2, 1.55), new THREE.MeshBasicMaterial({ map: label, transparent: true, toneMapped: false, depthWrite: false }), p, { y: -4.6, z: 3.43 });

    // place: contact faces turned toward each other, opened toward the camera like a book
    p.position.set(side * 7.2, 0, 0);
    p.rotation.y = side * (Math.PI / 2 + 0.5);
    p.rotation.z = side * 0.06;

    // a coiled cord rising out of the grip and up out of frame, as if to the machine above.
    // The path is set in the pair's own space so it never hangs across the text beside it.
    p.updateMatrix();
    const toLocal = p.matrix.clone().invert();
    const above = (x, y, z) => v3(side * x, y, z).applyMatrix4(toLocal);
    const base = new THREE.CatmullRomCurve3([
      tip.clone().add(v3(0, 0.6, 0.6)),
      tip.clone().add(dir.clone().multiplyScalar(3.2)),
      above(19, 14, -12),
      above(17, 24, -18),
      above(15, 40, -22),
    ]);
    const frames = base.computeFrenetFrames(700, false);
    const pts = [];
    for (let i = 0; i <= 700; i++) {
      const t = i / 700, q = base.getPointAt(t), ang = t * Math.PI * 2 * 36;
      const r = i < 14 ? 0.05 * i : 0.7; // starts straight out of the grip, then coils
      pts.push(q.add(frames.normals[i].clone().multiplyScalar(Math.cos(ang) * r)).add(frames.binormals[i].clone().multiplyScalar(Math.sin(ang) * r)));
    }
    mesh(tube(pts, 0.24, { segs: 1400, radial: 6, tension: 0 }), cordMat, p).userData.noPreview = true;
    group.add(p);
    paddles.push(p);
    plates.push(p);
  }

  // arcs between the plates: jagged bolts rebuilt many times a second while charged
  const arcMat = glow(0xd9ecff, 0), haloMat = glow(0x8fb8ff, 0);
  const arcs = [];
  for (let i = 0; i < 3; i++) {
    const core = new THREE.Mesh(new THREE.BufferGeometry(), arcMat);
    const halo = new THREE.Mesh(new THREE.BufferGeometry(), haloMat);
    group.add(core, halo);
    arcs.push({ core, halo, at: -1 });
  }
  const glows = plates.map((p) => {
    const s = sprite(0xffc46b, 9, 0);
    group.add(s);
    return s;
  });
  const flash = sprite(0xffffff, 40, 0);
  group.add(flash);

  const A = new THREE.Vector3(), B = new THREE.Vector3();
  function bolt(a, b, rough) {
    let pts = [a.clone(), b.clone()];
    let amp = a.distanceTo(b) * 0.2 * rough;
    for (let level = 0; level < 5; level++) {
      const next = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const m = pts[i].clone().lerp(pts[i + 1], 0.5);
        m.x += (Math.random() - 0.5) * amp * 0.5;
        m.y += (Math.random() - 0.5) * amp;
        m.z += (Math.random() - 0.5) * amp;
        next.push(pts[i], m);
      }
      next.push(pts[pts.length - 1]);
      pts = next;
      amp *= 0.55;
    }
    return new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0);
  }

  // the shake moves this inner group; the world places the outer one
  const wrap = new THREE.Group();
  wrap.add(group);

  let lastBuild = 0;
  return {
    group: wrap,
    radius: 17,
    labels: [
      { text: 'Apex paddle', obj: paddles[0].children[0], at: [0.12, 0.3] },
      { text: 'Sternum paddle', obj: paddles[1].children[0], at: [0.12, 0.3] },
    ],
    update(u, t, reduced, dt, fx) {
      const charge = fx.charge || 0;
      const since = fx.shockAt >= 0 ? t - fx.shockAt : 99;
      const burst = since < 0.6 ? Math.exp(-since * 6) : 0;
      plateMat.emissiveIntensity = charge * 0.9 + burst * 3;
      // the plate faces, in world space
      for (const [i, p] of paddles.entries()) {
        p.updateWorldMatrix(true, false);
        const c = v3(0, 0, -0.2).applyMatrix4(p.matrix);
        glows[i].position.copy(c);
        glows[i].material.opacity = charge * 0.55 + burst;
        glows[i].scale.setScalar(6 + charge * 5 + burst * 10);
      }
      A.copy(glows[0].position);
      B.copy(glows[1].position);
      flash.position.copy(A).lerp(B, 0.5);
      flash.material.opacity = reduced ? burst * 0.3 : burst * 1.2;
      const live = charge > 0.12 || burst > 0.02;
      const strength = Math.max(smooth(0.12, 1, charge) * 0.8, burst);
      arcMat.opacity = strength;
      haloMat.opacity = strength * 0.35;
      if (live && t - lastBuild > (burst > 0.02 ? 0.03 : 0.07)) {
        lastBuild = t;
        for (const [i, arc] of arcs.entries()) {
          const on = burst > 0.02 || i < 1 + Math.floor(charge * 2.5);
          arc.core.visible = arc.halo.visible = on;
          if (!on) continue;
          const a = A.clone().add(v3(0, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 4));
          const b = B.clone().add(v3(0, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 4));
          const curve = bolt(a, b, 0.6 + burst);
          arc.core.geometry.dispose();
          arc.halo.geometry.dispose();
          arc.core.geometry = new THREE.TubeGeometry(curve, 64, 0.11 + burst * 0.14, 5, false);
          arc.halo.geometry = new THREE.TubeGeometry(curve, 32, 0.55 + burst * 0.8, 6, false);
        }
      }
      if (!live) for (const arc of arcs) arc.core.visible = arc.halo.visible = false;
      // the paddles shiver with charge and jump at the shock
      const shake = reduced ? 0 : charge * 0.04 + burst * 0.5;
      group.position.set((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake, 0);
      group.rotation.y = reduced ? 0 : lerp(0.3, -0.25, smooth(-0.1, 1.1, u)) + Math.sin(t * 0.3) * 0.02;
      group.rotation.x = reduced ? 0.1 : 0.12 + Math.sin(t * 0.26) * 0.015;
    },
  };
}
