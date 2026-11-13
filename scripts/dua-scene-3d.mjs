import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Offline studio: the app receives small MP4 loops, not a live WebGL scene.
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(1280, 880);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
document.body.appendChild(renderer.domElement);
const camera = new THREE.OrthographicCamera(-4.5, 4.5, 3.094, -3.094, 0.1, 70);
camera.position.set(7, 6.2, 10);
camera.lookAt(0, 1.05, 0);
let scene, stage, motions, story;
const C = {
  green: '#428674',
  dark: '#20594b',
  mint: '#a8c6b0',
  cream: '#fff0d0',
  wood: '#bd895b',
  gold: '#edbd62',
  skin: '#e7b78b',
  ink: '#354b40',
  white: '#fffaf0',
  pink: '#d89786',
  sky: '#bdd7d0',
  blue: '#82a9b8',
};
const material = (color, options = {}) =>
  new THREE.MeshStandardMaterial({
    color,
    roughness: 0.65,
    ...options,
  });
function mesh(parent, geometry, color, x = 0, y = 0, z = 0) {
  const object = new THREE.Mesh(geometry, material(color));
  object.position.set(x, y, z);
  object.castShadow = object.receiveShadow = true;
  parent.add(object);
  return object;
}
function box(parent, w, h, d, color, x = 0, y = 0, z = 0, r = 0.07) {
  return mesh(
    parent,
    new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 3, h / 3, d / 3)),
    color,
    x,
    y,
    z,
  );
}
function ball(parent, radius, color, x = 0, y = 0, z = 0) {
  return mesh(parent, new THREE.SphereGeometry(radius, 32, 20), color, x, y, z);
}
function cylinder(parent, radius, height, color, x = 0, y = 0, z = 0, top = radius) {
  return mesh(parent, new THREE.CylinderGeometry(top, radius, height, 40), color, x, y, z);
}
function group(parent, x = 0, y = 0, z = 0) {
  const object = new THREE.Group();
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}
function line(parent, points, color, radius = 0.025) {
  return mesh(
    parent,
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))),
      32,
      radius,
      8,
      false,
    ),
    color,
  );
}
function bone(parent, a, b, color, radius = 0.085) {
  const start = new THREE.Vector3(...a),
    end = new THREE.Vector3(...b);
  const object = mesh(
    parent,
    new THREE.CapsuleGeometry(radius, start.distanceTo(end), 6, 12),
    color,
  );
  object.position.copy(start.add(end).multiplyScalar(0.5));
  object.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize(),
  );
  object.userData.length = new THREE.Vector3(...a).distanceTo(new THREE.Vector3(...b));
  return object;
}
const mix = THREE.MathUtils.lerp;
const ease = (t, a, b) => THREE.MathUtils.smoothstep(t, a, b);
const between = (a, b, t) => a.map((value, i) => mix(value, b[i], t));
function moveBone(object, a, b) {
  const start = new THREE.Vector3(...a),
    end = new THREE.Vector3(...b);
  object.position.copy(start.clone().add(end).multiplyScalar(0.5));
  object.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    end.clone().sub(start).normalize(),
  );
  object.scale.y = start.distanceTo(end) / object.userData.length;
}
function arch(parent, width, height, depth, color, x, y, z) {
  const s = new THREE.Shape(),
    r = width / 2;
  s.moveTo(-r, 0);
  s.lineTo(r, 0);
  s.lineTo(r, height - r);
  s.absarc(0, height - r, r, 0, Math.PI, false);
  s.lineTo(-r, 0);
  return mesh(
    parent,
    new THREE.ExtrudeGeometry(s, {
      depth,
      bevelEnabled: true,
      bevelSegments: 3,
      bevelSize: 0.035,
      bevelThickness: 0.035,
      steps: 1,
      curveSegments: 32,
    }),
    color,
    x,
    y,
    z,
  );
}
function cloud(x, y, z, scale = 1) {
  const g = group(stage, x, y, z);
  g.scale.setScalar(scale);
  ball(g, 0.32, C.white, -0.3, 0, 0).scale.set(1.3, 0.75, 0.7);
  ball(g, 0.38, C.white, 0, 0.13, 0).scale.z = 0.65;
  ball(g, 0.29, C.white, 0.36, 0, 0).scale.set(1.25, 0.8, 0.7);
  motions.push((t) => {
    g.position.x = x + Math.sin((t * Math.PI) / 2) * 0.14;
  });
  return g;
}
function sun(x = 2.2, y = 3.25, z = -1.2) {
  const g = group(stage, x, y, z);
  ball(g, 0.32, C.gold);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    bone(
      g,
      [Math.cos(a) * 0.44, Math.sin(a) * 0.44, 0],
      [Math.cos(a) * 0.54, Math.sin(a) * 0.54, 0],
      C.gold,
      0.035,
    );
  }
  motions.push((t) => {
    g.rotation.z = Math.sin((t * Math.PI) / 2) * 0.08;
  });
}
function crescent(x, y, z, scale = 1) {
  const s = new THREE.Shape();
  s.moveTo(0.2, 0.6);
  s.bezierCurveTo(-0.8, 0.5, -0.75, -0.65, 0.05, -0.64);
  s.bezierCurveTo(0.48, -0.62, 0.69, -0.35, 0.69, -0.15);
  s.bezierCurveTo(0.15, -0.37, -0.19, 0.14, 0.2, 0.6);
  const m = mesh(
    stage,
    new THREE.ExtrudeGeometry(s, {
      depth: 0.12,
      bevelEnabled: true,
      bevelSize: 0.06,
      bevelThickness: 0.06,
      bevelSegments: 4,
      curveSegments: 30,
    }),
    C.gold,
    x,
    y,
    z,
  );
  m.scale.setScalar(scale);
  motions.push((t) => {
    m.rotation.z = Math.sin((t * Math.PI) / 2) * 0.06;
  });
}
function windowPane(night = false) {
  arch(stage, 1.65, 2.5, 0.13, C.cream, -1.45, 0.65, -1.85);
  arch(stage, 1.34, 2.17, 0.08, night ? '#4e6876' : C.sky, -1.45, 0.82, -1.66);
  box(stage, 0.07, 1.95, 0.06, C.cream, -1.45, 1.8, -1.51);
  box(stage, 1.34, 0.07, 0.06, C.cream, -1.45, 1.76, -1.51);
}
function plant(parent, x, z, scale = 1) {
  const g = group(parent, x, 0.18, z);
  g.scale.setScalar(scale);
  cylinder(g, 0.25, 0.43, C.cream, 0, 0.215, 0, 0.32);
  cylinder(g, 0.27, 0.035, C.wood, 0, 0.43, 0);
  bone(g, [0, 0.44, 0], [0, 1.15, 0], C.dark, 0.035);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.5;
    const leaf = ball(
      g,
      0.2,
      i % 2 ? C.green : C.mint,
      Math.cos(a) * 0.18,
      0.68 + i * 0.11,
      Math.sin(a) * 0.16,
    );
    leaf.scale.set(0.65, 1.25, 0.45);
    leaf.rotation.z = Math.cos(a) * 0.6;
  }
  motions.push((t) => {
    g.rotation.z = Math.sin((t * Math.PI) / 2) * 0.025;
  });
}
function person(parent, x, z, pose = 'pray', color = C.green) {
  const g = group(parent, x, 0.16, z);
  const legs = [],
    eyes = [],
    clothing = [];
  for (const side of [-1, 1]) {
    const leg = group(g, side * 0.17, 0.57, 0);
    box(leg, 0.22, 0.42, 0.23, C.dark, 0, -0.21, 0);
    box(leg, 0.27, 0.14, 0.4, '#80664f', 0, -0.44, 0.07);
    legs.push(leg);
  }
  const torso = box(g, 0.73, 0.77, 0.43, color, 0, 0.94, 0, 0.14);
  clothing.push(torso);
  const collar = box(g, 0.55, 0.08, 0.06, C.cream, 0, 1.27, 0.22, 0.02);
  const head = group(g, 0, 1.65, 0.01);
  ball(head, 0.31, C.skin).scale.y = 1.12;
  for (const side of [-1, 1]) {
    ball(head, 0.065, C.skin, side * 0.3, 0, 0);
    const eye = ball(head, 0.026, C.ink, side * 0.115, 0.015, 0.284);
    eyes.push(eye);
    motions.push((t) => {
      eye.scale.y = Math.cos((t * Math.PI) / 2 - 1.5) > 0.99 ? 0.13 : 1;
    });
  }
  ball(head, 0.045, C.skin, 0, -0.045, 0.31);
  line(
    head,
    [
      [-0.07, -0.11, 0.286],
      [0, -0.14, 0.3],
      [0.07, -0.11, 0.286],
    ],
    '#955c46',
    0.012,
  );
  cylinder(head, 0.295, 0.16, C.cream, 0, 0.28, -0.005, 0.25);
  const arms = group(g);
  const joints = [];
  for (const side of [-1, 1]) {
    const elbow =
      pose === 'wake'
        ? [side * 0.69, 1.62, 0]
        : pose === 'wash'
          ? [side * 0.35, 0.96, 0.36]
          : [side * 0.49, 1.0, 0.14];
    const hand =
      pose === 'wake'
        ? [side * 0.8, 1.94, 0.02]
        : pose === 'wash'
          ? [side * 0.1, 1.04, 1.05]
          : pose === 'food'
            ? [side * 0.23, 1.22, 0.46]
            : [side * 0.17, 1.25, 0.42];
    const upper = bone(arms, [side * 0.35, 1.24, 0], elbow, color, 0.13);
    const lower = bone(arms, elbow, hand, color, 0.105);
    const palm = ball(arms, 0.11, C.skin, ...hand);
    clothing.push(upper, lower);
    joints.push({ side, upper, lower, palm });
  }
  function setArms(elbow, hand, shoulder = [0.35, 1.24, 0]) {
    for (const joint of joints) {
      const e = [elbow[0] * joint.side, elbow[1], elbow[2]],
        h = [hand[0] * joint.side, hand[1], hand[2]];
      moveBone(joint.upper, [joint.side * shoulder[0], shoulder[1], shoulder[2]], e);
      moveBone(joint.lower, e, h);
      joint.palm.position.set(...h);
    }
  }
  g.userData = { head, torso, collar, arms, legs, eyes, clothing, setArms, joints };
  motions.push((t) => {
    const wave = Math.sin((t * Math.PI) / 2);
    head.rotation.z = wave * 0.055;
    torso.scale.y = 1 + wave * 0.012;
    if (pose === 'pray') {
      const lift = (1 - Math.cos((t * Math.PI) / 2)) / 2;
      setArms(
        [0.47, mix(0.93, 1.08, lift), 0.12],
        [mix(0.34, 0.17, lift), mix(0.73, 1.3, lift), mix(0.15, 0.43, lift)],
      );
    } else if (pose === 'wash') {
      setArms([0.35, 0.98, 0.4], [0.11 + wave * 0.035, 1.04, 1.01 + wave * 0.065]);
      head.rotation.x = 0.12;
    } else if (pose === 'food') {
      const bite = (1 - Math.cos((t * Math.PI) / 2)) / 2;
      const joint = joints[1];
      const elbow = [0.48, mix(0.95, 1.15, bite), 0.25],
        hand = [mix(0.28, 0.08, bite), mix(0.96, 1.49, bite), mix(0.8, 0.37, bite)];
      moveBone(joint.upper, [0.35, 1.24, 0], elbow);
      moveBone(joint.lower, elbow, hand);
      joint.palm.position.set(...hand);
      head.rotation.x = 0.1 * (1 - bite);
    } else if (pose === 'read') {
      setArms([0.43, 0.99, 0.27], [0.28, 0.97, 0.74]);
      head.rotation.x = 0.18 + wave * 0.035;
    }
  });
  return g;
}
function bed(parent, x = 0, occupied = false) {
  const g = group(parent, x, 0, 0);
  for (const a of [-0.77, 0.77])
    for (const b of [-1.24, 1.24]) box(g, 0.14, 0.48, 0.14, C.wood, a, 0.38, b);
  box(g, 1.94, 0.25, 3.05, C.wood, 0, 0.59, 0);
  box(g, 1.81, 0.24, 2.93, C.cream, 0, 0.82, 0, 0.12);
  box(g, 2.02, 1.2, 0.16, C.wood, 0, 0.84, -1.5, 0.08);
  box(g, 1.75, 0.8, 0.08, C.mint, 0, 1.0, -1.39, 0.07);
  box(g, 1.08, 0.19, 0.62, C.white, 0, 1.02, -0.98, 0.09);
  const cover = group(g, 0, 1, 0.45);
  const blanket = box(cover, 1.82, occupied ? 0.24 : 0.12, 1.96, C.green, 0, 0, 0, 0.06);
  for (const z of [-0.2, 0.12, 0.44, 0.76])
    box(cover, 1.64, 0.012, 0.025, C.mint, 0, occupied ? 0.126 : 0.066, z - 0.45, 0.003);
  if (occupied) {
    const head = ball(g, 0.265, C.skin, 0, 1.22, -0.93);
    head.scale.set(1, 0.7, 1);
    box(g, 0.46, 0.12, 0.22, C.cream, 0, 1.32, -1.1, 0.04);
    for (const side of [-1, 1])
      line(
        g,
        [
          [side * 0.14, 1.395, -0.9],
          [side * 0.1, 1.41, -0.875],
          [side * 0.06, 1.402, -0.9],
        ],
        C.ink,
        0.012,
      );
    motions.push((t) => {
      blanket.scale.y = 1 + Math.sin((t * Math.PI) / 2) * 0.08;
    });
  }
  g.userData.cover = cover;
  return g;
}
function table(parent, x = 0, z = 0, w = 2.5, d = 1.4) {
  const g = group(parent, x, 0, z);
  box(g, w, 0.16, d, C.wood, 0, 1.03, 0, 0.06);
  for (const a of [-w / 2 + 0.18, w / 2 - 0.18])
    for (const b of [-d / 2 + 0.15, d / 2 - 0.15]) box(g, 0.14, 0.82, 0.14, C.wood, a, 0.57, b);
  return g;
}
function book(parent, x, y, z, scale = 1) {
  const g = group(parent, x, y, z);
  g.scale.setScalar(scale);
  for (const side of [-1, 1]) {
    const page = group(g, 0, 0, 0);
    page.rotation.z = -side * 0.12;
    box(page, 0.65, 0.07, 0.86, C.dark, side * 0.32, 0, 0, 0.025);
    box(page, 0.6, 0.09, 0.78, C.cream, side * 0.32, 0.07, 0, 0.025);
    for (let i = 0; i < 5; i++)
      box(page, 0.4, 0.007, 0.015, '#a69979', side * 0.32, 0.119, -0.22 + i * 0.1, 0.002);
  }
  const turning = group(g, 0, 0.17, 0);
  box(turning, 0.6, 0.012, 0.77, C.cream, 0.3, 0, 0, 0.004);
  motions.push((t) => {
    turning.rotation.z = (Math.PI * (1 - Math.cos((t * Math.PI) / 4))) / 2;
  });
  return g;
}
function cup(parent, x, y, z, milk = false) {
  const mug = group(parent, x, y, z);
  cylinder(mug, 0.2, 0.37, C.white, 0, 0.185, 0, 0.24);
  cylinder(mug, 0.205, 0.012, milk ? C.cream : '#78523b', 0, 0.375, 0);
  const handle = mesh(mug, new THREE.TorusGeometry(0.14, 0.045, 12, 24), C.white, 0.24, 0.2, 0);
  handle.rotation.y = Math.PI / 2;
  return mug;
}
function plate(parent, x, y, z) {
  cylinder(parent, 0.5, 0.07, C.cream, x, y, z);
  cylinder(parent, 0.37, 0.015, C.mint, x, y + 0.04, z);
  for (let i = 0; i < 3; i++)
    ball(parent, 0.115, i === 0 ? '#d59b58' : '#bd7954', x - 0.18 + i * 0.18, y + 0.13, z);
  for (let i = 0; i < 3; i++)
    ball(parent, 0.085, C.green, x - 0.15 + i * 0.15, y + 0.1, z + 0.19).scale.y = 0.5;
}
function house(parent, x = 0, z = 0, scale = 1) {
  const g = group(parent, x, 0.16, z);
  g.scale.setScalar(scale);
  box(g, 2.15, 1.6, 1.7, C.cream, 0, 0.8, 0);
  const roof = mesh(g, new THREE.CylinderGeometry(0, 1.8, 0.8, 4), C.green, 0, 2, 0);
  roof.rotation.y = Math.PI / 4;
  roof.scale.z = 0.9;
  arch(g, 0.62, 1.23, 0.08, C.wood, 0.38, 0, 0.85);
  ball(g, 0.045, C.gold, 0.53, 0.57, 0.96);
  box(g, 0.65, 0.67, 0.08, C.white, -0.57, 0.98, 0.88);
  box(g, 0.49, 0.51, 0.05, C.sky, -0.57, 0.98, 0.95);
  box(g, 0.035, 0.53, 0.04, C.white, -0.57, 0.98, 0.99);
  return g;
}
function mosque() {
  box(stage, 2.8, 1.4, 1.9, C.cream, -0.25, 0.88, -0.25);
  const dome = mesh(
    stage,
    new THREE.SphereGeometry(0.94, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2),
    C.green,
    -0.25,
    1.58,
    -0.25,
  );
  dome.scale.y = 0.95;
  ball(stage, 0.08, C.gold, -0.25, 2.55, -0.25);
  arch(stage, 0.72, 1.15, 0.08, C.dark, -0.25, 0.18, 0.72);
  for (const x of [-1.15, 0.65]) arch(stage, 0.36, 0.66, 0.07, C.sky, x, 0.64, 0.72);
  cylinder(stage, 0.23, 2.9, C.cream, 1.67, 1.63, -0.7);
  cylinder(stage, 0.33, 0.12, C.gold, 1.67, 2.55, -0.7);
  mesh(stage, new THREE.ConeGeometry(0.29, 0.48, 36), C.green, 1.67, 3.29, -0.7);
  plant(stage, -2.2, 0.1, 0.75);
}
function heart(parent, x, y, z, size = 1) {
  const s = new THREE.Shape();
  s.moveTo(0, -0.55);
  s.bezierCurveTo(-1.1, 0.15, -0.5, 0.93, 0, 0.48);
  s.bezierCurveTo(0.5, 0.93, 1.1, 0.15, 0, -0.55);
  const m = mesh(
    parent,
    new THREE.ExtrudeGeometry(s, {
      depth: 0.15,
      bevelEnabled: true,
      bevelSize: 0.08,
      bevelThickness: 0.08,
      bevelSegments: 4,
      curveSegments: 30,
    }),
    C.pink,
    x,
    y,
    z,
  );
  m.scale.setScalar(size);
  motions.push((t) => {
    m.scale.setScalar(size * (1 + 0.04 * Math.sin(t * Math.PI)));
  });
}
function beads(parent, x, y, z, scale = 1) {
  const g = group(parent, x, y, z);
  g.scale.setScalar(scale);
  g.rotation.x = -0.45;
  for (let i = 0; i < 26; i++) {
    const a = (i * Math.PI * 2) / 26;
    ball(g, 0.09, i % 5 === 0 ? C.gold : C.green, Math.cos(a) * 0.9, Math.sin(a) * 0.95, 0);
  }
  bone(g, [0, -0.96, 0], [0, -1.3, 0], C.gold, 0.04);
  for (let i = 0; i < 5; i++)
    bone(g, [(i - 2) * 0.035, -1.3, 0], [(i - 2) * 0.055, -1.65, 0], C.green, 0.025);
  motions.push((t) => {
    g.rotation.z = Math.sin((t * Math.PI) / 2) * 0.2;
  });
}
function lantern(parent, x, y, z) {
  const g = group(parent, x, y, z);
  cylinder(g, 0.26, 0.08, C.gold, 0, 0, 0);
  box(g, 0.38, 0.5, 0.38, '#f3d79b', 0, 0.3, 0);
  for (const a of [-0.23, 0.23])
    for (const b of [-0.23, 0.23]) bone(g, [a, 0.03, b], [a, 0.6, b], C.gold, 0.025);
  mesh(g, new THREE.ConeGeometry(0.35, 0.22, 4), C.gold, 0, 0.7, 0).rotation.y = Math.PI / 4;
  const hoop = mesh(g, new THREE.TorusGeometry(0.1, 0.025, 10, 24), C.gold, 0, 0.9, 0);
  hoop.rotation.y = 0.3;
  motions.push((t) => {
    g.rotation.z = Math.sin((t * Math.PI) / 2) * 0.025;
  });
}
function walking(actor, time, amount) {
  actor.userData.legs.forEach((leg, i) => {
    leg.rotation.x = Math.sin(time * Math.PI * 3 + i * Math.PI) * 0.48 * amount;
  });
  actor.position.y += Math.abs(Math.sin(time * Math.PI * 3)) * 0.035 * amount;
}
function bedtime(theme) {
  const furniture = bed(stage, -0.55),
    cover = furniture.userData.cover;
  const drapes = group(cover);
  for (const x of [-0.87, 0.87]) box(drapes, 0.09, 0.48, 1.96, C.green, x, -0.23, 0, 0.03);
  box(drapes, 1.82, 0.48, 0.09, C.green, 0, -0.23, 0.94, 0.03);
  const actor = person(stage, 1.8, 0.9, 'story');
  const rig = actor.userData;
  motions.push((t) => {
    rig.head.rotation.set(0, 0, 0);
    let elbow = [0.44, 0.98, 0.04],
      hand = [0.4, 0.73, 0.1];
    if (theme === 'sleep') {
      const walk = ease(t, 0.35, 2.2),
        sit = ease(t, 2.25, 3.2),
        lie = ease(t, 3.35, 4.85),
        tuck = ease(t, 4.8, 5.8);
      actor.position.set(
        mix(mix(1.9, 0.85, walk), mix(0.25, -0.55, lie), sit),
        mix(mix(0.16, 0.61, sit), 1.15, lie),
        mix(mix(1.3, 0.4, walk), 0.7, lie),
      );
      actor.rotation.set((-Math.PI / 2) * lie, mix(-Math.PI / 2, Math.PI / 2, sit) * (1 - lie), 0);
      walking(actor, t, walk > 0 && walk < 1 ? Math.sin(walk * Math.PI) : 0);
      for (const leg of rig.legs)
        leg.rotation.x = mix(leg.rotation.x, (-Math.PI / 2) * sit, sit) * (1 - lie);
      elbow = between(elbow, [0.42, 0.92, 0.05], lie);
      hand = between(hand, [0.25, 0.72, 0.22], lie);
      cover.position.set(0, mix(1.04, 1.46, tuck), mix(1.24, 0.45, tuck));
      cover.scale.z = mix(0.22, 1, tuck);
      cover.scale.y = 1 + Math.sin(t * Math.PI) * 0.08 * tuck;
      for (const eye of rig.eyes) eye.scale.y = mix(1, 0.1, ease(t, 4.6, 5.4));
    } else {
      const uncover = ease(t, 0.8, 1.85),
        sit = ease(t, 1.8, 3.35),
        stand = ease(t, 3.6, 4.8),
        walk = ease(t, 4.9, 5.8);
      actor.position.set(
        mix(mix(-0.55, 0.25, sit), mix(0.95, 1.65, walk), stand),
        mix(mix(1.15, 0.61, sit), 0.16, stand),
        mix(mix(0.7, 0.4, sit), 0.95, walk),
      );
      actor.rotation.set((-Math.PI / 2) * (1 - sit), (Math.PI / 2) * sit * (1 - walk), 0);
      walking(actor, t, walk > 0 && walk < 1 ? Math.sin(walk * Math.PI) : 0);
      for (const leg of rig.legs) leg.rotation.x += (-Math.PI / 2) * sit * (1 - stand);
      const stretch = ease(t, 5.85, 6.65) * (1 - ease(t, 7.05, 7.6));
      elbow = between(elbow, [0.69, 1.64, 0], stretch);
      hand = between(hand, [0.83, 1.99, 0.02], stretch);
      cover.position.set(0, mix(1.46, 1.04, uncover), mix(0.45, 1.24, uncover));
      cover.scale.z = mix(1, 0.22, uncover);
      for (const eye of rig.eyes) eye.scale.y = mix(0.1, 1, ease(t, 0.55, 1.4));
    }
    drapes.visible = cover.scale.z > 0.7;
    rig.setArms(elbow, hand);
  });
}
function dressing(reverse = false) {
  for (const x of [-1.6, 0.4]) bone(stage, [x, 0.2, -0.7], [x, 2.7, -0.7], C.wood, 0.07);
  bone(stage, [-1.6, 2.7, -0.7], [0.4, 2.7, -0.7], C.wood, 0.07);
  line(
    stage,
    [
      [-0.95, 2.36, -0.7],
      [-0.6, 2.57, -0.7],
      [-0.25, 2.36, -0.7],
      [-0.95, 2.36, -0.7],
    ],
    C.gold,
    0.025,
  );
  const actor = person(stage, 1.25, 0.65, 'story', C.cream),
    rig = actor.userData;
  const robe = group(stage, -0.6, 1.52, -0.7);
  box(robe, 0.76, 0.8, 0.46, C.green, 0, 0, 0, 0.13);
  for (const side of [-1, 1])
    bone(robe, [side * 0.35, 0.3, 0], [side * 0.7, 0.18, 0], C.green, 0.15);
  const collar = mesh(robe, new THREE.TorusGeometry(0.13, 0.035, 12, 32), C.cream, 0, 0.42, 0);
  collar.rotation.x = Math.PI / 2;
  motions.push((time) => {
    const t = reverse ? 8 - time : time;
    const reach = ease(t, 0.45, 1.45),
      take = ease(t, 1.4, 2.25),
      lift = ease(t, 2.25, 3.25),
      pull = ease(t, 3.3, 4.75),
      settle = ease(t, 4.85, 5.75);
    actor.rotation.y = mix(-0.65, 0, ease(t, 1.4, 2.4));
    const extended = [0.65, 1.27, 0.22],
      raised = [0.52, 1.82, 0.05];
    let elbow = between([0.43, 0.95, 0.05], extended, reach),
      hand = between([0.39, 0.72, 0.1], [0.6, 1.7, 0.5], reach);
    elbow = between(elbow, raised, lift);
    hand = between(hand, [0.4, 2.28, 0.08], lift);
    elbow = between(elbow, [0.7, 1.28, 0], pull);
    hand = between(hand, [1.02, 1.26, 0.03], pull);
    elbow = between(elbow, [0.44, 0.98, 0.06], settle);
    hand = between(hand, [0.4, 0.73, 0.1], settle);
    rig.setArms(elbow, hand);
    robe.position.set(
      mix(-0.6, 1.25, take),
      mix(mix(1.52, 2.57, lift), 0.94, pull),
      mix(mix(-0.7, 1.13, take), 0.65, lift),
    );
    robe.rotation.z = Math.sin(t * Math.PI) * 0.03 * (1 - pull);
    robe.visible = t < 4.85;
    for (const garment of rig.clothing) garment.material.color.set(t >= 4.85 ? C.green : C.cream);
    rig.head.rotation.x = 0.14 * pull * (1 - settle);
  });
}
function build(theme) {
  if (theme === 'bathroom') {
    arch(stage, 1.8, 2.85, 0.16, C.cream, -0.7, 0.18, -0.9);
    const door = group(stage, -1.4, 0.18, -0.68);
    arch(door, 1.35, 2.58, 0.08, C.green, 0.675, 0, 0);
    ball(door, 0.055, C.gold, 1.18, 1.15, 0.13);
    const actor = person(stage, 1.5, 1, 'story');
    plant(stage, 1.9, -0.5, 0.75);
    motions.push((t) => {
      const walk = ease(t, 0.7, 3.5),
        open = ease(t, 0.4, 1.6) * (1 - ease(t, 3.5, 4.7));
      actor.position.set(mix(1.5, -0.65, walk), 0.16, mix(1, -1.1, walk));
      actor.rotation.y = -2.4;
      actor.visible = t < 3.45;
      walking(actor, t, Math.sin(walk * Math.PI));
      actor.userData.setArms([0.44, 0.96, 0.05], [0.39, 0.73, 0.08]);
      door.rotation.y = -1.35 * open;
    });
  } else if (theme === 'undress') {
    dressing(true);
  } else if (theme === 'farewell') {
    bed(stage, -0.85, true);
    const helper = person(stage, 1.25, 0.3, 'read', C.blue);
    helper.rotation.y = -0.6;
    const text = book(helper, 0, 1.02, 0.7, 0.6);
    text.rotation.x = 0.15;
    plant(stage, 1.9, -1.2, 0.8);
    motions.push((t) => {
      helper.userData.head.rotation.x = 0.18 + Math.sin((t * Math.PI) / 2) * 0.06;
    });
  } else if (theme === 'condolence') {
    house(stage, -1.2, -0.9, 0.72);
    const sad = person(stage, 0.15, 0.7, 'story', C.blue),
      friend = person(stage, 1.3, 0.65, 'story');
    friend.rotation.y = -Math.PI / 2;
    motions.push((t) => {
      const comfort = ease(t, 0.6, 2) * (1 - ease(t, 5.5, 7));
      sad.userData.head.rotation.x = 0.22 - 0.08 * comfort;
      sad.userData.setArms([0.43, 0.96, 0.06], [0.38, 0.75, 0.12]);
      friend.userData.setArms(
        [0.38, 1.06, 0.23],
        [0.2, mix(0.8, 1.35, comfort), mix(0.2, 0.73, comfort)],
      );
    });
  } else if (theme === 'burial') {
    box(stage, 1.6, 0.045, 2.2, '#896a4f', -0.65, 0.19, 0.15, 0.04);
    box(stage, 1.12, 0.035, 1.82, '#4a493b', -0.65, 0.22, 0.15, 0.04);
    const shroud = group(stage, -0.65, 1.05, 0.15);
    box(shroud, 0.87, 0.22, 1.55, C.cream, 0, 0, 0, 0.1);
    for (const z of [-0.48, 0.48]) box(shroud, 0.9, 0.025, 0.045, C.mint, 0, 0.12, z, 0.01);
    const ropes = [];
    for (const x of [-1.3, 0])
      for (const z of [-0.43, 0.73])
        ropes.push({ x, z, mesh: bone(stage, [x, 1.35, z], [x, 1.05, z], C.wood, 0.015) });
    const p = person(stage, 1.4, 0.5, 'pray');
    p.rotation.y = -0.4;
    motions.push((t) => {
      const lower = ease(t, 1.2, 5.2);
      shroud.position.y = mix(1.05, 0.23, lower);
      for (const rope of ropes)
        moveBone(rope.mesh, [rope.x, 1.35, rope.z], [rope.x, shroud.position.y, rope.z]);
    });
  } else if (theme === 'sneeze') {
    windowPane();
    plant(stage, 1.8, -0.45, 0.9);
    const actor = person(stage, 0.2, 0.7, 'story'),
      rig = actor.userData;
    const tissue = box(actor, 0.25, 0.045, 0.2, C.white, 0.2, 0.8, 0.3, 0.02);
    motions.push((t) => {
      const cover = ease(t, 0.7, 1.8) * (1 - ease(t, 4, 5.2)),
        sneeze = Math.sin(ease(t, 2, 3.3) * Math.PI);
      rig.setArms(
        [0.44, mix(0.94, 1.15, cover), 0.2],
        [mix(0.38, 0.08, cover), mix(0.75, 1.5, cover), mix(0.2, 0.39, cover)],
      );
      tissue.position.copy(rig.joints[1].palm.position);
      tissue.position.z += 0.04;
      rig.head.rotation.x = sneeze * 0.22;
      actor.rotation.x = sneeze * 0.06;
      for (const eye of rig.eyes) eye.scale.y = 1 - sneeze * 0.9;
    });
  } else if (theme === 'prayer' || theme === 'prostration') {
    const mat = box(stage, 1.8, 0.045, 3.3, C.green, 0, 0.19, 0.05, 0.05);
    box(stage, 1.56, 0.012, 3.04, C.mint, 0, 0.22, 0.05, 0.04);
    for (const z of [-1.4, 1.5])
      for (let i = 0; i < 11; i++)
        bone(
          stage,
          [-0.7 + i * 0.14, 0.2, z],
          [-0.7 + i * 0.14, 0.2, z + (z < 0 ? -0.12 : 0.12)],
          C.cream,
          0.012,
        );
    const actor = person(stage, 0, -0.65, theme === 'prayer' ? 'pray' : 'story');
    for (const leg of actor.userData.legs) leg.children[1].material.color.set(C.cream);
    lantern(stage, -1.8, 0.2, -0.8);
    arch(stage, 1.3, 2.8, 0.08, C.cream, -1.5, 0.2, -1.8);
    if (theme === 'prostration') {
      const knees = group(actor);
      for (const x of [-0.17, 0.17]) {
        bone(knees, [x, 0.84, 0.13], [x, 0.17, -0.05], C.dark, 0.13);
        bone(knees, [x, 0.17, -0.05], [x, 0.14, -0.58], C.dark, 0.12);
        box(knees, 0.2, 0.12, 0.27, C.cream, x, 0.1, -0.65, 0.04);
      }
      motions.push((t) => {
        const bow = ease(t, 1, 3.4) * (1 - ease(t, 5.6, 7.3));
        const rig = actor.userData;
        actor.position.y = 0.16;
        rig.torso.position.set(0, mix(0.94, 0.76, bow), 0.46 * bow);
        rig.torso.rotation.x = 2.08 * bow;
        rig.head.position.set(0, mix(1.65, 0.44, bow), mix(0.01, 1.04, bow));
        rig.head.rotation.x = 1.3 * bow;
        rig.collar.visible = bow < 0.25;
        rig.setArms(
          [0.44, mix(0.94, 0.38, bow), mix(0.1, 0.78, bow)],
          [0.31, mix(0.75, 0.14, bow), mix(0.13, 1.05, bow)],
          [0.35, mix(1.24, 0.6, bow), 0.78 * bow],
        );
        for (const leg of actor.userData.legs) leg.visible = bow < 0.35;
        knees.visible = bow >= 0.35;
      });
    }
    mat.receiveShadow = true;
  } else if (theme === 'livestock') {
    const sheep = group(stage, -0.5, 0.2, 0.3);
    ball(sheep, 0.57, C.white, 0, 0.73, 0).scale.set(1.3, 0.9, 0.9);
    const head = group(sheep, 0.71, 1.05, 0);
    ball(head, 0.25, C.cream);
    for (const z of [-0.19, 0.19]) {
      ball(head, 0.1, C.cream, 0, 0.1, z).scale.set(1.5, 0.5, 1);
      ball(head, 0.022, C.ink, 0.2, 0.07, z * 0.65);
    }
    const legs = [];
    for (const x of [-0.38, 0.38])
      for (const z of [-0.3, 0.3]) legs.push(bone(sheep, [x, 0.55, z], [x, 0.08, z], C.wood, 0.07));
    const trough = box(stage, 1.2, 0.33, 0.65, C.wood, 1.2, 0.38, 0.3);
    box(stage, 0.95, 0.06, 0.45, C.green, 1.2, 0.57, 0.3);
    plant(stage, -2, -0.7, 1.1);
    sun(1.9, 3, -1.1);
    motions.push((t) => {
      const eat = (1 - Math.cos((t * Math.PI) / 2)) / 2;
      head.rotation.z = -eat * 0.7;
      head.position.y = 1.05 - eat * 0.14;
      legs.forEach((leg, i) => {
        leg.rotation.z = Math.sin(t * Math.PI + i) * 0.015;
      });
    });
    trough.receiveShadow = true;
  } else if (theme === 'sleep' || theme === 'wake') {
    windowPane(theme === 'sleep');
    bedtime(theme);
    const side = group(stage, -2.15, 0, -0.9);
    box(side, 0.6, 0.65, 0.6, C.wood, 0, 0.5, 0);
    box(side, 0.64, 0.08, 0.64, C.cream, 0, 0.86, 0);
    cylinder(side, 0.16, 0.06, C.gold, 0, 0.94, 0);
    bone(side, [0, 0.96, 0], [0, 1.38, 0], C.gold, 0.025);
    mesh(side, new THREE.CylinderGeometry(0.15, 0.26, 0.28, 40), C.cream, 0, 1.47, 0);
    if (theme === 'wake') {
      sun(1.8, 3.15, -1.6);
      cloud(0.2, 3.05, -1.9, 0.65);
    } else {
      crescent(1.7, 2.95, -1.1, 0.65);
      lantern(stage, 1.7, 0.21, 0.2);
    }
  } else if (theme === 'wash') {
    const basin = group(stage, -0.65, 0, -0.2);
    box(basin, 1.15, 0.9, 0.85, C.mint, 0, 0.64, 0);
    box(basin, 1.35, 0.2, 1.02, C.white, 0, 1.18, 0);
    box(basin, 0.85, 0.025, 0.64, C.sky, 0, 1.29, 0, 0.05);
    line(
      basin,
      [
        [0, 1.28, -0.36],
        [0, 1.75, -0.36],
        [0, 1.8, 0.05],
        [0, 1.59, 0.07],
      ],
      C.gold,
      0.055,
    );
    for (let i = 0; i < 5; i++) {
      const drop = ball(basin, 0.04, C.blue, 0, 1.53 - i * 0.05, 0.07);
      drop.scale.y = 1.4;
      motions.push((t) => {
        drop.position.y = 1.56 - ((t / 2 + i / 5) % 1) * 0.25;
      });
    }
    const p = person(stage, 0.35, 0.45, 'wash');
    p.rotation.y = -2.15;
    arch(stage, 1.2, 1.65, 0.08, C.cream, -1, 1.68, -1.25);
    arch(stage, 1.02, 1.43, 0.05, C.sky, -1, 1.78, -1.1);
    plant(stage, 1.95, -0.6, 0.8);
  } else if (['food', 'milk', 'fasting', 'learning', 'gathering'].includes(theme)) {
    const p = person(
      stage,
      -0.6,
      -0.4,
      theme === 'milk' ? 'drink' : ['food', 'fasting'].includes(theme) ? 'food' : 'read',
    );
    p.rotation.y = 0.15;
    const desk = table(stage, 0, 0.65, 2.9, 1.35);
    if (theme === 'learning' || theme === 'gathering') {
      book(desk, -0.3, 1.17, 0, 0.9);
      box(desk, 0.6, 0.12, 0.8, C.mint, 0.92, 1.18, 0.1);
      box(desk, 0.58, 0.08, 0.78, C.cream, 0.92, 1.28, 0.1);
    } else {
      plate(desk, -0.3, 1.17, 0.08);
      if (theme !== 'milk') cup(desk, 0.87, 1.13, -0.17);
    }
    if (theme === 'milk') {
      p.position.x = 0.4;
      const mug = cup(p, 0.47, 0.97, 0.88, true),
        rig = p.userData;
      motions.push((t) => {
        const pick = ease(t, 0.5, 1.8) * (1 - ease(t, 6, 7.4)),
          sip = ease(t, 2.1, 3.2) * (1 - ease(t, 4.4, 5.6));
        rig.setArms([0.43, 0.97, 0.15], [0.38, 0.73, 0.1]);
        const hand = between(
            between([0.39, 0.73, 0.1], [0.47, 1.12, 0.88], pick),
            [0.14, 1.5, 0.4],
            sip,
          ),
          elbow = [0.48, mix(0.95, 1.2, sip), mix(0.4, 0.3, sip)],
          joint = rig.joints[1];
        moveBone(joint.upper, [0.35, 1.24, 0], elbow);
        moveBone(joint.lower, elbow, hand);
        joint.palm.position.set(...hand);
        mug.position.set(mix(0.47, 0.17, sip), mix(0.97, 1.32, sip), mix(0.88, 0.5, sip));
        mug.rotation.x = -0.7 * sip;
        rig.head.rotation.x = -0.07 * sip;
      });
      const carton = box(desk, 0.37, 0.62, 0.36, C.sky, 0.82, 1.45, 0.37);
      box(desk, 0.26, 0.22, 0.02, C.white, 0.82, 1.47, 0.56);
      cylinder(desk, 0.055, 0.05, C.white, 0.82, 1.79, 0.37);
      carton.rotation.y = 0.1;
    }
    if (theme === 'gathering') {
      const guest = person(stage, 1.6, -0.45, 'pray', C.blue);
      guest.rotation.y = -0.35;
    }
    if (theme === 'fasting') {
      crescent(1.7, 3, -1.15, 0.55);
      lantern(stage, -2.05, 0.18, 0.25);
    } else {
      windowPane();
      plant(stage, 2.1, -0.7, 0.9);
    }
    if (theme === 'food' || theme === 'fasting') {
      const spoon = group(p);
      bone(spoon, [0, 0, 0], [0, 0, 0.24], C.gold, 0.025);
      ball(spoon, 0.07, C.gold, 0, 0, 0.26).scale.set(0.8, 0.3, 1.3);
      const bite = ball(spoon, 0.045, C.cream, 0, 0.04, 0.26);
      motions.push((t) => {
        const lift = (1 - Math.cos((t * Math.PI) / 2)) / 2;
        spoon.position.copy(p.userData.joints[1].palm.position);
        spoon.rotation.y = Math.PI * lift;
        bite.visible = lift < 0.95;
      });
    }
  } else if (['mosque', 'night', 'moon'].includes(theme)) {
    mosque();
    if (theme === 'moon' || theme === 'night') crescent(-1.7, 3.08, -0.8, 0.63);
    else sun(-1.95, 3.1, -0.8);
    if (theme === 'night') {
      lantern(stage, -1.65, 0.18, 1.1);
      lantern(stage, 1.75, 0.18, 0.95);
    }
    cloud(0.1, 3.5, -1.8, 0.65);
  } else if (theme === 'home' || theme === 'family') {
    house(stage, -0.7, -0.6, 0.94);
    plant(stage, -2.1, 0.7, 0.85);
    const p = person(stage, 1.15, 0.85, 'pray');
    p.scale.setScalar(0.85);
    if (theme === 'family') {
      const q = person(stage, 2.05, 0.5, 'pray', C.blue);
      q.scale.setScalar(0.68);
      heart(stage, 1.7, 2.55, -0.7, 0.42);
    } else sun(1.9, 3.2, -1.3);
  } else if (theme === 'travel') {
    box(stage, 5.8, 0.035, 1.55, '#9aa39a', 0, 0.2, 0.4, 0.02);
    for (let i = 0; i < 7; i++) {
      const mark = box(stage, 0.38, 0.015, 0.07, C.cream, -2.7 + i * 0.9, 0.224, 0.4);
      motions.push((t) => {
        mark.position.x = -3 + ((i * 0.9 + t * 1.5) % 6);
      });
    }
    const car = group(stage, 0, 0.2, 0.45);
    box(car, 2.35, 0.55, 1.12, C.green, 0, 0.63, 0);
    box(car, 1.3, 0.61, 1.02, C.mint, -0.15, 1.13, 0, 0.18);
    for (const x of [-0.48, 0.16]) box(car, 0.5, 0.38, 0.025, C.sky, x, 1.18, 0.52, 0.04);
    for (const x of [-0.77, 0.77])
      for (const z of [-0.56, 0.56]) {
        const wheel = cylinder(car, 0.31, 0.15, C.ink, x, 0.39, z);
        wheel.rotation.x = Math.PI / 2;
        cylinder(car, 0.16, 0.16, C.cream, x, 0.39, z).rotation.x = Math.PI / 2;
        motions.push((t) => {
          wheel.rotation.y = t * Math.PI;
        });
      }
    for (const z of [-0.36, 0.36]) ball(car, 0.11, C.cream, 1.16, 0.69, z);
    box(car, 0.78, 0.28, 0.7, C.wood, -0.16, 1.61, 0, 0.06);
    motions.push((t) => {
      car.position.y = 0.2 + Math.sin(t * Math.PI) * 0.025;
    });
    cloud(-1.5, 2.7, -1.4);
    sun(1.8, 3, -1.2);
  } else if (theme === 'rain' || theme === 'wind') {
    const p = person(stage, -0.9, 0.6, 'pray');
    p.rotation.y = 0.15;
    plant(stage, 1.9, 0.8, 1.05);
    cloud(0.1, 3, -0.65, 1.4);
    cloud(-1.7, 2.65, -1.4, 0.8);
    if (theme === 'rain') {
      const umbrella = group(stage, 0.3, 2.1, 0.5);
      const top = mesh(
        umbrella,
        new THREE.SphereGeometry(0.95, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2),
        C.green,
      );
      top.scale.y = 0.45;
      line(
        umbrella,
        [
          [0, 0, 0],
          [0, -1.6, 0],
          [0.15, -1.72, 0],
          [0.28, -1.6, 0],
        ],
        C.gold,
        0.035,
      );
      for (let i = 0; i < 14; i++) {
        const d = ball(stage, 0.028, C.blue, -2 + ((i * 0.43) % 4), 2.3, (i % 3) * 0.48 - 0.8);
        d.scale.y = 2;
        motions.push((t) => {
          d.position.y = 0.4 + ((((i * 0.13 - t) % 2) + 2) % 2);
        });
      }
    } else
      for (let i = 0; i < 4; i++) {
        const leaf = ball(stage, 0.13, C.mint, 0, 1 + i * 0.35, 0.4);
        leaf.scale.set(1.6, 0.5, 0.6);
        motions.push((t) => {
          leaf.position.x = Math.sin((t * Math.PI) / 2 + i) * 1.8;
          leaf.rotation.z = (t * Math.PI) / 2 + i;
        });
      }
  } else if (theme === 'clothes') {
    dressing();
  } else if (theme === 'baby') {
    const crib = group(stage, -0.3, 0, 0.2);
    box(crib, 2.3, 0.2, 1.25, C.wood, 0, 0.78, 0);
    box(crib, 2.1, 0.2, 1.1, C.cream, 0, 0.96, 0);
    for (const x of [-1.08, 1.08]) {
      box(crib, 0.12, 1.25, 1.3, C.wood, x, 0.81, 0);
    }
    for (const x of [-0.85, -0.5, -0.15, 0.2, 0.55, 0.9])
      box(crib, 0.055, 0.55, 0.055, C.wood, x, 1.04, 0.62, 0.02);
    box(crib, 2.2, 0.07, 0.08, C.wood, 0, 1.32, 0.62);
    const wrap = ball(crib, 0.48, C.mint, 0.15, 1.16, 0);
    wrap.scale.set(1.3, 0.52, 0.7);
    ball(crib, 0.2, C.skin, -0.5, 1.25, 0);
    motions.push((t) => {
      crib.rotation.z = Math.sin((t * Math.PI) / 2) * 0.055;
    });
    heart(stage, 0.4, 2.7, -0.7, 0.5);
    plant(stage, -2, 0.5, 0.8);
  } else if (theme === 'healing') {
    bed(stage, -0.85, true);
    const p = person(stage, 1.3, 0.4, 'pray', C.blue);
    p.rotation.y = -0.4;
    const shelf = table(stage, 1.65, -1, 0.85, 0.65);
    cup(shelf, 0, 1.13, 0, true);
    heart(stage, 1.7, 2.8, -1.2, 0.47);
  } else if (theme === 'memorial') {
    box(stage, 1.45, 0.16, 1.9, C.mint, -0.8, 0.25, 0.1, 0.1);
    arch(stage, 0.8, 1.0, 0.13, '#d8d9c7', -0.8, 0.32, -0.65);
    plant(stage, -2.05, 0.45, 0.75);
    const p = person(stage, 1.15, 0.55, 'pray');
    p.rotation.y = -0.3;
    cloud(-0.3, 2.9, -1.4);
  } else if (theme === 'market') {
    box(stage, 2.6, 1.1, 1.35, C.cream, -0.5, 0.74, 0);
    box(stage, 2.95, 0.18, 1.7, C.green, -0.5, 2.15, 0);
    for (const x of [-1.75, 0.75]) bone(stage, [x, 0.2, -0.5], [x, 2.2, -0.5], C.wood, 0.06);
    for (let i = 0; i < 7; i++)
      box(stage, 0.39, 0.11, 1.68, i % 2 ? C.cream : C.green, -1.67 + i * 0.39, 2.26, 0);
    for (let i = 0; i < 9; i++)
      ball(
        stage,
        0.13,
        i % 2 ? C.gold : C.pink,
        -1.45 + (i % 5) * 0.35,
        1.45,
        Math.floor(i / 5) * 0.35,
      );
    const p = person(stage, 1.65, 0.75, 'pray');
    p.scale.setScalar(0.9);
  } else if (theme === 'wealth') {
    const desk = table(stage, -0.3, 0.2, 2.3, 1.6);
    box(desk, 0.85, 0.8, 0.7, C.mint, -0.45, 1.51, 0);
    box(desk, 0.45, 0.045, 0.05, C.dark, -0.45, 1.93, 0);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < i + 1; j++)
        cylinder(desk, 0.2, 0.07, C.gold, 0.45 + (i % 2) * 0.2, 1.17 + j * 0.08, 0.36 - i * 0.2);
    const coin = cylinder(stage, 0.2, 0.065, C.gold, -0.75, 2.8, 0.2);
    coin.rotation.x = Math.PI / 2;
    motions.push((t) => {
      coin.position.y = 2.8 - Math.sin((t * Math.PI) / 4) ** 2 * 0.5;
      coin.rotation.z = (t * Math.PI) / 2;
    });
    plant(stage, 1.8, -0.4, 1.1);
  } else if (theme === 'dhikr') {
    beads(stage, -1.25, 1.8, 0.35, 1.0);
    const p = person(stage, 1.05, 0.5, 'pray');
    p.rotation.y = -0.15;
    box(stage, 1.2, 0.035, 1.9, C.mint, 1.05, 0.195, 0.5, 0.02);
    lantern(stage, 0.05, 0.18, -1.2);
  } else if (theme === 'justice' || theme === 'protection') {
    person(stage, -1.3, 0.6, 'pray');
    if (theme === 'justice') {
      cylinder(stage, 0.5, 0.12, C.cream, 0.9, 0.26, 0);
      bone(stage, [0.9, 0.3, 0], [0.9, 2.5, 0], C.gold, 0.07);
      bone(stage, [-0.1, 2.3, 0], [1.9, 2.3, 0], C.gold, 0.06);
      for (const x of [-0.05, 1.85]) {
        line(
          stage,
          [
            [x - 0.29, 1.2, 0],
            [x, 2.3, 0],
            [x + 0.29, 1.2, 0],
          ],
          C.gold,
          0.018,
        );
        cylinder(stage, 0.38, 0.07, C.mint, x, 1.18, 0);
      }
    } else {
      const s = new THREE.Shape();
      s.moveTo(0, 1.05);
      s.lineTo(0.8, 0.72);
      s.lineTo(0.7, -0.25);
      s.quadraticCurveTo(0.5, -0.8, 0, -1.12);
      s.quadraticCurveTo(-0.5, -0.8, -0.7, -0.25);
      s.lineTo(-0.8, 0.72);
      s.closePath();
      const shield = mesh(
        stage,
        new THREE.ExtrudeGeometry(s, {
          depth: 0.18,
          bevelEnabled: true,
          bevelSize: 0.08,
          bevelThickness: 0.08,
          bevelSegments: 4,
        }),
        C.green,
        1,
        1.65,
        0,
      );
      line(
        stage,
        [
          [0.64, 1.65, 0.34],
          [0.94, 1.35, 0.34],
          [1.44, 2, 0.34],
        ],
        C.gold,
        0.065,
      );
      motions.push((t) => {
        shield.rotation.y = Math.sin((t * Math.PI) / 2) * 0.08;
      });
    }
  } else if (['heart', 'forgiveness'].includes(theme)) {
    person(stage, -0.7, 0.45, 'pray');
    heart(stage, 1.15, 2.05, -0.25, 0.87);
    plant(stage, 1.8, 0.95, 0.7);
    if (theme === 'forgiveness') book(stage, -1.9, 0.45, 0.7, 0.65);
    cloud(-0.1, 3.2, -1.6, 0.75);
  } else {
    person(stage, -0.8, 0.65, 'pray');
    for (const [x, z, s] of [
      [1.25, -0.35, 1.5],
      [2, 0.9, 0.7],
      [-2, -0.8, 0.9],
    ])
      plant(stage, x, z, s);
    for (const x of [0.85, 1.45]) ball(stage, 0.13, C.gold, x, 1.45, -0.25);
    sun(-1.6, 3, -1.25);
    cloud(0.15, 3.15, -1.9, 0.8);
  }
}
function create(theme) {
  if (scene)
    scene.traverse((o) => {
      if (o.isMesh) {
        o.geometry.dispose();
        o.material.dispose();
      }
    });
  scene = new THREE.Scene();
  scene.background = new THREE.Color(
    ['sleep', 'night', 'moon'].includes(theme) ? '#dbe6df' : '#e8eee5',
  );
  motions = [];
  story = ['sleep', 'wake', 'clothes', 'undress', 'bathroom', 'burial'].includes(theme);
  document.body.style.background = '#f0f0eb';
  stage = group(scene);
  scene.add(new THREE.HemisphereLight('#fff9e9', '#91ac98', 2.5));
  const key = new THREE.DirectionalLight('#fff2d8', 4);
  key.position.set(-3, 7, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -5;
  key.shadow.camera.right = 5;
  key.shadow.camera.top = 5;
  key.shadow.camera.bottom = -5;
  key.shadow.normalBias = 0.035;
  key.shadow.bias = -0.00015;
  key.shadow.radius = 5;
  scene.add(key);
  const fill = new THREE.DirectionalLight('#d3eadf', 1.1);
  fill.position.set(4, 3, -4);
  scene.add(fill);
  box(stage, 6.4, 0.24, 4.55, '#d3dfcf', 0, 0.02, 0, 0.11);
  const ground = mesh(scene, new THREE.PlaneGeometry(200, 200), '#e8eee5', 0, -0.12, 0);
  ground.rotation.x = -Math.PI / 2;
  build(theme);
  renderer.render(scene, camera);
}
function frame(t) {
  for (const update of motions) update(t);
  renderer.domElement.style.opacity = story
    ? String(Math.min(ease(t, 0, 0.25), 1 - ease(t, 7.65, 8)))
    : '1';
  renderer.render(scene, camera);
}
window.duaStudio = { create, frame };
