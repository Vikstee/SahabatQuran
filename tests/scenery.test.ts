import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createScenery } from '../src/features/journey/khatam/scenery';
import { locations } from '../src/features/journey/khatam/locations';
import { canWalk, destinationPoint } from '../src/features/journey/khatam/exploration';

test('all 30 landmarks build finite, distinct geometry and leave an arrival point walkable', () => {
  const scenery = createScenery();
  const fingerprints = new Set<string>();
  locations.forEach((place, index) => {
    const parent = new THREE.Group();
    parent.position.set(index * 100, 0, 0);
    const landmark = scenery.build(place.scene, parent);
    let vertices = 0,
      meshes = 0;
    landmark.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      meshes++;
      const position = object.geometry.getAttribute('position');
      vertices += position.count;
      for (let i = 0; i < position.array.length; i++)
        assert.ok(Number.isFinite(position.array[i]), `${place.name}: finite vertex`);
    });
    const size = new THREE.Box3().setFromObject(landmark).getSize(new THREE.Vector3());
    assert.ok(vertices > 200 && meshes >= 2, place.name);
    assert.ok(size.x > 3 && size.y > 1 && size.z > 3, `${place.name}: recognizable scale`);
    fingerprints.add(`${vertices}:${size.x.toFixed(2)}:${size.y.toFixed(2)}:${size.z.toFixed(2)}`);
    assert.equal(scenery.collides({ x: index * 100, z: 2 }), false, `${place.name}: arrival point`);
    landmark.traverse((object) => {
      if (object instanceof THREE.Mesh) object.geometry.dispose();
    });
  });
  assert.equal(fingerprints.size, 30);
  scenery.dispose();
});

test('the final Kaaba is a solid destination in region 30 and does not unlock earlier regions', () => {
  assert.equal(canWalk(destinationPoint, 1), false);
  assert.equal(canWalk(destinationPoint, 30), true);
  const scenery = createScenery(),
    parent = new THREE.Group();
  parent.position.set(destinationPoint.x, 0, destinationPoint.z);
  const building = scenery.buildDestination(parent);
  const size = new THREE.Box3().setFromObject(building).getSize(new THREE.Vector3());
  assert.ok(size.x >= 7 && size.y >= 6 && size.z >= 7);
  assert.equal(scenery.collides(destinationPoint), true);
  assert.equal(scenery.collides({ x: destinationPoint.x + 7, z: destinationPoint.z }), false);
  building.traverse((object) => {
    if (object instanceof THREE.Mesh) object.geometry.dispose();
  });
  scenery.dispose();
});
