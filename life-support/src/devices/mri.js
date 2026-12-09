import * as THREE from 'three';
import { v3, lathe, rounded, cyl, mesh, metal, plastic, glass, glow, printed, sprite, smooth, lerp } from './kit.js';

// An MRI scanner. The housing is sliced in half to show what's inside: the helium-cooled superconducting
// magnet, the gradient coils that make the knocking, and the radio antenna around the bore. The layers
// slide out like drawers, slide back, and then the camera flies down the bore into the light.
export function mri() {
  const group = new THREE.Group();
  const magnet = new THREE.Group();
  magnet.rotation.x = Math.PI / 2; // lathe axis (Y) becomes the bore axis (Z, toward the camera)
  group.add(magnet);
  const clip = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 1e4);
  const planes = [clip];
  const withClip = (m) => {
    m.clippingPlanes = planes;
    m.side = THREE.DoubleSide;
    return m;
  };

  // housing: one rounded ring, bore 68 cm across
  const shellMat = withClip(plastic(0xeef1f4, 0.3, { clearcoat: 1, clearcoatRoughness: 0.12 }));
  shellMat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb = vec3(0.28, 0.3, 0.34);');
  };
  shellMat.customProgramCacheKey = () => 'mri-shell';
  const profile = rounded(
    [[34, 72], [34, -80], [40, -84], [102, -84], [108, -70], [108, 60], [106, 80], [96, 88], [48, 88], [38, 82], [34, 72]],
    5,
    5
  );
  const housing = mesh(lathe(profile, 160), shellMat, magnet);
  // ambient light ring on the front face
  const ringMat = glow(0x7fd2ff, 0.85);
  mesh(new THREE.TorusGeometry(70, 0.9, 12, 160), ringMat, magnet, { y: 88.6, rx: Math.PI / 2 });

  // bore liner and the light at the far end
  const liner = new THREE.ShaderMaterial({
    uniforms: { uBright: { value: 0.0 } },
    vertexShader: `varying float vY; void main(){ vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uBright; varying float vY;
      void main(){ float k = smoothstep(80.0, -80.0, vY); vec3 c = mix(vec3(0.82, 0.86, 0.9), vec3(1.0), k);
        c = mix(c * 0.92, vec3(1.0), uBright * (0.4 + 0.6 * k)); gl_FragColor = vec4(c, 1.0); }`,
    side: THREE.BackSide,
  });
  mesh(cyl(33.7, 33.7, 160, 96, true), liner, magnet, { y: -4 });
  const backLight = mesh(new THREE.CircleGeometry(33.7, 96), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), magnet, { y: -83.5, rx: Math.PI / 2 });
  void backLight;

  // ----- inside the housing -----
  const inner = new THREE.Group();
  magnet.add(inner);
  const steel = withClip(metal(0xb9c0c8, 0.3));
  mesh(cyl(100, 100, 154, 128, true), steel, inner, { y: 1 });
  mesh(cyl(41, 41, 154, 96, true), steel, inner, { y: 1 });
  for (const y of [78, -76]) mesh(new THREE.RingGeometry(41, 100, 128, 1), steel, inner, { y, rx: Math.PI / 2 });
  // liquid helium vessel
  const helium = glass({ tint: 0x9fe3ff, face: 0.16, rim: 0.5, env: 1.0 });
  helium.clippingPlanes = planes;
  mesh(cyl(84, 84, 140, 128, true), helium, inner);
  mesh(cyl(54, 54, 140, 128, true), helium, inner);
  // superconducting coils
  const wind = printed(1024, 64, (g, w, h) => {
    g.fillStyle = '#8a4a22';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) {
      g.fillStyle = y % 6 ? '#e0975c' : '#b8683a';
      g.fillRect(0, y, w, 2);
    }
  });
  wind.wrapS = THREE.RepeatWrapping;
  wind.repeat.set(8, 1);
  const coilMat = withClip(new THREE.MeshStandardMaterial({ map: wind, metalness: 0.75, roughness: 0.3, envMapIntensity: 1.1 }));
  const coils = new THREE.Group();
  inner.add(coils);
  for (const [y, w] of [[64, 12], [40, 9], [14, 8], [-14, 8], [-40, 9], [-64, 12]]) {
    mesh(lathe([[60, y - w / 2], [76, y - w / 2], [76, y + w / 2], [60, y + w / 2], [60, y - w / 2]], 128), coilMat, coils);
  }
  for (const y of [50, -50]) mesh(lathe([[88, y - 5], [95, y - 5], [95, y + 5], [88, y + 5], [88, y - 5]], 128), coilMat, coils);

  // gradient coils: copper fingerprints on a resin tube
  const gradTex = printed(1024, 512, (g, w, h) => {
    g.fillStyle = '#16372f';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d9925a';
    g.lineWidth = 3;
    for (const [cx, cy] of [[0.25, 0.33], [0.75, 0.33], [0.25, 0.67], [0.75, 0.67]]) {
      for (let k = 1; k <= 11; k++) {
        g.beginPath();
        g.ellipse(cx * w, cy * h, k * 10.5, k * 6.5, 0, 0, Math.PI * 2);
        g.stroke();
      }
    }
    for (let y = 8; y < 60; y += 7) {
      g.fillStyle = '#d9925a';
      g.fillRect(0, y, w, 2.5);
      g.fillRect(0, h - y, w, 2.5);
    }
  });
  const gradMat = withClip(new THREE.MeshStandardMaterial({ map: gradTex, metalness: 0.35, roughness: 0.45, emissive: new THREE.Color(0xff9a55), emissiveMap: gradTex, emissiveIntensity: 0 }));
  const gradient = new THREE.Group();
  inner.add(gradient);
  mesh(cyl(46, 46, 148, 128, true), gradMat, gradient);

  // radio-frequency body coil: a birdcage of copper rungs
  const rf = new THREE.Group();
  inner.add(rf);
  const rfMat = metal(0xd98a52, 0.22, { emissive: new THREE.Color(0x7fd2ff), emissiveIntensity: 0 });
  for (const y of [42, -42]) mesh(new THREE.TorusGeometry(38.2, 1.0, 12, 128), rfMat, rf, { y, rx: Math.PI / 2 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    mesh(cyl(0.75, 0.75, 84, 12), rfMat, rf, { x: Math.cos(a) * 38.2, z: Math.sin(a) * 38.2 });
  }
  const rfGlow = sprite(0x9fdcff, 140, 0);
  rf.add(rfGlow);
  rf.visible = false;

  // patient table
  const table = new THREE.Group();
  group.add(table);
  mesh(new THREE.BoxGeometry(54, 7, 230), plastic(0xd8dde2, 0.35, { clearcoat: 0.8 }), table, { y: -28, z: 62 });
  mesh(new THREE.BoxGeometry(46, 4, 200), plastic(0x3f5f8f, 0.6, { clearcoat: 0.2 }), table, { y: -23, z: 50 });
  mesh(new THREE.BoxGeometry(42, 64, 52), plastic(0xeef1f4, 0.3, { clearcoat: 1 }), table, { y: -64, z: 150 });

  const wp = new THREE.Vector3(), wn = new THREE.Vector3(), nm = new THREE.Matrix3();
  return {
    group,
    radius: 150,
    usesClipping: true,
    labels: [
      // anchors sit on the cut face (x = 0), top half: local z = -radius once the magnet is turned
      { text: 'Superconducting magnet', obj: coils, pos: [0, 40, -68], at: [0.4, 0.66] },
      { text: 'Liquid helium, −269 °C', obj: inner, pos: [0, 4, -84], at: [0.4, 0.66] },
      { text: 'Gradient coils: the knocking', obj: gradient, pos: [0, 60, -46], at: [0.47, 0.7] },
      { text: 'Radio antenna', obj: rf, pos: [0, 42, -38], at: [0.5, 0.7] },
    ],
    bore: magnet,
    update(u, t, reduced, dt, fx) {
      const cut = smooth(0.3, 0.44, u) * (1 - smooth(0.76, 0.86, u));
      const slide = smooth(0.46, 0.58, u) * (1 - smooth(0.68, 0.78, u));
      // the drawers come out toward the camera (the bore axis is local Y here)
      gradient.position.y = slide * 70;
      rf.position.y = slide * 150;
      rf.visible = cut > 0.001;
      const knock = fx.knock || 0;
      gradMat.emissiveIntensity = cut * knock * 0.9;
      rfMat.emissiveIntensity = cut * (0.15 + 0.6 * knock);
      rfGlow.material.opacity = cut * knock * 0.25;
      const fly = smooth(1.0, 1.18, u);
      table.position.y = -fly * 90; // the table drops away as we fly into the bore
      liner.uniforms.uBright.value = Math.max(fly, 0.15 + 0.1 * knock * (1 - cut));
      ringMat.opacity = 0.6 + 0.4 * Math.sin(t * 1.2) * 0.5;
      group.rotation.y = reduced ? -0.5 : lerp(-0.85, -0.35, smooth(-0.1, 0.8, u)) * (1 - fly) + Math.sin(t * 0.25) * 0.01 * (1 - fly);
      group.rotation.x = reduced ? 0 : 0.08 * (1 - fly);
      group.updateWorldMatrix(true, false);
      if (cut <= 0.001) {
        clip.set(wn.set(-1, 0, 0), 1e4);
        return;
      }
      const c = lerp(130, 0, cut);
      wp.set(c, 0, 0).applyMatrix4(group.matrixWorld);
      nm.getNormalMatrix(group.matrixWorld);
      wn.set(-1, 0, 0).applyMatrix3(nm).normalize();
      clip.setFromNormalAndCoplanarPoint(wn, wp);
      void housing;
    },
  };
}
