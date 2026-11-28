// Fliprock Isles - Freebuff build 2026-11-28
// The Sunmoss Keep: a ridgestone castle raised at the heart of the low isle. A curtain wall with
// crenellations, four corner towers with pointed caps, a gatehouse facing the spawn, a tall keep
// with lit windows, a balcony band, banners, braziers and a mossy courtyard. It is stamped out of
// the same voxels the player mines, so it can be taken apart too, and it is re-stamped after every
// restart.
import * as THREE from 'three';
import { AIR, BASALT, MOSS, STONE } from './config.js';

export const CASTLE = { x: 0, z: -4, half: 5 };
const WALL_HEIGHT = 5;
const TOWER_HEIGHT = 8;
const KEEP_HEIGHT = 10;
const TOWER_WIDTH = 3;

function glowTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255, 226, 168, 0.95)');
  gradient.addColorStop(0.35, 'rgba(255, 176, 96, 0.5)');
  gradient.addColorStop(1, 'rgba(255, 140, 60, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

export function createCastle(world, scene) {
  const group = new THREE.Group();
  const cx = CASTLE.x;
  const cz = CASTLE.z;
  const x0 = cx - CASTLE.half;
  const x1 = cx + CASTLE.half;
  const z0 = cz - CASTLE.half;
  const z1 = cz + CASTLE.half;

  const columns = [];
  let baseY = 1;
  for (let x = x0; x <= x1; x += 1) {
    for (let z = z0; z <= z1; z += 1) {
      const surface = world.surfaceY(x, z, 'lower');
      if (!world.solid(x, surface, z)) continue;
      columns.push({ x, z, surface });
      baseY = Math.max(baseY, surface + 1);
    }
  }

  const windowGlow = new THREE.MeshBasicMaterial({ color: 0xffc46f, side: THREE.DoubleSide });
  const banner = new THREE.MeshLambertMaterial({ color: 0x2f4f9e, side: THREE.DoubleSide });
  const bannerTrim = new THREE.MeshBasicMaterial({ color: 0xffd479, side: THREE.DoubleSide });
  const halo = glowTexture();

  const keepTop = baseY + KEEP_HEIGHT;
  const towers = [
    { x: x0, z: z0, west: true, north: true },
    { x: x1 - TOWER_WIDTH + 1, z: z0, east: true, north: true },
    { x: x0, z: z1 - TOWER_WIDTH + 1, west: true, south: true },
    { x: x1 - TOWER_WIDTH + 1, z: z1 - TOWER_WIDTH + 1, east: true, south: true },
  ];
  const inCourtyard = (x, z) =>
    x > x0 && x < x1 && z > z0 && z < z1 && (Math.abs(x - cx) > 2 || Math.abs(z - cz) > 2);

  // ---- the parts that are not voxels: window light, banners, braziers ----
  const windowGeometry = new THREE.PlaneGeometry(0.58, 1.1);
  const addWindow = (x, y, z, yaw) => {
    const pane = new THREE.Mesh(windowGeometry, windowGlow);
    pane.position.set(x, y, z);
    pane.rotation.y = yaw;
    group.add(pane);
  };
  // The keep's outer faces sit at cx ± 3 and cz ± 3.
  for (const level of [baseY + 2.7, baseY + 5.2, baseY + 8.0]) {
    for (const side of [-1, 1]) {
      addWindow(cx + side * 1.1, level, cz + 3.015, 0);
      addWindow(cx + side * 1.1, level, cz - 2.015, Math.PI);
      addWindow(cx + 3.015, level, cz + side * 1.1, Math.PI / 2);
      addWindow(cx - 2.015, level, cz + side * 1.1, -Math.PI / 2);
    }
  }
  for (const tower of towers) {
    for (const level of [baseY + 3.6, baseY + 6.2]) {
      if (tower.west) addWindow(tower.x - 0.015, level, tower.z + 1.5, -Math.PI / 2);
      if (tower.east) addWindow(tower.x + TOWER_WIDTH + 0.015, level, tower.z + 1.5, Math.PI / 2);
      if (tower.north) addWindow(tower.x + 1.5, level, tower.z - 0.015, Math.PI);
      if (tower.south) addWindow(tower.x + 1.5, level, tower.z + TOWER_WIDTH + 0.015, 0);
    }
  }
  addWindow(cx, baseY + 3.4, z1 + 1.015, 0);

  const bannerGeometry = new THREE.PlaneGeometry(1.0, 2.4);
  const stripeGeometry = new THREE.PlaneGeometry(0.24, 2.4);
  for (const side of [-1, 1]) {
    const cloth = new THREE.Mesh(bannerGeometry, banner);
    cloth.position.set(cx + side * 1.75, keepTop - 1.6, cz + 4.02);
    group.add(cloth);
    const stripe = new THREE.Mesh(stripeGeometry, bannerTrim);
    stripe.position.set(cx + side * 1.75, keepTop - 1.6, cz + 4.03);
    group.add(stripe);
  }

  const brazierGeometry = new THREE.SphereGeometry(0.22, 8, 6);
  const brazierMaterial = new THREE.MeshBasicMaterial({ color: 0xffcf87 });
  const braziers = [
    { x: cx - 2.2, y: baseY + 3.3, z: z1 + 1.35 },
    { x: cx + 2.2, y: baseY + 3.3, z: z1 + 1.35 },
    { x: cx - 3.2, y: baseY + 0.55, z: cz + 3.6 },
    { x: cx + 3.2, y: baseY + 0.55, z: cz + 3.6 },
    { x: x0 + 1.5, y: baseY + TOWER_HEIGHT + 1.4, z: z0 + 1.5 },
    { x: x1 - 1.5, y: baseY + TOWER_HEIGHT + 1.4, z: z1 - 1.5 },
    { x: cx - 3.9, y: baseY + 3.2, z: z1 + 1.02 },
    { x: cx + 3.9, y: baseY + 3.2, z: z1 + 1.02 },
  ];
  for (const spot of braziers) {
    const flame = new THREE.Mesh(brazierGeometry, brazierMaterial);
    flame.position.set(spot.x, spot.y, spot.z);
    group.add(flame);
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: halo, color: 0xffc07a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }),
    );
    sprite.position.copy(flame.position);
    sprite.scale.setScalar(1.8);
    group.add(sprite);
  }

  const gateLight = new THREE.PointLight(0xffb877, 36, 18, 2);
  gateLight.position.set(cx, baseY + 3.0, z1 + 2.2);
  group.add(gateLight);
  const keepLight = new THREE.PointLight(0xffc98f, 28, 17, 2);
  keepLight.position.set(cx, baseY + 4.2, cz + 4.6);
  group.add(keepLight);
  const courtLight = new THREE.PointLight(0xffa96b, 26, 15, 2);
  courtLight.position.set(cx, baseY + 1.4, z1 - 3.2);
  group.add(courtLight);
  const towerLight = new THREE.PointLight(0xffb877, 18, 13, 2);
  towerLight.position.set(x0 + 1.5, baseY + TOWER_HEIGHT + 1.2, z0 + 1.5);
  group.add(towerLight);

  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), new THREE.MeshBasicMaterial({ color: 0xffd88f }));
  finial.position.set(cx + 0.5, keepTop + 2.6, cz + 0.5);
  group.add(finial);

  /** Stamp the keep's blocks into the world, then mesh them. Idempotent: safe after a restore. */
  function apply() {
    // A flat plinth under the whole footprint, with any slope filled in down to the moss.
    for (const { x, z, surface } of columns) {
      for (let y = surface + 1; y < baseY; y += 1) world.set(x, y, z, STONE);
      const rim = x === x0 || x === x1 || z === z0 || z === z1;
      world.set(x, baseY - 1, z, rim ? BASALT : inCourtyard(x, z) ? MOSS : STONE);
    }

    // Curtain wall, banded with duskrock every third course.
    for (let y = baseY; y < baseY + WALL_HEIGHT; y += 1) {
      const band = (y - baseY) % 3 === 2 ? BASALT : STONE;
      for (let x = x0; x <= x1; x += 1) {
        world.set(x, y, z0, band);
        world.set(x, y, z1, band);
      }
      for (let z = z0 + 1; z <= z1 - 1; z += 1) {
        world.set(x0, y, z, band);
        world.set(x1, y, z, band);
      }
    }
    // Crenellations along the wall head.
    const crenelY = baseY + WALL_HEIGHT;
    for (let x = x0; x <= x1; x += 1) {
      for (const z of [z0, z1]) {
        if ((x + z) % 2 === 0) world.set(x, crenelY, z, STONE);
      }
    }
    for (let z = z0 + 1; z <= z1 - 1; z += 1) {
      for (const x of [x0, x1]) {
        if ((x + z) % 2 === 0) world.set(x, crenelY, z, STONE);
      }
    }

    // Gatehouse over the south wall, with a three-wide arch through it.
    const gateTop = baseY + WALL_HEIGHT + 2;
    for (let x = cx - 2; x <= cx + 2; x += 1) {
      for (let z = z1 - 1; z <= z1; z += 1) {
        for (let y = baseY; y <= gateTop; y += 1) {
          const arch = y <= baseY + 2 && Math.abs(x - cx) <= 1;
          world.set(x, y, z, arch ? AIR : STONE);
        }
      }
      if ((x + z1) % 2 === 0) world.set(x, gateTop + 1, z1, BASALT);
    }
    for (let x = cx - 2; x <= cx + 2; x += 1) world.set(x, gateTop + 1, z1 - 1, STONE);

    // Corner towers: solid shafts (outer corners chamfered), a crenellated crown and a pointed cap.
    for (const tower of towers) {
      for (let y = baseY; y < baseY + TOWER_HEIGHT; y += 1) {
        for (let dx = 0; dx < TOWER_WIDTH; dx += 1) {
          for (let dz = 0; dz < TOWER_WIDTH; dz += 1) {
            const chamfer = (dx === 0 || dx === TOWER_WIDTH - 1) && (dz === 0 || dz === TOWER_WIDTH - 1);
            if (chamfer) continue;
            const band = (y - baseY) % 4 === 3 ? BASALT : STONE;
            world.set(tower.x + dx, y, tower.z + dz, band);
          }
        }
      }
      for (let dx = 0; dx < TOWER_WIDTH; dx += 1) {
        for (let dz = 0; dz < TOWER_WIDTH; dz += 1) {
          const corner = (dx === 0 || dx === TOWER_WIDTH - 1) && (dz === 0 || dz === TOWER_WIDTH - 1);
          const rim = dx === 0 || dx === TOWER_WIDTH - 1 || dz === 0 || dz === TOWER_WIDTH - 1;
          if (rim && !corner && (dx + dz) % 2 === 0) world.set(tower.x + dx, baseY + TOWER_HEIGHT, tower.z + dz, STONE);
        }
      }
      const mid = Math.floor(TOWER_WIDTH / 2);
      world.set(tower.x + mid, baseY + TOWER_HEIGHT + 1, tower.z + mid, BASALT);
      world.set(tower.x + mid, baseY + TOWER_HEIGHT + 2, tower.z + mid, BASALT);
    }

    // The keep: a hollow square tower with a door on the gate side, a balcony band and a mast.
    for (let y = baseY; y < baseY + KEEP_HEIGHT; y += 1) {
      for (let dx = -2; dx <= 2; dx += 1) {
        for (let dz = -2; dz <= 2; dz += 1) {
          if (Math.abs(dx) !== 2 && Math.abs(dz) !== 2) continue;
          const band = (y - baseY) % 4 === 3 ? BASALT : STONE;
          world.set(cx + dx, y, cz + dz, band);
        }
      }
    }
    for (let y = baseY; y <= baseY + 2; y += 1) {
      world.set(cx, y, cz + 2, y === baseY + 2 ? STONE : AIR);
    }
    // The balcony band: one block proud of the keep, with a gap at the door.
    const balconyY = baseY + 7;
    for (let dx = -3; dx <= 3; dx += 1) {
      for (let dz = -3; dz <= 3; dz += 1) {
        if (Math.abs(dx) !== 3 && Math.abs(dz) !== 3) continue;
        if (dx === 0 && dz === 3) continue;
        world.set(cx + dx, balconyY, cz + dz, dz === 3 || dz === -3 ? BASALT : STONE);
      }
    }
    // Keep battlements and a small spire.
    for (let dx = -2; dx <= 2; dx += 1) {
      for (let dz = -2; dz <= 2; dz += 1) {
        if (Math.abs(dx) !== 2 && Math.abs(dz) !== 2) continue;
        if ((dx + dz) % 2 === 0) world.set(cx + dx, keepTop, cz + dz, STONE);
      }
    }
    for (let y = keepTop + 1; y <= keepTop + 2; y += 1) world.set(cx, y, cz, y === keepTop + 2 ? BASALT : STONE);

    // A worn stone approach from the gate toward the spawn.
    for (let z = z1 + 1; z <= z1 + 5; z += 1) {
      for (let x = cx - 1; x <= cx + 1; x += 1) {
        const surface = world.surfaceY(x, z, 'lower');
        if (!world.solid(x, surface, z) || world.solid(x, surface + 1, z)) continue;
        world.set(x, surface, z, x === cx ? STONE : BASALT);
      }
    }
    // Mossy planters flanking the gate.
    for (const side of [-1, 1]) {
      const px = cx + side * 3;
      const surface = world.surfaceY(px, z1 + 1, 'lower');
      if (!world.solid(px, surface + 1, z1 + 1)) world.set(px, surface + 1, z1 + 1, MOSS);
    }

    world.rebuild();
  }

  apply();
  scene.add(group);
  return { group, apply, baseY, center: { x: cx, z: cz }, keepTop };
}
