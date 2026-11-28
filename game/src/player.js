// Fliprock Isles - Freebuff build 2026-11-28
// The miner's body and eyes: an axis-aligned box walking on voxels, a camera that rolls a half
// turn when gravity is inverted, and the aim ray the pick uses.
import * as THREE from 'three';
import { PLAYER } from './config.js';
import { clamp } from './random.js';

// A jump pressed this long before the feet touch down is still honoured on landing. Short enough
// that it never feels like the game jumps for you, long enough to forgive a frame of timing.
const JUMP_BUFFER = 0.12;

export function createPlayer(world) {
  const half = PLAYER.height / 2;
  const eyeOffset = PLAYER.eye - half;
  const state = {
    pos: new THREE.Vector3(0.5, 2, 3.5),
    vel: new THREE.Vector3(),
    g: 1,
    yaw: Math.PI * 0.08,
    pitch: -0.1,
    grounded: false,
    coyote: 0,
    jumpBuffer: 0,
    roll: 0,
    walk: 0,
    bob: 0,
    flips: 0,
  };
  const forward = new THREE.Vector3();

  function collides(x, y, z) {
    const x0 = Math.floor(x - PLAYER.width / 2);
    const x1 = Math.floor(x + PLAYER.width / 2 - 1e-5);
    const y0 = Math.floor(y - half);
    const y1 = Math.floor(y + half - 1e-5);
    const z0 = Math.floor(z - PLAYER.width / 2);
    const z1 = Math.floor(z + PLAYER.width / 2 - 1e-5);
    for (let cy = y0; cy <= y1; cy += 1) {
      for (let cx = x0; cx <= x1; cx += 1) {
        for (let cz = z0; cz <= z1; cz += 1) if (world.solid(cx, cy, cz)) return true;
      }
    }
    return false;
  }

  /** Put the miner on an island, standing on its surface with gravity already in place. */
  function spawn(x = 0.5, z = 3.5, island = 'lower', g = 1) {
    const surface = world.surfaceY(Math.round(x), Math.round(z), island);
    // surfaceY names the solid cell; its walkable top is one above it (and its underside is its base).
    const feet = island === 'lower' ? surface + 1.02 : surface - 0.02;
    state.g = g;
    state.pos.set(x, feet + g * half, z);
    state.vel.set(0, 0, 0);
    state.grounded = true;
    state.coyote = PLAYER.coyote;
    state.jumpBuffer = 0;
    state.roll = g > 0 ? 0 : Math.PI;
    state.bob = 0;
  }

  function look(dx, dy) {
    state.yaw -= dx * PLAYER.sensitivity;
    state.pitch = clamp(state.pitch - dy * PLAYER.sensitivity, -1.45, 1.45);
  }

  function flip() {
    state.g *= -1;
    state.vel.y = 0;
    state.grounded = false;
    state.flips += 1;
  }

  function moveHorizontal(amount, axis) {
    if (Math.abs(amount) < 1e-6) return;
    const nx = state.pos.x + (axis === 'x' ? amount : 0);
    const nz = state.pos.z + (axis === 'z' ? amount : 0);
    if (!collides(nx, state.pos.y, nz)) {
      state.pos.x = nx;
      state.pos.z = nz;
      return;
    }
    // A one-block lip is climbed without a jump: try raising the body opposite gravity.
    if (state.grounded || state.coyote > 0) {
      const liftedY = state.pos.y - state.g * 1.02;
      if (!collides(nx, liftedY, nz)) {
        state.pos.set(nx, liftedY, nz);
        return;
      }
    }
    state.vel[axis] = 0;
  }

  /** One simulation step; returns what happened for the game's sounds and dust. */
  function update(dt, controls) {
    const events = { jumped: false, landed: false };
    const sin = Math.sin(state.yaw);
    const cos = Math.cos(state.yaw);
    let wx = -sin * controls.forward + cos * controls.strafe;
    let wz = -cos * controls.forward - sin * controls.strafe;
    const length = Math.hypot(wx, wz);
    if (length > 1) {
      wx /= length;
      wz /= length;
    }
    const blend = Math.min(1, dt * 15);
    state.vel.x += (wx * PLAYER.speed - state.vel.x) * blend;
    state.vel.z += (wz * PLAYER.speed - state.vel.z) * blend;

    // Only a fresh press feeds the buffer; holding Space never re-arms it, so no bunnyhop.
    state.jumpBuffer = controls.jump ? JUMP_BUFFER : Math.max(0, state.jumpBuffer - dt);
    if (state.jumpBuffer > 0 && (state.grounded || state.coyote > 0)) {
      state.vel.y = state.g * PLAYER.jump;
      state.grounded = false;
      state.coyote = 0;
      state.jumpBuffer = 0;
      events.jumped = true;
    }

    state.vel.y -= state.g * PLAYER.gravity * dt;
    state.vel.y = clamp(state.vel.y, -36, 36);

    const wasGrounded = state.grounded;
    state.grounded = false;
    moveHorizontal(state.vel.x * dt, 'x');
    moveHorizontal(state.vel.z * dt, 'z');

    // Vertical movement is sub-stepped, so a long fall can never tunnel through a one-block floor.
    const dy = state.vel.y * dt;
    const steps = Math.max(1, Math.ceil(Math.abs(dy) / 0.35));
    const stepDy = dy / steps;
    for (let i = 0; i < steps; i += 1) {
      const ny = state.pos.y + stepDy;
      if (!collides(state.pos.x, ny, state.pos.z)) {
        state.pos.y = ny;
        continue;
      }
      if (state.vel.y * state.g < 0) {
        state.grounded = true;
        state.coyote = PLAYER.coyote;
        if (!wasGrounded && Math.abs(state.vel.y) > 5.5) events.landed = true;
      }
      state.vel.y = 0;
      break;
    }

    const speed = Math.hypot(state.vel.x, state.vel.z);
    state.walk += dt * (state.grounded ? speed * 1.9 : 0);
    state.bob = state.grounded ? Math.sin(state.walk * 2) * 0.035 * Math.min(1, speed / 3) : 0;
    return events;
  }

  function eye(out = new THREE.Vector3()) {
    return out.set(state.pos.x, state.pos.y + state.g * eyeOffset + state.g * state.bob, state.pos.z);
  }

  function aim(out = new THREE.Vector3()) {
    const cp = Math.cos(state.pitch);
    return out.set(-Math.sin(state.yaw) * cp, Math.sin(state.pitch), -Math.cos(state.yaw) * cp).normalize();
  }

  function updateCamera(camera, dt) {
    eye(camera.position);
    aim(forward);
    camera.up.set(0, 1, 0);
    camera.lookAt(
      camera.position.x + forward.x,
      camera.position.y + forward.y,
      camera.position.z + forward.z,
    );
  }

  function intersectsBlock(x, y, z) {
    return (
      x + 1 > state.pos.x - PLAYER.width / 2 && x < state.pos.x + PLAYER.width / 2 &&
      y + 1 > state.pos.y - half && y < state.pos.y + half &&
      z + 1 > state.pos.z - PLAYER.width / 2 && z < state.pos.z + PLAYER.width / 2
    );
  }

  const feetY = () => state.pos.y - state.g * half;

  spawn();
  return { state, spawn, look, flip, update, updateCamera, eye, aim, intersectsBlock, feetY, collides };
}
