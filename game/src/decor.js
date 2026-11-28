// Fliprock Isles - Freebuff build 2026-11-28
// Surface dressing that is not made of blocks: sunmoss tufts on the low isle, hanging fronds under
// the inverted one, and a scatter of pebbles. Instanced, so a few hundred cost one draw call.
import * as THREE from 'three';
import { ISLANDS } from './config.js';
import { createRandom } from './random.js';

function createBladeGeometry() {
  const width = 0.15;
  const height = 0.26;
  const positions = [
    -width / 2, 0, 0, width / 2, 0, 0, 0, height, 0,
    0, 0, -width / 2, 0, 0, width / 2, 0, height, 0,
  ];
  const normals = [
    0, 0, 1, 0, 0, 1, 0, 0, 1,
    1, 0, 0, 1, 0, 0, 1, 0, 0,
  ];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  return geometry;
}

export function createDecor(world, seed) {
  const random = createRandom(seed + 4242);
  const group = new THREE.Group();

  const tuftGeometry = createBladeGeometry();
  const tuftMaterial = new THREE.MeshBasicMaterial({ color: 0x86a75c, side: THREE.DoubleSide });
  const tufts = new THREE.InstancedMesh(tuftGeometry, tuftMaterial, 1300);
  const dummy = new THREE.Object3D();
  let tuftCount = 0;

  for (let i = 0; i < 700 && tuftCount < 1200; i += 1) {
    const island = i % 2 === 0 ? 'lower' : 'upper';
    const radius = (island === 'lower' ? ISLANDS.lower.radius : ISLANDS.upper.radius) * 0.8;
    const angle = random() * Math.PI * 2;
    const distance = Math.sqrt(random()) * radius;
    const x = Math.round(Math.cos(angle) * distance);
    const z = Math.round(Math.sin(angle) * distance);
    const surface = world.surfaceY(x, z, island);
    const y = island === 'lower' ? surface + 1 : surface;
    const anchor = world.get(x, surface, z);
    const space = world.get(x, island === 'lower' ? y : y - 1, z);
    if (anchor === 0 || space !== 0) continue;
    // A tuft is three to five blades leaning out of the same patch of moss.
    const blades = 3 + Math.floor(random() * 3);
    for (let b = 0; b < blades && tuftCount < 1200; b += 1) {
      const lean = (random() - 0.5) * 0.7;
      dummy.position.set(
        x + 0.12 + random() * 0.76,
        y,
        z + 0.12 + random() * 0.76,
      );
      dummy.rotation.set(island === 'lower' ? 0 : Math.PI, random() * Math.PI * 2, lean + (island === 'lower' ? 0 : 0));
      const scale = 0.6 + random() * 0.8;
      dummy.scale.set(scale, scale * (0.8 + random() * 0.5), scale);
      dummy.updateMatrix();
      tufts.setMatrixAt(tuftCount, dummy.matrix);
      tuftCount += 1;
    }
  }
  tufts.count = tuftCount;
  tufts.instanceMatrix.needsUpdate = true;
  group.add(tufts);

  const pebbleGeometry = new THREE.BoxGeometry(0.16, 0.1, 0.16);
  const pebbleMaterial = new THREE.MeshLambertMaterial({ color: 0x9aa08a });
  const pebbles = new THREE.InstancedMesh(pebbleGeometry, pebbleMaterial, 80);
  let pebbleCount = 0;
  for (let i = 0; i < 600 && pebbleCount < 80; i += 1) {
    const radius = ISLANDS.lower.radius * 0.82;
    const angle = random() * Math.PI * 2;
    const distance = Math.sqrt(random()) * radius;
    const x = Math.round(Math.cos(angle) * distance);
    const z = Math.round(Math.sin(angle) * distance);
    const surface = world.surfaceY(x, z, 'lower');
    dummy.position.set(x + 0.3 + random() * 0.4, surface + 1.07, z + 0.3 + random() * 0.4);
    dummy.rotation.set(0, random() * Math.PI, 0);
    const scale = 0.6 + random() * 0.9;
    dummy.scale.set(scale, 0.6 + random() * 0.5, scale);
    dummy.updateMatrix();
    pebbles.setMatrixAt(pebbleCount, dummy.matrix);
    pebbleCount += 1;
  }
  pebbles.count = pebbleCount;
  pebbles.instanceMatrix.needsUpdate = true;
  group.add(pebbles);

  return { group, tufts: tuftCount, pebbles: pebbleCount };
}
