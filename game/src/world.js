// Fliprock Isles - Freebuff build 2026-11-28
// The voxel world: two islands of blocks in one Map, generated from the seed, meshed into a single
// buffer geometry (only faces that touch air), and queried by a fast voxel raycast for mining.
import * as THREE from 'three';
import { AIR, BASALT, BLOCKS, ISLANDS, MOSS, SOIL, STONE, WORLD } from './config.js';
import { createBump, createRandom } from './random.js';

const FACE_DEFS = [
  { dir: [1, 0, 0], shade: 0.86, corners: [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]] },
  { dir: [-1, 0, 0], shade: 0.78, corners: [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]] },
  { dir: [0, 1, 0], shade: 1.0, corners: [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]] },
  { dir: [0, -1, 0], shade: 0.68, corners: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { dir: [0, 0, 1], shade: 0.9, corners: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
  { dir: [0, 0, -1], shade: 0.74, corners: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] },
];

const keyOf = (x, y, z) => (x + 64) | ((y + 64) << 8) | ((z + 64) << 16);

/** Four squares of quiet grain in one texture; each block face samples one of them, so no two
 *  neighbouring faces show the same speckle. */
function createGrainTexture() {
  const size = 128;
  const half = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  let seed = 0x9e3779b9;
  const rnd = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let q = 0; q < 4; q += 1) {
    const ox = (q % 2) * half;
    const oy = Math.floor(q / 2) * half;
    for (let y = 0; y < half; y += 1) {
      for (let x = 0; x < half; x += 1) {
        const v = 216 + Math.floor(rnd() * 34);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(ox + x, oy + y, 1, 1);
      }
    }
    for (let i = 0; i < 30; i += 1) {
      const v = 182 + Math.floor(rnd() * 42);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(ox + Math.floor(rnd() * half), oy + Math.floor(rnd() * half), 1 + Math.floor(rnd() * 2), 1);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.anisotropy = 4;
  return texture;
}
const inBounds = (x, y, z) =>
  x >= WORLD.minX && x <= WORLD.maxX &&
  y >= WORLD.minY && y <= WORLD.maxY &&
  z >= WORLD.minZ && z <= WORLD.maxZ;

/** A stable 0..1 tint per block, so the same block always has the same grain. */
function blockTint(x, y, z) {
  const value = Math.sin(x * 12.9898 + y * 37.719 + z * 78.233) * 43758.5453;
  return 0.93 + (value - Math.floor(value)) * 0.11;
}

export function createWorld(seed) {
  const random = createRandom(seed);
  const bump = createBump(random);
  const blocks = new Map();
  const group = new THREE.Group();
  let initial = new Map();
  let mesh = null;

  const palette = BLOCKS.map((block) => (block.color ? new THREE.Color(block.color) : null));
  const grain = createGrainTexture();

  function get(x, y, z) {
    if (!inBounds(x, y, z)) return AIR;
    return blocks.get(keyOf(x, y, z)) ?? AIR;
  }

  function set(x, y, z, type) {
    if (!inBounds(x, y, z)) return;
    if (type === AIR) blocks.delete(keyOf(x, y, z));
    else blocks.set(keyOf(x, y, z), type);
  }

  const solid = (x, y, z) => get(x, y, z) !== AIR;

  function islandType(depthFromSurface, clearance) {
    if (depthFromSurface === 0) return MOSS;
    if (depthFromSurface <= 2) return SOIL;
    if (clearance <= 1 && random() < 0.45) return BASALT;
    if (depthFromSurface > 5 && random() < 0.12) return BASALT;
    return STONE;
  }

  function buildLowerIsland() {
    const { top, radius, depth: thickness, yMin } = ISLANDS.lower;
    for (let x = Math.floor(-radius - 1); x <= Math.ceil(radius + 1); x += 1) {
      for (let z = Math.floor(-radius - 1); z <= Math.ceil(radius + 1); z += 1) {
        const r = Math.hypot(x, z) / radius;
        if (r > 1 + bump(x * 1.8, z * 1.8) * 0.1) continue;
        const filled = Math.max(0, 1 - r * r);
        const ridge = Math.max(0, bump(x * 0.18 + 2, z * 0.18) - 0.42) * 3.2;
        const surface = Math.round(top + bump(x * 0.62, z * 0.62) * 1.6 + ridge + r * r * 1.4);
        const drop = Math.round(thickness * Math.pow(filled, 0.6) + 1 + bump(x * 0.45 + 7, z * 0.45) * 1.6);
        const bottom = Math.max(yMin + 1, surface - Math.max(1, drop));
        for (let y = bottom; y <= surface; y += 1) {
          set(x, y, z, islandType(surface - y, y - bottom));
        }
      }
    }
    // A few low boulders on the upper face, never so tall that they wall off the view.
    for (let i = 0; i < 7; i += 1) {
      const angle = random() * Math.PI * 2;
      const distance = radius * (0.56 + random() * 0.3);
      const x = Math.round(Math.cos(angle) * distance);
      const z = Math.round(Math.sin(angle) * distance);
      if (Math.abs(x) < 4 && Math.abs(z - 3) < 4) continue;
      let y = surfaceY(x, z, 'lower');
      y += 1;
      set(x, y, z, MOSS);
    }
  }

  function buildUpperIsland() {
    const { underside, radius, depth: thickness, yMax } = ISLANDS.upper;
    for (let x = Math.floor(-radius - 1); x <= Math.ceil(radius + 1); x += 1) {
      for (let z = Math.floor(-radius - 1); z <= Math.ceil(radius + 1); z += 1) {
        const r = Math.hypot(x, z) / radius;
        if (r > 1 + bump(x * 1.9 + 3, z * 1.9) * 0.1) continue;
        const filled = Math.max(0, 1 - r * r);
        const ridge = Math.max(0, bump(x * 0.18 + 9, z * 0.18) - 0.42) * 3.2;
        const surface = Math.round(underside + bump(x * 0.6 + 5, z * 0.6) * 1.6 - ridge - r * r * 1.4);
        const rise = Math.round(thickness * Math.pow(filled, 0.6) + 1 + bump(x * 0.5 + 2, z * 0.5 + 4) * 1.6);
        const ceiling = Math.min(yMax - 1, surface + Math.max(1, rise));
        for (let y = surface; y <= ceiling; y += 1) {
          set(x, y, z, islandType(y - surface, ceiling - y));
        }
      }
    }
    // Spikes of stone reaching further up from the island's back.
    for (let i = 0; i < 9; i += 1) {
      const angle = random() * Math.PI * 2;
      const distance = random() * radius * 0.65;
      const x = Math.round(Math.cos(angle) * distance);
      const z = Math.round(Math.sin(angle) * distance);
      let y = ceilingAt(x, z);
      const height = 1 + Math.floor(random() * 2);
      for (let h = 0; h < height; h += 1) {
        y += 1;
        set(x, y, z, STONE);
      }
    }
  }

  function flattenSpawn() {
    const x0 = 0;
    const z0 = 3;
    const top = surfaceY(x0, z0, 'lower');
    for (let dx = -3; dx <= 3; dx += 1) {
      for (let dz = -3; dz <= 3; dz += 1) {
        if (dx * dx + dz * dz > 9) continue;
        const x = x0 + dx;
        const z = z0 + dz;
        // Only the headroom above the doorstep: never carve up into the inverted isle overhead.
        for (let y = top + 1; y <= Math.min(top + 4, ISLANDS.upper.underside - 3); y += 1) set(x, y, z, AIR);
        set(x, top, z, MOSS);
        set(x, top - 1, z, SOIL);
      }
    }
  }

  function generate() {
    blocks.clear();
    buildLowerIsland();
    buildUpperIsland();
    flattenSpawn();
    initial = new Map(blocks);
    rebuild();
  }

  /** The walkable surface of an island at a column: the top of the low isle, the underside of the high. */
  function surfaceY(x, z, island = 'lower') {
    if (island === 'lower') {
      for (let y = ISLANDS.lower.yMax; y >= ISLANDS.lower.yMin; y -= 1) if (solid(x, y, z)) return y;
      return ISLANDS.lower.top;
    }
    for (let y = ISLANDS.upper.yMin; y <= ISLANDS.upper.yMax; y += 1) if (solid(x, y, z)) return y;
    return ISLANDS.upper.underside;
  }

  function ceilingAt(x, z) {
    for (let y = ISLANDS.upper.yMax; y >= ISLANDS.upper.yMin; y -= 1) if (solid(x, y, z)) return y;
    return ISLANDS.upper.underside;
  }

  /** Rebuild the single world mesh: one quad for every block face that touches air. */
  function rebuild() {
    if (mesh) {
      group.remove(mesh);
      mesh.geometry.dispose();
    }
    const positions = [];
    const normals = [];
    const uvs = [];
    const colors = [];
    for (const [key, type] of blocks) {
      const x = (key & 255) - 64;
      const y = ((key >> 8) & 255) - 64;
      const z = ((key >> 16) & 255) - 64;
      const base = palette[type];
      const tint = blockTint(x, y, z);
      const quadrant = Math.abs(x * 7 + y * 11 + z * 13) & 3;
      const u0 = (quadrant % 2) * 0.5;
      const v0 = Math.floor(quadrant / 2) * 0.5;
      for (const face of FACE_DEFS) {
        const [dx, dy, dz] = face.dir;
        if (solid(x + dx, y + dy, z + dz)) continue;
        const shade = face.shade * tint;
        const r = base.r * shade;
        const g = base.g * shade;
        const b = base.b * shade;
        const c = face.corners;
        positions.push(
          x + c[0][0], y + c[0][1], z + c[0][2],
          x + c[1][0], y + c[1][1], z + c[1][2],
          x + c[2][0], y + c[2][1], z + c[2][2],
          x + c[0][0], y + c[0][1], z + c[0][2],
          x + c[2][0], y + c[2][1], z + c[2][2],
          x + c[3][0], y + c[3][1], z + c[3][2],
        );
        for (let i = 0; i < 6; i += 1) {
          normals.push(dx, dy, dz);
          colors.push(r, g, b);
        }
        uvs.push(
          u0, v0,
          u0 + 0.5, v0,
          u0 + 0.5, v0 + 0.5,
          u0, v0,
          u0 + 0.5, v0 + 0.5,
          u0, v0 + 0.5,
        );
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.computeBoundingSphere();
    mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ vertexColors: true, map: grain }));
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    group.add(mesh);
    return mesh;
  }

  /** Restore the world exactly as it was generated (used by a restart). */
  function restore() {
    blocks.clear();
    for (const [key, type] of initial) blocks.set(key, type);
    rebuild();
  }

  /**
   * Walk a ray through the voxel grid (Amanatides & Woo) and return the first solid cell it enters,
   * with the face normal for placing a block against it.
   */
  function raycast(origin, direction, maxDistance) {
    let x = Math.floor(origin.x);
    let y = Math.floor(origin.y);
    let z = Math.floor(origin.z);
    const stepX = direction.x > 0 ? 1 : direction.x < 0 ? -1 : 0;
    const stepY = direction.y > 0 ? 1 : direction.y < 0 ? -1 : 0;
    const stepZ = direction.z > 0 ? 1 : direction.z < 0 ? -1 : 0;
    const deltaX = stepX === 0 ? Infinity : Math.abs(1 / direction.x);
    const deltaY = stepY === 0 ? Infinity : Math.abs(1 / direction.y);
    const deltaZ = stepZ === 0 ? Infinity : Math.abs(1 / direction.z);
    let maxX = stepX === 0 ? Infinity : (stepX > 0 ? x + 1 - origin.x : origin.x - x) * deltaX;
    let maxY = stepY === 0 ? Infinity : (stepY > 0 ? y + 1 - origin.y : origin.y - y) * deltaY;
    let maxZ = stepZ === 0 ? Infinity : (stepZ > 0 ? z + 1 - origin.z : origin.z - z) * deltaZ;
    let normal = [0, 0, 0];
    let travelled = 0;

    for (let guard = 0; guard < 128; guard += 1) {
      const type = get(x, y, z);
      if (type !== AIR) return { x, y, z, type, nx: normal[0], ny: normal[1], nz: normal[2], distance: travelled };
      if (maxX < maxY && maxX < maxZ) {
        x += stepX;
        travelled = maxX;
        maxX += deltaX;
        normal = [-stepX, 0, 0];
      } else if (maxY < maxZ) {
        y += stepY;
        travelled = maxY;
        maxY += deltaY;
        normal = [0, -stepY, 0];
      } else {
        z += stepZ;
        travelled = maxZ;
        maxZ += deltaZ;
        normal = [0, 0, -stepZ];
      }
      if (travelled > maxDistance) break;
    }
    return null;
  }

  generate();
  return {
    group, blocks, get, set, solid, raycast, surfaceY, ceilingAt, rebuild, restore, generate,
    count: () => blocks.size,
  };
}
