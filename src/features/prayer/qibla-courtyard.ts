import * as THREE from 'three';

export function addCourtyard(scene: THREE.Scene) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const paint = canvas.getContext('2d')!;
  paint.fillStyle = '#e7e4db';
  paint.fillRect(0, 0, 512, 512);
  paint.strokeStyle = '#b6b3a644';
  paint.lineWidth = 1;
  for (let i = 0; i < 16; i++) {
    paint.beginPath();
    paint.moveTo(0, i * 37);
    paint.bezierCurveTo(140, i * 28, 350, i * 43, 512, i * 31);
    paint.stroke();
  }
  paint.strokeStyle = '#9c998f';
  paint.lineWidth = 2;
  paint.strokeRect(0, 0, 512, 256);
  paint.strokeRect(0, 256, 512, 256);
  const marble = new THREE.CanvasTexture(canvas);
  marble.colorSpace = THREE.SRGBColorSpace;
  marble.wrapS = marble.wrapT = THREE.RepeatWrapping;
  marble.repeat.set(24, 24);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(100, 100),
    new THREE.MeshStandardMaterial({ map: marble, roughness: 0.42, color: '#f5f2e8' }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const limestone = new THREE.MeshStandardMaterial({ color: '#e6d8bd', roughness: 0.8 });
  const paleStone = new THREE.MeshStandardMaterial({ color: '#f4eee0', roughness: 0.65 });
  const shadedStone = new THREE.MeshStandardMaterial({ color: '#625c50', roughness: 1 });
  const bronze = new THREE.MeshStandardMaterial({
    color: '#a48d59',
    metalness: 0.35,
    roughness: 0.5,
  });
  const arch = new THREE.Shape();
  arch.moveTo(-1.9, 0);
  arch.lineTo(1.9, 0);
  arch.lineTo(1.9, 4.5);
  arch.lineTo(-1.9, 4.5);
  arch.closePath();
  const opening = new THREE.Path();
  opening.moveTo(-1.25, 0);
  opening.lineTo(-1.25, 2.6);
  opening.absarc(0, 2.6, 1.25, Math.PI, 0, true);
  opening.lineTo(1.25, 0);
  opening.closePath();
  arch.holes.push(opening);
  const arches = new THREE.InstancedMesh(
    new THREE.ExtrudeGeometry(arch, { depth: 0.7, bevelEnabled: false, curveSegments: 16 }),
    limestone,
    96,
  );
  const cornices = new THREE.InstancedMesh(new THREE.BoxGeometry(3.95, 0.32, 2.2), paleStone, 144);
  const recesses = new THREE.InstancedMesh(new THREE.BoxGeometry(4.2, 9.4, 0.4), shadedStone, 48);
  const balusters = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.65, 0.12), paleStone, 240);
  const columns = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.2, 0.24, 2.7, 12),
    paleStone,
    96,
  );
  const capitals = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 0.25, 0.7), paleStone, 96);
  const railing = new THREE.InstancedMesh(new THREE.BoxGeometry(3.95, 0.16, 0.3), paleStone, 48);
  const dummy = new THREE.Object3D();
  function position(
    mesh: THREE.InstancedMesh,
    index: number,
    angle: number,
    radius: number,
    y: number,
  ) {
    dummy.position.set(Math.sin(angle) * radius, y, -Math.cos(angle) * radius);
    dummy.lookAt(0, y, 0);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
  }
  for (let i = 0; i < 48; i++) {
    const angle = (i * Math.PI * 2) / 48;
    for (let level = 0; level < 2; level++)
      position(arches, i * 2 + level, angle, 28, 0.12 + level * 4.7);
    for (let level = 0; level < 2; level++) {
      position(columns, i * 2 + level, angle + Math.PI / 48, 27.8, 1.4 + level * 4.7);
      position(capitals, i * 2 + level, angle + Math.PI / 48, 27.8, 2.8 + level * 4.7);
    }
    for (let level = 0; level < 3; level++)
      position(cornices, i * 3 + level, angle, 28.2, 0.1 + level * 4.7);
    position(recesses, i, angle, 31, 4.7);
    for (let rail = 0; rail < 5; rail++)
      position(balusters, i * 5 + rail, angle + (rail - 2) * 0.022, 27.7, 9.9);
    position(railing, i, angle, 27.7, 10.25);
  }
  scene.add(arches, cornices, recesses, balusters, columns, capitals, railing);

  const domeGeometry = new THREE.SphereGeometry(1.25, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI) / 6;
    const dome = new THREE.Mesh(domeGeometry, paleStone);
    dome.position.set(Math.sin(angle) * 29, 9.6, -Math.cos(angle) * 29);
    scene.add(dome);
  }
  const shaftGeometry = new THREE.CylinderGeometry(0.5, 0.7, 8, 12);
  const upperGeometry = new THREE.CylinderGeometry(0.27, 0.42, 4, 12);
  const balconyGeometry = new THREE.CylinderGeometry(1, 0.75, 0.5, 16);
  const capGeometry = new THREE.ConeGeometry(0.46, 1.9, 12);
  const finialGeometry = new THREE.SphereGeometry(0.13, 8, 6);
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 5;
    const tower = new THREE.Group();
    tower.position.set(Math.sin(angle) * 33, 9.3, -Math.cos(angle) * 33);
    for (const [geometry, y, material] of [
      [shaftGeometry, 4, paleStone],
      [balconyGeometry, 5.9, limestone],
      [balconyGeometry, 8.1, limestone],
      [upperGeometry, 10, paleStone],
      [capGeometry, 12.7, paleStone],
      [finialGeometry, 13.8, bronze],
    ] as const) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.y = y;
      tower.add(mesh);
    }
    scene.add(tower);
  }
  return () => marble.dispose();
}
