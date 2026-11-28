// Fliprock Isles - Freebuff build 2026-11-28
// The twelve Sky Shards: six hovering over the low isle, six hanging under the inverted one. Each
// bobs and turns, casts a soft cyan halo, and is gathered by walking into it.
import * as THREE from 'three';
import { ISLANDS, SHARD_COUNT, SHARDS_PER_ISLAND } from './config.js';
import { createRandom } from './random.js';

function haloTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(190, 245, 255, 0.9)');
  gradient.addColorStop(0.25, 'rgba(120, 225, 255, 0.45)');
  gradient.addColorStop(1, 'rgba(80, 180, 255, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

export function createShards(scene, world, seed) {
  const random = createRandom(seed + 777);
  const group = new THREE.Group();
  scene.add(group);
  const geometry = new THREE.OctahedronGeometry(0.38, 0);
  const material = new THREE.MeshBasicMaterial({ color: 0x8ce8ff });
  const halo = haloTexture();
  const shards = [];

  const placedSpots = [];
  for (let i = 0; i < SHARD_COUNT; i += 1) {
    const island = i < SHARDS_PER_ISLAND ? 'lower' : 'upper';
    const radius = (island === 'lower' ? ISLANDS.lower.radius : ISLANDS.upper.radius) * 0.74;
    let x = 0;
    let z = 0;
    let y = 0;
    for (let attempt = 0; attempt < 60; attempt += 1) {
      const angle = random() * Math.PI * 2;
      const distance = Math.sqrt(random()) * radius;
      x = Math.round(Math.cos(angle) * distance);
      z = Math.round(Math.sin(angle) * distance);
      const surface = world.surfaceY(x, z, island);
      y = surface + (island === 'lower' ? 1 + 1.35 : -1.35);
      if (world.get(Math.round(x), Math.floor(y), Math.round(z)) !== 0) continue;
      if (Math.hypot(x, z - 3) < 5) continue;
      const tooClose = placedSpots.some((spot) => spot.island === island && Math.hypot(spot.x - x, spot.z - z) < 6);
      if (tooClose && attempt < 50) continue;
      break;
    }
    placedSpots.push({ x, z, island });
    const mesh = new THREE.Mesh(geometry, material);
    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: halo, color: 0x8fe6ff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }),
    );
    glow.scale.setScalar(2.2);
    glow.position.copy(new THREE.Vector3(x + 0.5, y, z + 0.5));
    mesh.position.copy(glow.position);
    group.add(mesh);
    group.add(glow);
    shards.push({ mesh, glow, baseY: y, phase: random() * Math.PI * 2, taken: false });
  }

  let collected = 0;

  function update(dt, elapsed, playerPos) {
    for (const shard of shards) {
      if (shard.taken) continue;
      const bob = Math.sin(elapsed * 1.7 + shard.phase) * 0.18;
      shard.mesh.position.y = shard.baseY + bob;
      shard.glow.position.y = shard.baseY + bob;
      shard.mesh.rotation.y = elapsed * 1.1 + shard.phase;
      shard.mesh.rotation.x = 0.35;
      const pulse = 2.1 + Math.sin(elapsed * 2.4 + shard.phase) * 0.3;
      shard.glow.scale.setScalar(pulse);
      if (playerPos && shard.mesh.position.distanceTo(playerPos) < 1.55) {
        shard.taken = true;
        shard.mesh.visible = false;
        shard.glow.visible = false;
        collected += 1;
      }
    }
  }

  function reset() {
    collected = 0;
    for (const shard of shards) {
      shard.taken = false;
      shard.mesh.visible = true;
      shard.glow.visible = true;
    }
  }

  return { group, shards, update, reset, get collected() { return collected; }, total: SHARD_COUNT };
}
