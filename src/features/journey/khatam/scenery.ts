import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { SceneId } from './locations';

// Shared shapes, then one static mesh per material in each region, keep the detailed
// landmarks affordable. Moving animals are kept separate from the static batches.
export function createScenery() {
  const shapes = {
    box: new THREE.BoxGeometry(1, 1, 1),
    ball: new THREE.SphereGeometry(1, 18, 12),
    rock: new THREE.IcosahedronGeometry(1, 2),
    post: new THREE.CylinderGeometry(1, 1, 1, 16),
    cone: new THREE.ConeGeometry(1, 1, 16),
    ring: new THREE.TorusGeometry(1, 0.13, 8, 24),
  };
  const colors = {
    stone: '#c3ad8b',
    cream: '#eee2c6',
    red: '#95624d',
    wood: '#735037',
    plank: '#ab7b49',
    dark: '#292e2d',
    leaf: '#517657',
    grass: '#91a771',
    fruit: '#bc8746',
    water: '#70a7b0',
    cloth: '#a36850',
    gold: '#c5a45a',
    iron: '#73858a',
    elephant: '#8d9091',
    white: '#f4eedb',
  };
  const materials = Object.fromEntries(
    Object.entries(colors).map(([key, color]) => [
      key,
      new THREE.MeshStandardMaterial({ color, roughness: key === 'water' ? 0.32 : 0.88 }),
    ]),
  ) as Record<keyof typeof colors, THREE.MeshStandardMaterial>;
  type Color = keyof typeof colors;
  const motions: { root: THREE.Object3D; tick: (time: number) => void }[] = [];
  const extras: THREE.BufferGeometry[] = [];
  const solids: { x: number; z: number; rx: number; rz: number }[] = [];
  const pools: typeof solids = [],
    crossings: typeof solids = [];
  const zone = (
    list: typeof solids,
    parent: THREE.Object3D,
    x: number,
    z: number,
    rx: number,
    rz = rx,
  ) => {
    parent.updateWorldMatrix(true, false);
    const point = parent.localToWorld(new THREE.Vector3(x, 0, z));
    list.push({ x: point.x, z: point.z, rx, rz });
  };
  const mesh = (
    parent: THREE.Object3D,
    shape: keyof typeof shapes | THREE.BufferGeometry,
    color: Color,
    x: number,
    y: number,
    z: number,
    sx = 1,
    sy = 1,
    sz = 1,
  ) => {
    const object = new THREE.Mesh(
      typeof shape === 'string' ? shapes[shape] : shape,
      materials[color],
    );
    object.position.set(x, y, z);
    object.scale.set(sx, sy, sz);
    object.castShadow = object.receiveShadow = true;
    parent.add(object);
    return object;
  };
  const group = (parent: THREE.Object3D, x: number, z: number, angle = 0) => {
    const root = new THREE.Group();
    root.position.set(x, 0, z);
    root.rotation.y = angle;
    parent.add(root);
    return root;
  };
  const beam = (parent: THREE.Object3D, color: Color, a: number[], b: number[], radius = 0.07) => {
    const start = new THREE.Vector3(...a),
      end = new THREE.Vector3(...b),
      delta = end.clone().sub(start);
    const middle = start.add(end).multiplyScalar(0.5);
    const object = mesh(
      parent,
      'post',
      color,
      middle.x,
      middle.y,
      middle.z,
      radius,
      delta.length(),
      radius,
    );
    object.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
    return object;
  };
  const tube = (points: number[][], radius: number) => {
    const geometry = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))),
      18,
      radius,
      8,
      false,
    );
    extras.push(geometry);
    return geometry;
  };
  const tree = (parent: THREE.Object3D, x: number, z: number, scale = 1, fruit = false) => {
    zone(solids, parent, x, z, 0.35 * scale);
    const root = group(parent, x, z);
    root.scale.setScalar(scale);
    mesh(root, 'post', 'wood', 0, 1.6, 0, 0.22, 3.2, 0.22);
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4,
        px = Math.sin(a) * 1.05,
        pz = Math.cos(a) * 1.05;
      beam(root, 'wood', [0, 1.6, 0], [px, 3.2, pz], 0.1);
      mesh(root, 'ball', 'leaf', px, 3.5 + (i % 2) * 0.35, pz, 1.6, 1, 1.5);
      if (fruit)
        for (let j = 0; j < 3; j++)
          mesh(
            root,
            'ball',
            'fruit',
            px + Math.sin(j * 3) * 0.8,
            3 + j * 0.15,
            pz + 0.8,
            0.14,
            0.14,
            0.14,
          );
    }
    return root;
  };
  const palm = (parent: THREE.Object3D, x: number, z: number, s = 1) => {
    zone(solids, parent, x, z, 0.3 * s);
    const root = group(parent, x, z);
    root.scale.setScalar(s);
    mesh(root, 'post', 'wood', 0, 2.3, 0, 0.2, 4.6, 0.2);
    for (let i = 0; i < 7; i++) {
      const a = (i * Math.PI * 2) / 7;
      const leaf = mesh(
        root,
        'ball',
        'leaf',
        Math.sin(a) * 1.1,
        4.7,
        Math.cos(a) * 1.1,
        0.4,
        0.16,
        2,
      );
      leaf.rotation.set(0.18, a, 0);
      mesh(root, 'ball', 'fruit', Math.sin(a) * 0.3, 4.1, Math.cos(a) * 0.3, 0.16, 0.3, 0.16);
    }
  };
  const rocks = (
    parent: THREE.Object3D,
    x: number,
    z: number,
    height = 5,
    color: Color = 'stone',
  ) => {
    zone(solids, parent, x, z, 2.7);
    for (let i = 0; i < 4; i++) {
      const rock = mesh(
        parent,
        'rock',
        color,
        x + Math.sin(i * 2.5) * 1.1,
        height * (0.25 + i * 0.12),
        z + Math.cos(i * 2.5),
        2.8 - i * 0.4,
        height * 0.43,
        2.6 - i * 0.3,
      );
      rock.rotation.y = i * 0.8;
    }
  };
  const pot = (parent: THREE.Object3D, x: number, z: number, s = 1, color: Color = 'cloth') => {
    mesh(parent, 'ball', color, x, 0.65 * s, z, 0.5 * s, 0.65 * s, 0.5 * s);
    mesh(parent, 'post', color, x, 1.1 * s, z, 0.25 * s, 0.4 * s, 0.25 * s);
    mesh(parent, 'post', 'dark', x, 1.31 * s, z, 0.2 * s, 0.02, 0.2 * s);
  };
  const crate = (parent: THREE.Object3D, x: number, z: number, s = 1) => {
    mesh(parent, 'box', 'plank', x, 0.45 * s, z, s, 0.9 * s, s);
    for (let i = 0; i < 4; i++)
      mesh(parent, 'box', 'wood', x, (0.13 + i * 0.2) * s, z + 0.51 * s, 1.03 * s, 0.03, 0.035);
    for (const side of [-1, 1])
      mesh(parent, 'box', 'wood', x + side * 0.43 * s, 0.45 * s, z + 0.53 * s, 0.09, 0.9 * s, 0.06);
  };
  const tent = (parent: THREE.Object3D, x: number, z: number, angle = 0) => {
    const root = group(parent, x, z, angle);
    for (const side of [-1, 1]) {
      mesh(root, 'box', 'cloth', side * 0.9, 1.2, 0, 2.6, 0.07, 3.6).rotation.z = side * 0.72;
      beam(root, 'wood', [side * 2.2, 0.1, 1.9], [0, 2.05, 1.9]);
      beam(root, 'wood', [side * 2.2, 0.1, -1.9], [0, 2.05, -1.9]);
      beam(root, 'cream', [side * 1.8, 0.4, 1.5], [side * 3.2, 0.08, 2.5], 0.025);
    }
    mesh(root, 'box', 'wood', 0, 2.05, 0, 0.12, 0.12, 4);
    crate(root, 2.7, 0);
    pot(root, -2.5, 0.4, 0.7);
  };
  const house = (parent: THREE.Object3D, x: number, z: number, angle = 0, s = 1) => {
    zone(solids, parent, x, z, 2.6 * s);
    const root = group(parent, x, z, angle);
    root.scale.setScalar(s);
    // Walls leave an actual doorway rather than a black rectangle pasted onto a block.
    mesh(root, 'box', 'cream', -1.15, 1.6, 1.8, 1.3, 3.2, 0.35);
    mesh(root, 'box', 'cream', 1.15, 1.6, 1.8, 1.3, 3.2, 0.35);
    mesh(root, 'box', 'cream', 0, 2.85, 1.8, 1, 0.7, 0.35);
    mesh(root, 'box', 'cream', 0, 1.6, -1.8, 3.6, 3.2, 0.35);
    for (const side of [-1, 1]) {
      mesh(root, 'box', 'cream', side * 1.8, 1.6, 0, 0.35, 3.2, 3.6);
      mesh(root, 'box', 'wood', side * 1.12, 1.9, 2, 0.55, 0.75, 0.08);
      for (let i = 0; i < 3; i++)
        mesh(root, 'box', 'plank', side * 1.12 - 0.19 + i * 0.19, 1.9, 2.06, 0.07, 0.7, 0.04);
    }
    mesh(root, 'box', 'stone', 0, 3.35, 0, 4.1, 0.3, 4.1);
    mesh(root, 'box', 'wood', 0.65, 1.2, 2.1, 0.08, 2.4, 1.1).rotation.y = -0.45;
    pot(root, -2.2, 1.8, 0.8);
    return root;
  };
  const arch = (parent: THREE.Object3D, x: number, z: number, width = 5, height = 5) => {
    for (const side of [-1, 1])
      mesh(parent, 'box', 'stone', x + (side * width) / 2, height / 2, z, 0.85, height, 1);
    const shape = new THREE.Shape();
    shape.absarc(0, 0, width / 2 + 0.42, 0, Math.PI, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, width / 2 - 0.42, Math.PI, 0, true);
    shape.holes.push(hole);
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: 1,
      bevelEnabled: false,
      curveSegments: 16,
    });
    extras.push(geometry);
    mesh(parent, geometry, 'stone', x, height, z - 0.5);
  };
  const bench = (parent: THREE.Object3D, x: number, z: number, angle = 0) => {
    const root = group(parent, x, z, angle);
    mesh(root, 'box', 'plank', 0, 0.65, 0, 2.8, 0.18, 0.8);
    for (const side of [-1, 1]) mesh(root, 'box', 'stone', side * 1, 0.3, 0, 0.3, 0.6, 0.65);
  };
  const water = (parent: THREE.Object3D, x: number, z: number, width: number, depth: number) => {
    zone(pools, parent, x, z, width, depth);
    return mesh(parent, 'ball', 'water', x, 0.13, z, width, 0.12, depth);
  };
  const table = (parent: THREE.Object3D, x: number, z: number, long = 4) => {
    mesh(parent, 'box', 'plank', x, 1.15, z, 2, 0.18, long);
    for (const a of [-0.75, 0.75])
      for (const b of [-1, 1])
        mesh(parent, 'post', 'wood', x + a, 0.6, z + b * (long / 2 - 0.4), 0.1, 1.1, 0.1);
    for (let i = 0; i < 3; i++) {
      mesh(parent, 'post', 'white', x, 1.27, z - long / 3 + (i * long) / 3, 0.55, 0.045, 0.55);
      for (let j = 0; j < 4; j++)
        mesh(
          parent,
          'ball',
          i % 2 ? 'fruit' : 'cream',
          x + Math.sin(j * 2.4) * 0.25,
          1.4,
          z - long / 3 + (i * long) / 3 + Math.cos(j * 2.4) * 0.25,
          0.18,
          0.11,
          0.18,
        );
    }
  };
  const scales = (parent: THREE.Object3D, x: number, z: number) => {
    mesh(parent, 'box', 'wood', x, 0.25, z, 1.7, 0.4, 1);
    mesh(parent, 'post', 'gold', x, 1.7, z, 0.11, 3, 0.11);
    mesh(parent, 'box', 'gold', x, 3.1, z, 3.2, 0.1, 0.12);
    for (const side of [-1, 1]) {
      for (const offset of [-0.4, 0.4])
        beam(
          parent,
          'gold',
          [x + side * 1.35, 3.05, z],
          [x + side * 1.35 + offset, 2.05, z],
          0.025,
        );
      mesh(parent, 'post', 'gold', x + side * 1.35, 2, z, 0.6, 0.07, 0.6);
    }
  };
  const dock = (parent: THREE.Object3D, x: number, z: number) => {
    zone(crossings, parent, x, z + 2.3, 1.3, 4);
    for (let i = 0; i < 12; i++)
      mesh(parent, 'box', 'plank', x, 0.5, z + i * 0.42, 2.6, 0.13, 0.39);
    for (const side of [-1, 1])
      for (const d of [0, 4.6])
        mesh(parent, 'post', 'wood', x + side * 1.2, 0.7, z + d, 0.12, 1.4, 0.12);
  };
  const ship = (parent: THREE.Object3D, x: number, z: number, ark = false, angle = 0) => {
    zone(solids, parent, x, z, 2.1, 5.8);
    const root = group(parent, x, z, angle);
    const positions: number[] = [],
      indices: number[] = [];
    const segments = 24;
    for (let i = 0; i <= segments; i++) {
      const t = i / segments,
        w = 0.12 + Math.sin(t * Math.PI) ** 0.6 * 2;
      for (const [px, py] of [
        [-0.4, 0.3],
        [-1, 1.15],
        [-1, 2],
        [1, 2],
        [1, 1.15],
        [0.4, 0.3],
      ])
        positions.push(px * w, py + Math.abs(t - 0.5) ** 3 * 3, (t - 0.5) * 12);
      if (i < segments)
        for (let side = 0; side < 6; side++) {
          const a = i * 6 + side,
            b = i * 6 + ((side + 1) % 6);
          indices.push(a, a + 6, b, b, a + 6, b + 6);
        }
    }
    const hull = new THREE.BufferGeometry();
    hull.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    hull.setIndex(indices);
    hull.computeVertexNormals();
    hull.setAttribute(
      'uv',
      new THREE.Float32BufferAttribute(new Float32Array((positions.length / 3) * 2), 2),
    );
    extras.push(hull);
    mesh(root, hull, 'wood', 0, 0.05, 0);
    for (let i = 0; i < 21; i++) {
      const t = (i + 1) / 22,
        z = (t - 0.5) * 12,
        width = (0.12 + Math.sin(t * Math.PI) ** 0.6 * 2) * 1.95;
      mesh(root, 'box', 'plank', 0, 2.08, z, width, 0.12, 0.5);
      for (const side of [-1, 1]) {
        const edge = (side * width) / 2;
        mesh(root, 'post', 'plank', edge, 2.6, z, 0.05, 1, 0.05);
        if (i < 20)
          beam(
            root,
            'plank',
            [edge, 3.05, z],
            [
              side * ((0.12 + Math.sin((t + 1 / 22) * Math.PI) ** 0.6 * 2) * 0.975),
              3.05,
              z + 12 / 22,
            ],
            0.055,
          );
      }
    }
    if (ark) {
      mesh(root, 'box', 'plank', 0, 3.05, -0.6, 2.7, 1.8, 5.4);
      for (let j = 0; j < 6; j++)
        for (const side of [-1, 1]) {
          mesh(root, 'box', 'dark', side * 1.36, 3.25, -2.7 + j * 0.85, 0.03, 0.55, 0.5);
          mesh(root, 'box', 'wood', side * 1.39, 3.25, -2.7 + j * 0.85, 0.04, 0.6, 0.08);
        }
      for (const side of [-1, 1])
        mesh(root, 'box', 'wood', side * 0.76, 4.3, -0.6, 1.8, 0.16, 6).rotation.z = side * 0.27;
      mesh(root, 'box', 'dark', 0, 2.9, 2.13, 1.05, 1.4, 0.04);
      for (let i = 0; i < 8; i++)
        mesh(root, 'box', 'plank', 0, 1.8 - i * 0.21, 3.2 + i * 0.3, 1.5, 0.18, 0.4);
    } else {
      mesh(root, 'post', 'wood', 0, 4.4, 0, 0.12, 5, 0.12);
      mesh(root, 'box', 'cream', 0, 5, 0.1, 3.5, 3.1, 0.05);
      beam(root, 'wood', [-2, 6.6, 0], [2, 6.6, 0]);
      for (const side of [-1, 1])
        beam(root, 'cream', [0, 6.9, 0], [side * 1.8, 2.2, side * 3], 0.025);
      crate(root, 0.5, -3.8, 0.8);
    }
    return root;
  };
  const cave = (parent: THREE.Object3D, large = false) => {
    const width = large ? 4.3 : 3;
    for (const side of [-1, 1]) zone(solids, parent, side * (width + 1), -8, 2.1, 5);
    zone(solids, parent, 0, -13, width, 0.5);
    for (const side of [-1, 1])
      for (let i = 0; i < 4; i++) {
        mesh(
          parent,
          'rock',
          'stone',
          side * (width + i * 0.6),
          1.5 + i * 0.55,
          -7 - i,
          2.2,
          3 + i * 0.3,
          4.2,
        );
      }
    mesh(parent, 'rock', 'stone', 0, large ? 6 : 4.7, -8, width + 2, 1.8, 5);
    mesh(parent, 'rock', 'dark', 0, 2.7, -12.2, width, 2.8, 0.4);
    mesh(parent, 'box', 'stone', 0, 0.15, -8, width * 2, 0.3, 8);
    for (let i = 0; i < 8; i++)
      mesh(parent, 'rock', 'cream', Math.sin(i * 2.3) * 2, 0.15, -2 - i, 0.6, 0.18, 0.4);
    pot(parent, width - 1, -6, 0.65);
  };
  const elephant = (parent: THREE.Object3D, x: number, z: number, scale = 1) => {
    const root = group(parent, x, z, -0.2);
    root.scale.setScalar(scale);
    mesh(root, 'ball', 'elephant', 0, 2.3, 0, 1.45, 1.35, 2.05);
    for (const side of [-1, 1])
      for (const d of [-1.05, 1.05]) {
        mesh(root, 'post', 'elephant', side * 0.9, 0.9, d, 0.4, 1.8, 0.43);
        for (let j = 0; j < 3; j++)
          mesh(
            root,
            'ball',
            'cream',
            side * 0.9 - 0.18 + j * 0.18,
            0.14,
            d + 0.38,
            0.08,
            0.12,
            0.06,
          );
      }
    mesh(root, 'ball', 'elephant', 0, 2.6, 1.9, 1.1, 1.05, 1);
    for (const side of [-1, 1]) {
      mesh(root, 'ball', 'elephant', side * 1.15, 2.6, 1.55, 0.3, 1.05, 0.85).rotation.z =
        side * -0.2;
      mesh(root, 'ball', 'dark', side * 0.65, 2.9, 2.6, 0.075, 0.07, 0.065);
      mesh(
        root,
        tube(
          [
            [side * 0.6, 2.2, 2.6],
            [side * 0.8, 1.85, 3.1],
            [side * 0.8, 2, 3.5],
          ],
          0.075,
        ),
        'cream',
        0,
        0,
        0,
      );
    }
    mesh(
      root,
      tube(
        [
          [0, 2.6, 2.65],
          [0, 1.8, 2.95],
          [0.1, 0.8, 3.25],
          [0.4, 0.7, 3.75],
        ],
        0.25,
      ),
      'elephant',
      0,
      0,
      0,
    );
    mesh(root, 'box', 'cloth', 0, 3.48, -0.3, 2.25, 0.12, 2.1);
    beam(root, 'elephant', [0, 2.5, -1.8], [0.3, 1.1, -2.35], 0.06);
    return root;
  };
  const bird = (parent: THREE.Object3D, x: number, y: number, z: number, seed: number) => {
    const root = group(parent, x, z);
    root.position.y = y;
    mesh(root, 'ball', 'dark', 0, 0, 0, 0.17, 0.18, 0.42);
    mesh(root, 'ball', 'dark', 0, 0.12, 0.4, 0.15, 0.15, 0.16);
    mesh(root, 'cone', 'gold', 0, 0.1, 0.61, 0.07, 0.2, 0.07).rotation.x = Math.PI / 2;
    const wings = [-1, 1].map((side) => {
      const wing = group(root, 0, 0);
      mesh(wing, 'ball', 'dark', side * 0.5, 0.04, -0.08, 0.65, 0.06, 0.26).rotation.y =
        side * 0.25;
      for (let i = 0; i < 3; i++)
        mesh(
          wing,
          'ball',
          'dark',
          side * (0.62 + i * 0.13),
          0.02,
          -0.28 - i * 0.04,
          0.26,
          0.04,
          0.07,
        ).rotation.y = side * 0.45;
      batch(wing);
      wing.userData.moving = true;
      return wing;
    });
    mesh(root, 'cone', 'dark', 0, -0.03, -0.55, 0.17, 0.4, 0.06).rotation.x = -Math.PI / 2;
    mesh(root, 'ball', 'stone', 0, -0.21, 0.2, 0.06, 0.06, 0.06);
    root.userData.moving = true;
    batch(root);
    motions.push({
      root,
      tick: (time) => {
        root.position.y = y + Math.sin(time * 1.8 + seed) * 0.2;
        root.position.x = x + Math.sin(time * 0.35 + seed) * 0.5;
        wings.forEach(
          (wing, i) => (wing.rotation.z = Math.sin(time * 7 + seed) * 0.45 * (i ? 1 : -1)),
        );
      },
    });
  };
  const batch = (root: THREE.Group) => {
    root.updateMatrixWorld(true);
    const inverse = root.matrixWorld.clone().invert(),
      buckets = new Map<THREE.Material, THREE.BufferGeometry[]>(),
      remove: THREE.Mesh[] = [];
    root.traverse((item) => {
      if (!(item instanceof THREE.Mesh)) return;
      let ancestor: THREE.Object3D | null = item;
      while (ancestor && ancestor !== root) {
        if (ancestor.userData.moving) return;
        ancestor = ancestor.parent;
      }
      const geometry = (
        item.geometry.index ? item.geometry.toNonIndexed() : item.geometry.clone()
      ).applyMatrix4(inverse.clone().multiply(item.matrixWorld));
      const material = item.material as THREE.Material;
      buckets.set(material, [...(buckets.get(material) ?? []), geometry]);
      remove.push(item);
    });
    remove.forEach((item) => item.removeFromParent());
    for (const [material, parts] of buckets) {
      const geometry = mergeGeometries(parts);
      parts.forEach((part) => part.dispose());
      if (!geometry) throw new Error('Geometri ilustrasi tidak dapat digabungkan.');
      const object = new THREE.Mesh(geometry, material);
      object.castShadow = object.receiveShadow = true;
      root.add(object);
    }
  };
  const kaaba = (parent: THREE.Group, x = 0, z = 0) => {
    const root = group(parent, x, z);
    root.name = 'kaaba-building';
    zone(solids, root, 0, 0, 4.4);
    mesh(root, 'box', 'cream', 0, 0.2, 0, 10, 0.4, 10);
    mesh(root, 'box', 'dark', 0, 3.6, 0, 7, 6.8, 7);
    for (const side of [-1, 1]) {
      mesh(root, 'box', 'gold', side * 3.51, 5.4, 0, 0.035, 0.4, 7);
      mesh(root, 'box', 'gold', 0, 5.4, side * 3.51, 7, 0.4, 0.035);
      for (let i = 0; i < 9; i++) {
        mesh(root, 'box', 'gold', -3 + i * 0.75, 4.9, side * 3.53, 0.1, 0.18, 0.025);
        mesh(root, 'box', 'gold', side * 3.53, 4.9, -3 + i * 0.75, 0.025, 0.18, 0.1);
      }
    }
    mesh(root, 'box', 'gold', 1.5, 2.5, 3.53, 1.35, 2.3, 0.12);
    for (let i = 0; i < 4; i++)
      mesh(root, 'box', 'plank', 1.5, 1.8 + i * 0.45, 3.61, 1.1, 0.3, 0.03);
    return root;
  };
  const build = (id: SceneId, parent: THREE.Group) => {
    // The main landmark stays ahead of the arrival point; the center route remains open.
    const root = group(parent, 0, -4);
    root.name = `scene-${id}`;
    const green = ['adam', 'table', 'bees', 'ants', 'advice', 'saba', 'rain', 'pledge'].includes(
      id,
    );
    const outline = new THREE.Shape(
      Array.from({ length: 48 }, (_, i) => {
        const a = (i * Math.PI) / 24,
          r = 1 + Math.sin(a * 5) * 0.05;
        return new THREE.Vector2(Math.cos(a) * 19 * r, Math.sin(a) * 22 * r);
      }),
    );
    const ground = new THREE.ShapeGeometry(outline).rotateX(-Math.PI / 2);
    extras.push(ground);
    mesh(root, ground, green ? 'grass' : 'stone', 0, 0.09, -2);
    switch (id) {
      case 'adam':
        for (const side of [-1, 1])
          for (let i = 0; i < 3; i++) tree(root, side * (5 + i * 2.5), -3 - i * 3.5, 1.1, true);
        water(root, -3, -6, 1.2, 8);
        arch(root, 0, -13, 5, 3.2);
        for (const side of [-1, 1]) bench(root, side * 5, 2, side * 0.3);
        break;
      case 'qibla':
        kaaba(root, 0, -8);
        for (const side of [-1, 1]) {
          palm(root, side * 13, -12);
          bench(root, side * 9, 0, side * 0.4);
        }
        break;
      case 'maryam':
        for (let i = 0; i < 6; i++)
          mesh(root, 'box', 'stone', 0, 0.15 + i * 0.22, -3 - i * 0.65, 5, 0.3, 0.8);
        mesh(root, 'box', 'cream', 0, 1.25, -10, 7, 2.5, 7);
        arch(root, 0, -6.6, 4, 4);
        mesh(root, 'box', 'cream', 0, 3.8, -13.5, 7, 5, 0.5);
        for (const side of [-1, 1]) mesh(root, 'box', 'cream', side * 3.5, 3.8, -10, 0.5, 5, 7);
        {
          const room = group(root, 0, 0);
          room.position.y = 2.5;
          table(room, 0, -9, 3);
        }
        for (const side of [-1, 1]) {
          tree(root, side * 9, -9, 1, true);
          mesh(root, 'post', 'cream', side * 5, 2.5, -5, 0.35, 5, 0.35);
        }
        break;
      case 'uhud': {
        const ridge = new THREE.PlaneGeometry(38, 14, 48, 18).rotateX(-Math.PI / 2);
        const vertices = ridge.getAttribute('position');
        for (let i = 0; i < vertices.count; i++) {
          const u = (vertices.getX(i) + 19) / 38,
            v = (vertices.getZ(i) + 7) / 14;
          const taper = Math.max(0, Math.sin(u * Math.PI) * Math.sin(v * Math.PI)) ** 0.4;
          const height = taper * (5 + Math.sin(u * 14) * 1.2 + Math.cos(v * 11 + u * 5) * 0.7);
          vertices.setY(i, Math.floor(height / 0.3) * 0.3);
        }
        ridge.computeVertexNormals();
        extras.push(ridge);
        mesh(root, ridge, 'red', 0, 0.12, -15);
        for (const side of [-1, 1]) zone(solids, root, side * 9, -15, 9, 6);
        rocks(root, -7, -2, 2.8, 'red');
        tent(root, 9, -4, -0.4);
        for (let i = 0; i < 4; i++) {
          mesh(
            root,
            tube(
              [
                [-1, 0, 0],
                [-0.65, 0.2, 0.45],
                [0, 0.28, 0.7],
                [0.65, 0.2, 0.45],
                [1, 0, 0],
              ],
              0.045,
            ),
            'wood',
            -8 + i * 0.55,
            3.5,
            -2,
            0.8,
            0.8,
            0.8,
          );
          beam(root, 'cream', [-8.8 + i * 0.55, 3.5, -2], [-7.2 + i * 0.55, 3.5, -2], 0.015);
          beam(root, 'wood', [-8 + i * 0.4, 3.3, -1.6], [-8 + i * 0.4, 4.5, -1.6], 0.025);
        }
        break;
      }
      case 'justice':
        scales(root, 0, -6);
        arch(root, 0, -12, 7, 3);
        crate(root, -5, -6);
        crate(root, -6.2, -6);
        for (let i = 0; i < 6; i++)
          bench(
            root,
            Math.sin((i * Math.PI) / 3) * 7,
            -5 + Math.cos((i * Math.PI) / 3) * 7,
            (i * Math.PI) / 3,
          );
        break;
      case 'gates':
        arch(root, 0, -9, 6, 5);
        for (const side of [-1, 1]) {
          mesh(root, 'box', 'stone', side * 6, 4, -9, 4, 8, 4);
          for (let i = 0; i < 4; i++)
            mesh(root, 'box', 'cream', side * 6 - 1.5 + i, 8.4, -7.2, 0.55, 0.9, 0.6);
          rocks(root, side * 13, -9, 6);
        }
        tent(root, 9, 1);
        break;
      case 'table':
        table(root, 0, -6, 7);
        for (const side of [-1, 1]) {
          bench(root, side * 2.4, -6, Math.PI / 2);
          tree(root, side * 8, -9, 1.1, true);
        }
        for (const x of [-4, 4])
          for (const z of [-11, -1]) mesh(root, 'post', 'wood', x, 2.9, z, 0.13, 5.8, 0.13);
        for (let i = 0; i < 10; i++) mesh(root, 'box', 'wood', -4.5 + i, 5.8, -6, 0.13, 0.16, 11);
        break;
      case 'market':
        for (const side of [-1, 1])
          for (let i = 0; i < 3; i++) {
            const x = side * 7,
              z = -11 + i * 5;
            table(root, x, z, 3);
            mesh(root, 'box', 'cloth', x, 3.3, z, 4, 0.1, 4);
            for (const a of [-1.7, 1.7])
              for (const b of [-1.7, 1.7])
                mesh(root, 'post', 'wood', x + a, 1.65, z + b, 0.07, 3.3, 0.07);
            pot(root, x + 2, z + 1, 0.8);
            crate(root, x - 2.3, z);
          }
        scales(root, 0, -8);
        break;
      case 'palace':
        for (const side of [-1, 1]) {
          mesh(root, 'box', 'stone', side * 5, 4, -12, 5, 8, 3);
          for (let i = 0; i < 4; i++) {
            mesh(root, 'post', 'cream', side * 8, 2.7, -8 + i * 4, 0.5, 5.4, 0.5);
            mesh(root, 'box', 'gold', side * 8, 5.4, -8 + i * 4, 1.3, 0.45, 1.3);
          }
        }
        mesh(root, 'box', 'cream', 0, 8.1, -12, 15, 0.6, 3.3);
        water(root, 0, -6, 1.1, 4);
        break;
      case 'hijrah':
        cave(root);
        rocks(root, -9, -10, 8);
        rocks(root, 10, -9, 9);
        tent(root, 10, 3);
        break;
      case 'harbor':
        water(root, -7, -6, 8, 15);
        dock(root, -1, -7);
        ship(root, -8, -10, false, 0.6).scale.setScalar(0.6);
        for (let i = 0; i < 3; i++) house(root, 7, -12 + i * 6, -0.6, 0.9);
        break;
      case 'ark':
        water(root, -3, -7, 11, 13);
        ship(root, -3, -7, true, -0.28);
        for (let i = 0; i < 5; i++) crate(root, 7 + (i % 2) * 1.3, -6 + i * 1.4, 0.9);
        rocks(root, 11, -16, 8);
        rocks(root, -14, -16, 6);
        break;
      case 'granary':
        for (let i = 0; i < 4; i++) {
          const x = -8 + i * 5.5;
          mesh(root, 'post', 'cream', x, 2.1, -10, 2.1, 4.2, 2.1);
          mesh(root, 'cone', 'stone', x, 4.8, -10, 2.5, 1.3, 2.5);
          mesh(root, 'box', 'dark', x, 1, -7.9, 0.9, 1.8, 0.05);
          for (let j = 0; j < 4; j++)
            mesh(root, 'ball', 'cream', x - 1 + j * 0.6, 0.6, -5, 0.42, 0.6, 0.4);
        }
        table(root, 6, 0);
        crate(root, -5, -1, 1.2);
        break;
      case 'bees':
        for (const x of [-7, 0, 7]) {
          tree(root, x, -11, 1.1, true);
          for (let j = 0; j < 5; j++)
            mesh(
              root,
              'ring',
              'fruit',
              x,
              1.6 + j * 0.25,
              -6,
              0.8 - j * 0.1,
              0.8 - j * 0.1,
              0.8 - j * 0.1,
            ).rotation.x = Math.PI / 2;
          mesh(root, 'ball', 'dark', x, 1.65, -5.3, 0.15, 0.18, 0.04);
        }
        for (let i = 0; i < 24; i++) {
          const x = -9 + (i % 8) * 2.5,
            z = -1 - Math.floor(i / 8) * 2;
          mesh(root, 'post', 'leaf', x, 0.35, z, 0.035, 0.7, 0.035);
          mesh(root, 'ball', i % 2 ? 'gold' : 'white', x, 0.75, z, 0.3, 0.12, 0.3);
        }
        for (let i = 0; i < 6; i++) {
          const bee = group(root, -7 + i * 2.8, -5);
          bee.position.y = 2.5;
          bee.userData.moving = true;
          mesh(bee, 'ball', 'gold', 0, 0, 0, 0.2, 0.15, 0.3);
          for (const side of [-1, 1])
            mesh(bee, 'ball', 'white', side * 0.17, 0.14, 0, 0.17, 0.03, 0.25);
          batch(bee);
          motions.push({
            root: bee,
            tick: (time) => {
              bee.position.y = 2 + Math.sin(time * 3 + i) * 0.4;
              bee.rotation.y = time + i;
            },
          });
        }
        break;
      case 'cave':
        cave(root, true);
        rocks(root, -11, -11, 7);
        rocks(root, 11, -11, 7);
        tree(root, 10, 2);
        break;
      case 'tuwa':
        for (const side of [-1, 1])
          for (let i = 0; i < 4; i++)
            rocks(root, side * (6 + i), -1 - i * 5, 5 + i * 1.5, i % 2 ? 'red' : 'stone');
        for (let i = 0; i < 12; i++)
          mesh(
            root,
            'box',
            'stone',
            Math.sin(i * 0.4) * 2,
            0.12 + i * 0.06,
            -2 - i * 1.2,
            3,
            0.24,
            0.9,
          );
        break;
      case 'forge': {
        house(root, -7, -9, 0.4, 1.3);
        mesh(root, 'box', 'stone', 5, 0.65, -7, 2.7, 1.3, 2.5);
        mesh(root, 'box', 'dark', 5, 1.4, -7, 1.8, 0.3, 1.3);
        mesh(root, 'box', 'iron', 1, 1, -5, 1.6, 0.4, 1);
        mesh(root, 'post', 'wood', 1, 0.4, -5, 0.5, 0.8, 0.5);
        beam(root, 'wood', [1, 1.3, -5], [2.2, 1.3, -5]);
        mesh(root, 'box', 'iron', 2.2, 1.3, -5, 0.3, 0.4, 0.5);
        const stand = group(root, -2, -9);
        mesh(stand, 'post', 'wood', 0, 1.5, 0, 0.09, 3, 0.09);
        mesh(stand, 'box', 'wood', 0, 2.7, 0, 1.8, 0.1, 0.1);
        for (let row = 0; row < 10; row++)
          for (let col = 0; col < 8; col++)
            mesh(stand, 'ring', 'iron', -0.7 + col * 0.2, 1 + row * 0.18, 0.14, 0.1, 0.1, 0.1);
        break;
      }
      case 'niche':
        for (const side of [-1, 1])
          for (let i = 0; i < 4; i++) {
            const x = side * 6,
              z = -11 + i * 4;
            mesh(root, 'post', 'wood', x, 2, z, 0.08, 4, 0.08);
            mesh(root, 'post', 'gold', x, 3.7, z, 0.24, 0.6, 0.24);
            mesh(root, 'ball', 'white', x, 3.7, z, 0.14, 0.2, 0.14);
          }
        arch(root, 0, -12, 4, 3.7);
        mesh(root, 'box', 'stone', 0, 2.4, -13, 6, 4.8, 0.7);
        mesh(root, 'post', 'gold', 0, 2.8, -12.4, 0.4, 0.8, 0.4);
        break;
      case 'ants':
        mesh(root, 'ball', 'stone', 0, 0.6, -8, 4.5, 0.8, 3.5);
        for (const x of [-2, 0, 2]) mesh(root, 'ball', 'dark', x, 1, -6.1, 0.5, 0.3, 0.15);
        for (let i = 0; i < 12; i++) {
          const ant = group(root, -8 + i * 1.3, -3 + Math.sin(i) * 0.8);
          ant.userData.moving = true;
          for (const d of [-0.25, 0, 0.25]) mesh(ant, 'ball', 'wood', 0, 0.25, d, 0.15, 0.15, 0.2);
          for (const side of [-1, 1])
            for (const d of [-0.2, 0, 0.2]) {
              beam(ant, 'wood', [0, 0.25, d], [side * 0.25, 0.3, d - 0.1], 0.02);
              beam(ant, 'wood', [side * 0.25, 0.3, d - 0.1], [side * 0.35, 0.04, d + 0.05], 0.02);
            }
          for (const side of [-1, 1])
            beam(ant, 'wood', [side * 0.06, 0.35, 0.38], [side * 0.2, 0.5, 0.6], 0.016);
          batch(ant);
          const x = ant.position.x;
          motions.push({
            root: ant,
            tick: (time) => (ant.position.x = x + Math.sin(time * 0.8 + i) * 0.3),
          });
        }
        tree(root, -9, -10);
        tree(root, 9, -10);
        break;
      case 'well':
        for (let row = 0; row < 4; row++)
          for (let i = 0; i < 12; i++) {
            const a = ((i + (row % 2) * 0.5) * Math.PI) / 6;
            mesh(
              root,
              'box',
              'stone',
              Math.sin(a) * 1.7,
              0.25 + row * 0.4,
              -6 + Math.cos(a) * 1.7,
              0.85,
              0.35,
              0.55,
            ).rotation.y = a;
          }
        water(root, 0, -6, 1.5, 1.5);
        for (const side of [-1, 1]) mesh(root, 'post', 'wood', side * 2, 2.1, -6, 0.15, 4.2, 0.15);
        beam(root, 'wood', [-2.2, 4.2, -6], [2.2, 4.2, -6], 0.18);
        beam(root, 'cream', [0, 4.2, -6], [0, 1.4, -6], 0.025);
        mesh(root, 'post', 'wood', 0, 1.4, -6, 0.4, 0.6, 0.4);
        mesh(root, 'box', 'stone', 5, 0.5, -5, 3, 0.9, 1.2);
        water(root, 5, -5, 1.3, 0.45);
        for (let i = 0; i < 4; i++) {
          const sheep = group(root, 5 + (i % 2) * 2, -1 - Math.floor(i / 2) * 2);
          mesh(sheep, 'ball', 'white', 0, 0.7, 0, 0.5, 0.5, 0.8);
          mesh(sheep, 'ball', 'wood', 0, 0.8, 0.75, 0.2, 0.25, 0.25);
          for (const side of [-1, 1])
            for (const z of [-0.4, 0.4])
              mesh(sheep, 'post', 'wood', side * 0.3, 0.25, z, 0.06, 0.5, 0.06);
        }
        tree(root, -8, -8, 1.5);
        break;
      case 'advice':
        tree(root, 0, -7, 2.1);
        for (let i = 0; i < 8; i++)
          bench(
            root,
            Math.sin((i * Math.PI) / 4) * 6,
            -7 + Math.cos((i * Math.PI) / 4) * 6,
            (i * Math.PI) / 4,
          );
        table(root, 8, -5, 3);
        for (let i = 0; i < 4; i++)
          mesh(root, 'post', 'cream', 7.5 + i * 0.3, 1.4, -5, 0.1, 1.2, 0.1).rotation.x =
            Math.PI / 2;
        break;
      case 'saba':
        for (const side of [-1, 1])
          for (let i = 0; i < 3; i++) {
            tree(root, side * (6 + (i % 2) * 4), -3 - i * 4, 1, true);
            water(root, side * 4, -6, 0.45, 10);
          }
        mesh(root, 'box', 'stone', 0, 2, -16, 26, 4, 2);
        mesh(root, 'box', 'wood', 0, 1.4, -14.9, 2, 2.6, 0.2);
        water(root, 0, -19, 12, 3);
        break;
      case 'whale': {
        water(root, -3, -7, 12, 13);
        const whale = group(root, -5, -8, -0.6);
        mesh(whale, 'ball', 'iron', 0, 0.6, 0, 2.1, 1.2, 4.8);
        mesh(whale, 'ball', 'iron', 0, 0.7, 4, 1.6, 1, 1.7);
        for (const side of [-1, 1]) {
          mesh(whale, 'ball', 'dark', side * 1.42, 1.1, 4.5, 0.09, 0.09, 0.09);
          mesh(whale, 'ball', 'iron', side * 1.8, 0.45, 0.8, 1.4, 0.15, 0.65).rotation.y =
            side * -0.5;
          mesh(whale, 'ball', 'iron', side * 0.95, 1.1, -5.3, 1.3, 0.2, 0.65).rotation.z =
            side * 0.18;
        }
        mesh(whale, 'cone', 'iron', 0, 1.8, -1, 0.5, 1, 0.5);
        ship(root, 6, -9, false, -0.5).scale.setScalar(0.55);
        for (let i = 0; i < 7; i++) {
          const leaf = mesh(
            root,
            'ball',
            'leaf',
            7 + Math.sin(i * 2.4),
            1.5 + i * 0.1,
            2 + Math.cos(i * 2.4),
            0.8,
            0.1,
            1.4,
          );
          leaf.rotation.y = i;
        }
        break;
      }
      case 'rain':
        for (const side of [-1, 1])
          for (let i = 0; i < 24; i++) {
            const x = side * (3 + (i % 6) * 1.6),
              z = -2 - Math.floor(i / 6) * 3;
            mesh(
              root,
              'post',
              side < 0 ? 'wood' : 'leaf',
              x,
              side < 0 ? 0.2 : 0.6,
              z,
              0.035,
              side < 0 ? 0.4 : 1.2,
              0.035,
            );
            if (side > 0) mesh(root, 'ball', 'grass', x, 0.8, z, 0.5, 0.1, 0.25);
          }
        water(root, 0, -8, 1, 10);
        for (let i = 0; i < 5; i++)
          mesh(root, 'ball', 'white', 3 + i, 7, -10 + Math.sin(i), 2.3, 0.7, 1.8);
        break;
      case 'sea':
        water(root, -4, -11, 13, 12);
        ship(root, -5, -9, false, 0.3);
        dock(root, 4, -5);
        for (let i = 0; i < 4; i++) crate(root, 8, -7 + i * 1.2);
        rocks(root, -14, -15, 4);
        break;
      case 'pledge':
        tree(root, 0, -8, 2.3);
        tent(root, -9, -5, 0.3);
        tent(root, 9, -5, -0.3);
        tent(root, 9, 3);
        for (let i = 0; i < 6; i++) crate(root, -6 + i * 1.1, 0, 0.7);
        break;
      case 'pearls':
        water(root, -6, -8, 6.5, 14);
        mesh(root, 'ball', 'iron', 6, 0.14, -8, 6.5, 0.1, 14);
        dock(root, 0, -8);
        for (let i = 0; i < 5; i++) {
          const shell = group(root, -8 + i * 4, 1);
          mesh(shell, 'ball', 'cream', 0, 0.2, 0, 0.9, 0.15, 0.75);
          mesh(shell, 'ball', 'cream', 0, 0.8, -0.45, 0.9, 0.12, 0.75).rotation.x = 0.8;
          mesh(shell, 'ball', 'white', 0, 0.5, 0.1, 0.27, 0.27, 0.27);
        }
        break;
      case 'ansar':
        house(root, -6, -8, 0.4, 1.3);
        house(root, 7, -8, -0.4, 1.15);
        table(root, 0, -4, 4);
        for (let i = 0; i < 5; i++) {
          palm(root, -12 + i * 6, -15);
          pot(root, -3 + i * 1.5, 1, 0.7);
        }
        break;
      case 'stars': {
        for (let i = 0; i < 4; i++)
          mesh(root, 'post', 'stone', 0, 0.2 + i * 0.35, -7, 6 - i, 0.4, 6 - i);
        const scope = group(root, 0, -7);
        beam(scope, 'wood', [-1, 1.6, 0], [0, 3, 0]);
        beam(scope, 'wood', [1, 1.6, 0], [0, 3, 0]);
        beam(scope, 'wood', [0, 1.6, -1], [0, 3, 0]);
        beam(scope, 'iron', [0, 2.8, 0.8], [0, 4.1, -1.4], 0.25);
        for (let i = 0; i < 45; i++)
          mesh(
            root,
            'ball',
            'white',
            Math.sin(i * 2.4) * 20,
            10 + (i % 8),
            -12 + Math.cos(i * 1.7) * 12,
            0.035,
            0.035,
            0.035,
          );
        rocks(root, -12, -15, 6);
        rocks(root, 12, -15, 7);
        break;
      }
      case 'ababil':
        elephant(root, -9, -5, 1.15);
        elephant(root, 5, -12, 0.95);
        elephant(root, -7, -16, 0.8);
        for (let i = 0; i < 14; i++)
          bird(root, -12 + (i % 5) * 5, 7 + Math.floor(i / 5) * 1.5, -1 - Math.floor(i / 5) * 5, i);
        rocks(root, -15, -12, 5);
        rocks(root, 14, -14, 6);
        break;
    }
    if (['harbor', 'ark', 'sea', 'pearls'].includes(id)) dock(root, 0, 0);
    for (let i = 0; i < 26; i++) {
      const a = i * 2.399,
        r = 18 + (i % 3);
      mesh(
        root,
        'rock',
        green ? 'leaf' : 'cream',
        Math.sin(a) * r,
        0.15,
        -2 + Math.cos(a) * r,
        0.2 + (i % 3) * 0.1,
        0.2,
        0.3,
      );
    }
    // Individual named objects remain inspectable in tests; static geometry is batched only after authoring.
    parent.userData.scene = id;
    batch(root);
    return root;
  };
  return {
    build,
    buildDestination(parent: THREE.Group) {
      const building = kaaba(parent);
      batch(building);
      return building;
    },
    update(time: number, reduced: boolean) {
      if (reduced) return;
      for (const motion of motions) {
        let visible = true,
          node: THREE.Object3D | null = motion.root;
        while (node) {
          visible &&= node.visible;
          node = node.parent;
        }
        if (visible) motion.tick(time);
      }
    },
    collides(position: { x: number; z: number }) {
      const inside = (zone: (typeof solids)[number], margin = 0) =>
        Math.hypot(
          (position.x - zone.x) / (zone.rx + margin),
          (position.z - zone.z) / (zone.rz + margin),
        ) < 1;
      return (
        solids.some((item) => inside(item, 0.25)) ||
        (pools.some((item) => inside(item)) && !crossings.some((item) => inside(item)))
      );
    },
    dispose() {
      Object.values(shapes).forEach((shape) => shape.dispose());
      extras.forEach((geometry) => geometry.dispose());
      Object.values(materials).forEach((material) => material.dispose());
    },
  };
}
