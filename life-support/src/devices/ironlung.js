import * as THREE from 'three';
import { v3, lathe, rounded, tube, cyl, mesh, metal, plastic, rubber, glass, printed, extrude, smooth, lerp } from './kit.js';

// An Emerson-style tank respirator, painted enamel on a rolling frame. The bellows underneath breathe
// about 16 times a minute; later the camera pulls back to a ward full of them.
export const BREATH_PERIOD = 3.75;

export function ironLung({ coarse = false } = {}) {
  const group = new THREE.Group();
  const paint = plastic(0xd7a640, 0.42, { clearcoat: 0.9, clearcoatRoughness: 0.18 });
  const chrome = metal(0xe6e8eb, 0.14);
  const black = rubber(0x1d1e20, 0.7);

  // tank: a long cylinder on its side, head end at +X
  const tank = new THREE.Group();
  group.add(tank);
  mesh(cyl(38, 38, 196, 96, true), paint, tank, { rz: Math.PI / 2 }).material.side = THREE.DoubleSide;
  // domed foot end
  const dome = lathe(rounded([[38, 0], [37.6, -5], [33, -12], [20, -17.5], [0.001, -19]], 4, 6), 96);
  mesh(dome, paint, tank, { x: -98, rz: -Math.PI / 2 });
  // head plate with the neck opening and rubber collar
  const plate = new THREE.Shape();
  plate.absarc(0, 0, 39.5, 0, Math.PI * 2, false);
  plate.holes.push(new THREE.Path().absarc(0, 2, 11.5, 0, Math.PI * 2, true));
  mesh(extrude(plate, 2.4, 1.2, { curveSegments: 64 }), chrome, tank, { x: 99, ry: Math.PI / 2 });
  const collar = mesh(new THREE.TorusGeometry(11.8, 2.6, 24, 64), black, tank, { x: 101.5, y: 2, ry: Math.PI / 2 });
  mesh(cyl(11, 9.5, 7, 48, true), black, tank, { x: 104.5, y: 2, rz: Math.PI / 2 }).material.side = THREE.DoubleSide;
  // chrome bands
  for (const x of [-62, -8, 54]) mesh(new THREE.TorusGeometry(38.4, 1.15, 16, 128), chrome, tank, { x, ry: Math.PI / 2 });
  // portholes and arm ports along the near side
  const glassMat = glass({ tint: 0xfff7e0, rim: 0.6, face: 0.1, env: 1.4 });
  const portMat = rubber(0x2a2b2d, 0.55);
  for (const [i, x] of [-48, -26, 16, 38].entries()) {
    const a = i % 2 ? 0.5 : 0.18; // angle up from horizontal
    const p = new THREE.Group();
    p.position.set(x, Math.sin(a) * 38, Math.cos(a) * 38);
    p.rotation.x = -a;
    tank.add(p);
    mesh(new THREE.TorusGeometry(7.4, 1.3, 16, 64), black, p, { z: 0.6 });
    mesh(new THREE.TorusGeometry(8.6, 0.6, 12, 64), chrome, p, { z: 0.3 });
    if (i === 1 || i === 2) mesh(new THREE.CircleGeometry(7.0, 48), portMat, p, { z: 0.9 }); // arm port
    else mesh(new THREE.CircleGeometry(7.0, 48), glassMat, p, { z: 0.6 });
  }
  // pressure gauge on top near the head
  const gauge = new THREE.Group();
  gauge.position.set(78, 40.5, 8);
  gauge.rotation.x = -0.5;
  tank.add(gauge);
  mesh(cyl(7.6, 7.6, 3, 64), chrome, gauge, { rx: Math.PI / 2 });
  const dial = printed(512, 512, (g, w) => {
    g.fillStyle = '#f4efe2';
    g.beginPath();
    g.arc(w / 2, w / 2, w / 2, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#26221b';
    g.fillStyle = '#26221b';
    g.font = '600 44px Saira, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let i = 0; i <= 20; i++) {
      const a = Math.PI * (0.75 + (i / 20) * 1.5);
      const r0 = i % 5 ? 0.4 : 0.36;
      g.lineWidth = i % 5 ? 4 : 8;
      g.beginPath();
      g.moveTo(w / 2 + Math.cos(a) * w * r0, w / 2 + Math.sin(a) * w * r0);
      g.lineTo(w / 2 + Math.cos(a) * w * 0.45, w / 2 + Math.sin(a) * w * 0.45);
      g.stroke();
      if (!(i % 5)) g.fillText(String(i - 10), w / 2 + Math.cos(a) * w * 0.27, w / 2 + Math.sin(a) * w * 0.27);
    }
    g.font = '500 30px Saira, sans-serif';
    g.fillText('cm H₂O', w / 2, w * 0.72);
  });
  mesh(new THREE.CircleGeometry(6.6, 64), new THREE.MeshBasicMaterial({ map: dial, toneMapped: false }), gauge, { z: 1.55 });
  mesh(new THREE.CircleGeometry(6.8, 64), glass({ rim: 0.4, face: 0.04 }), gauge, { z: 1.9 });
  const needle = new THREE.Group();
  needle.position.z = 1.7;
  gauge.add(needle);
  mesh(new THREE.BoxGeometry(0.35, 5.2, 0.12), new THREE.MeshBasicMaterial({ color: 0xb3261e, toneMapped: false }), needle, { y: 2.3 });

  // mirror on an arm, so the patient can see the room
  mesh(tube([v3(92, 37, -10), v3(98, 62, -10), v3(114, 70, -6), v3(124, 66, 0)], 0.9, { segs: 60, radial: 12 }), chrome, group);
  const mirror = mesh(extrude(roundedRect(26, 15, 3), 0.8, 0.4), metal(0xf4f6f8, 0.02), group, { x: 127, y: 60, z: 0 });
  mirror.rotation.set(0, Math.PI / 2, 0.75);

  // head rest tray
  mesh(new THREE.BoxGeometry(40, 2.4, 44), plastic(0xefe9da, 0.5), group, { x: 126, y: -12, z: 0 });
  mesh(cyl(1.2, 1.2, 26, 16), chrome, group, { x: 112, y: -24, z: 16 });
  mesh(cyl(1.2, 1.2, 26, 16), chrome, group, { x: 112, y: -24, z: -16 });

  // frame and casters
  for (const z of [-24, 24]) mesh(new THREE.BoxGeometry(206, 4, 4), chrome, group, { y: -40, z });
  for (const x of [-92, 92]) {
    for (const z of [-24, 24]) {
      mesh(cyl(1.6, 1.6, 34, 16), chrome, group, { x, y: -57, z });
      mesh(new THREE.TorusGeometry(5.2, 2.0, 12, 32), black, group, { x, y: -76, z });
    }
  }
  for (const x of [-60, 50]) mesh(new THREE.BoxGeometry(10, 12, 52), chrome, group, { x, y: -34 });

  // bellows unit under the foot end, joined to the tank by a hose
  mesh(new THREE.BoxGeometry(46, 26, 42), plastic(0x5f5a50, 0.5, { clearcoat: 0.4 }), group, { x: -60, y: -60, z: 0 });
  const pleats = [];
  for (let i = 0; i <= 12; i++) pleats.push([i % 2 ? 18 : 21, i * 2.6]);
  const bellows = mesh(lathe(rounded([[0.001, 0], ...pleats, [0.001, 31.2]], 0.8, 2), 64), black, group, { x: -60, y: -47, z: 0 });
  mesh(tube([v3(-38, -55, 0), v3(-22, -52, 10), v3(-10, -40, 16), v3(-6, -32, 14)], 3, { segs: 60, radial: 14 }), black, group);

  // the ward: rows of simplified tanks, drawn flat in a deeper shade of the room, fading into it
  const wardMat = new THREE.ShaderMaterial({
    // colour is given in display (sRGB) values so the far rows melt exactly into the page colour
    uniforms: { uColor: { value: new THREE.Vector3(0.5, 0.6, 0.5) }, uNear: { value: 380 }, uFar: { value: 2300 }, uOn: { value: 0 } },
    vertexShader: `varying float vD; varying float vShade;
      void main(){
        vec4 local = instanceMatrix * vec4(position, 1.0);
        vD = length(local.xz);
        vec4 w = modelMatrix * local;
        vec4 v = viewMatrix * w;
        vec3 n = normalize(mat3(modelMatrix * instanceMatrix) * normal);
        vShade = 0.88 + 0.12 * n.y;
        gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: `uniform vec3 uColor; uniform float uNear, uFar, uOn; varying float vD; varying float vShade;
      void main(){ float f = (1.0 - smoothstep(uNear, uFar, vD)) * uOn; gl_FragColor = vec4(uColor * vShade, f); }`,
    transparent: true,
    depthWrite: false,
  });
  const unit = new THREE.CylinderGeometry(38, 38, 210, 24, 1, false);
  unit.rotateZ(Math.PI / 2);
  const rows = coarse ? 6 : 9, cols = 7;
  const ward = new THREE.InstancedMesh(unit, wardMat, rows * cols);
  const m4 = new THREE.Matrix4();
  let n = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = (c - 3) * 300 + (r % 2) * 40, z = -260 - r * 210;
      m4.makeTranslation(x, 0, z);
      ward.setMatrixAt(n++, m4);
    }
  }
  ward.frustumCulled = false;
  ward.renderOrder = -1;
  ward.userData.noPreview = true;
  group.add(ward);
  // a few in the foreground row on either side of ours
  const near = new THREE.InstancedMesh(unit, wardMat, 4);
  [[-330, 60], [330, 60], [-660, 40], [660, 40]].forEach(([x, z], i) => near.setMatrixAt(i, m4.makeTranslation(x, 0, z)));
  near.frustumCulled = false;
  near.userData.noPreview = true;
  group.add(near);

  group.position.x = -10;
  const wrap = new THREE.Group();
  wrap.add(group);

  return {
    group: wrap,
    radius: 150,
    labels: [
      { text: 'Pressure gauge', obj: gauge, at: [0.22, 0.42] },
      { text: 'Bellows', obj: bellows, at: [0.22, 0.42] },
      { text: 'Rubber collar', obj: collar, at: [0.22, 0.42] },
    ],
    setWardColor(rgb) {
      wardMat.uniforms.uColor.value.set(...rgb);
    },
    breath: 0,
    update(u, t, reduced) {
      // negative pressure: the bellows open, the tank pressure drops, the chest rises
      const ph = (t % BREATH_PERIOD) / BREATH_PERIOD;
      const b = ph < 0.42 ? smooth(0, 0.42, ph) : 1 - smooth(0.42, 1, ph);
      this.breath = b;
      bellows.scale.y = 1 - b * 0.38;
      needle.rotation.z = lerp(0.2, -1.6, b); // swings toward negative
      const on = smooth(0.5, 0.66, u) * (1 - smooth(1.05, 1.2, u));
      wardMat.uniforms.uOn.value = on;
      ward.visible = near.visible = on > 0.001;
      wrap.rotation.y = reduced ? -0.35 : lerp(-0.5, -0.2, smooth(-0.1, 0.6, u)) + Math.sin(t * 0.31) * 0.015;
    },
  };
}

function roundedRect(w, h, r) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(w / 2 - r, -h / 2);
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r);
  s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r);
  s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return s;
}
