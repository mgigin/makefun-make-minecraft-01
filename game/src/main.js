// Fliprock Isles - Freebuff build 2026-11-28
// Boot, the run's state machine and the one loop: title showreel, play, pause, win and loss. The
// voxel world, the miner, the shards, the sky and the HUD are separate modules behind this file.
import * as THREE from 'three';
import {
  AIR, BASALT, BLOCKS, HOTBAR, MAX_HEARTS, MOSS, PLAYER, SEED, SOIL, STONE, VOID, WORLD,
} from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { createCastle } from './castle.js';
import { createPlayer } from './player.js';
import { createShards } from './shards.js';
import { createSky } from './sky.js';
import { createDecor } from './decor.js';
import { createHand } from './hand.js';
import { createHud } from './hud.js';
import { createInput } from './input.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x121a2e, 0.0085);
const camera = new THREE.PerspectiveCamera(74, window.innerWidth / window.innerHeight, 0.08, 800);

scene.add(new THREE.HemisphereLight(0xb6d1ff, 0x5a4636, 0.55));
const sun = new THREE.DirectionalLight(0xffd9a8, 1.35);
sun.position.set(22, 44, 30);
scene.add(sun);
const fill = new THREE.DirectionalLight(0x8fb2ff, 0.55);
fill.position.set(-26, 16, -20);
scene.add(fill);
const under = new THREE.DirectionalLight(0xffb877, 0.4);
under.position.set(-4, -40, 10);
scene.add(under);
scene.add(new THREE.AmbientLight(0xc2ccdd, 0.75));

const sky = createSky(scene, createRandom(SEED + 13));
const world = createWorld(SEED);
scene.add(world.group);
const castle = createCastle(world, scene);
const decor = createDecor(world, SEED);
scene.add(decor.group);
const shards = createShards(scene, world, SEED);
const player = createPlayer(world);
const hand = createHand();
const hud = createHud();
const input = createInput(canvas);

const highlight = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(1.006, 1.006, 1.006)),
  new THREE.LineBasicMaterial({ color: 0xffd890, transparent: true, opacity: 0.9 }),
);
highlight.visible = false;
scene.add(highlight);

const titleScreen = document.getElementById('title-screen');
const pauseScreen = document.getElementById('pause-screen');
const startButton = document.getElementById('start-button');
const pauseButton = document.getElementById('pause-button');

const run = {
  mode: 'title',
  hearts: MAX_HEARTS,
  inventory: { [MOSS]: 0, [SOIL]: 0, [STONE]: 0, [BASALT]: 0 },
  slot: 0,
  time: 0,
  mined: 0,
  placed: 0,
  shards: 0,
  mineCd: 0,
  placeCd: 0,
  flipCd: 0,
};

const tmpEye = new THREE.Vector3();
const tmpAim = new THREE.Vector3();

function render() {
  renderer.render(scene, camera);
  if (run.mode === 'play' || run.mode === 'paused') {
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(hand.scene, hand.camera);
    renderer.autoClear = true;
  }
}

function syncHud() {
  hud.setShards(run.shards, shards.total, true);
  hud.setHearts(run.hearts);
  hud.setGravity(player.state.g);
  hud.setHotbar(run.inventory, run.slot);
}

function resetRun() {
  world.restore();
  castle.apply();
  shards.reset();
  run.hearts = MAX_HEARTS;
  run.inventory = { [MOSS]: 10, [SOIL]: 22, [STONE]: 18, [BASALT]: 8 };
  run.slot = 0;
  run.time = 0;
  run.mined = 0;
  run.placed = 0;
  run.shards = 0;
  run.mineCd = 0;
  run.placeCd = 0;
  run.flipCd = 0;
  player.spawn(0.5, 3.5, 'lower', 1);
  highlight.visible = false;
  syncHud();
}

function start() {
  sfx.unlock();
  resetRun();
  titleScreen.classList.add('hidden');
  hud.hideEnd();
  pauseScreen.classList.add('hidden');
  hud.setVisible(true);
  run.mode = 'play';
  input.requestLock();
  hud.toast('Gather the twelve Sky Shards', 'gold');
}

function restart() {
  resetRun();
  hud.hideEnd();
  pauseScreen.classList.add('hidden');
  hud.setVisible(true);
  run.mode = 'play';
  input.requestLock();
  hud.toast('The isles reset — twelve shards remain', 'gold');
}

function endGame(win) {
  run.mode = win ? 'won' : 'lost';
  highlight.visible = false;
  input.exitLock();
  if (win) sfx.win();
  else sfx.lose();
  hud.showEnd(win, {
    shards: run.shards,
    total: shards.total,
    hearts: run.hearts,
    time: run.time,
    flips: player.state.flips,
    mined: run.mined,
    placed: run.placed,
  });
}

function loseHeart() {
  run.hearts -= 1;
  hud.setHearts(run.hearts);
  hud.flashDamage();
  sfx.hurt();
  if (run.hearts <= 0) {
    endGame(false);
    return;
  }
  hud.toast(`The void took a heart — ${run.hearts} left`, 'danger');
  player.spawn(0.5, 3.5, player.state.g > 0 ? 'lower' : 'upper', player.state.g);
}

function breakBlock(hit) {
  if (hit.type === AIR) return;
  world.set(hit.x, hit.y, hit.z, AIR);
  world.rebuild();
  if (run.inventory[hit.type] !== undefined) {
    run.inventory[hit.type] = Math.min(99, run.inventory[hit.type] + 1);
  }
  run.mined += 1;
  run.mineCd = 0.2;
  sfx.broken();
  hud.setHotbar(run.inventory, run.slot);
}

function placeBlock(hit) {
  const type = HOTBAR[run.slot];
  if ((run.inventory[type] ?? 0) <= 0) {
    hud.toast(`No ${BLOCKS[type].name} left — mine some`, 'warn');
    run.placeCd = 0.5;
    return;
  }
  const x = hit.x + hit.nx;
  const y = hit.y + hit.ny;
  const z = hit.z + hit.nz;
  if (x < WORLD.minX || x > WORLD.maxX || y < WORLD.minY || y > WORLD.maxY || z < WORLD.minZ || z > WORLD.maxZ) return;
  if (world.get(x, y, z) !== AIR) return;
  if (player.intersectsBlock(x, y, z)) return;
  world.set(x, y, z, type);
  world.rebuild();
  run.inventory[type] -= 1;
  run.placed += 1;
  run.placeCd = 0.22;
  sfx.place();
  hud.setHotbar(run.inventory, run.slot);
  highlight.visible = false;
}

function updatePlay(dt, elapsed) {
  run.time += dt;
  run.mineCd = Math.max(0, run.mineCd - dt);
  run.placeCd = Math.max(0, run.placeCd - dt);
  run.flipCd = Math.max(0, run.flipCd - dt);

  const mouse = input.takeMouse();
  player.look(mouse.x, mouse.y);

  if (input.pressed('KeyR')) {
    restart();
    return;
  }
  if (input.pressed('KeyM')) {
    sfx.unlock();
    const muted = sfx.toggleMute();
    hud.toast(muted ? 'Sound muted' : 'Sound on', 'plain');
  }
  if (input.pressed('KeyG') && run.flipCd <= 0) {
    player.flip();
    run.flipCd = 0.4;
    sfx.flip();
    hud.setGravity(player.state.g);
    hud.toast(
      player.state.g < 0 ? 'Gravity inverted — fall to the isle above' : 'Gravity restored — fall back down',
      player.state.g < 0 ? 'cyan' : 'gold',
    );
  }

  const chosen = input.takeSlot();
  if (chosen >= 0 && chosen < HOTBAR.length) {
    run.slot = chosen;
    hud.setHotbar(run.inventory, run.slot);
  }

  const forward = (input.isDown('KeyW') ? 1 : 0) - (input.isDown('KeyS') ? 1 : 0);
  const strafe = (input.isDown('KeyD') ? 1 : 0) - (input.isDown('KeyA') ? 1 : 0);
  const events = player.update(dt, { forward, strafe, jump: input.pressed('Space') });
  if (events.jumped) sfx.jump();
  if (events.landed) sfx.land();

  player.eye(tmpEye);
  player.aim(tmpAim);
  const hit = world.raycast(tmpEye, tmpAim, PLAYER.reach);

  if (hit && hit.distance <= PLAYER.reach) {
    highlight.position.set(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5);
    highlight.visible = true;
  } else {
    highlight.visible = false;
  }

  if (input.mine && run.mineCd <= 0 && hit && hit.distance <= PLAYER.reach) breakBlock(hit);
  if (input.place && run.placeCd <= 0 && hit && hit.distance <= PLAYER.reach) placeBlock(hit);

  const before = shards.collected;
  shards.update(dt, elapsed, player.state.pos);
  if (shards.collected > before) {
    run.shards = shards.collected;
    hud.setShards(run.shards, shards.total);
    sfx.shard();
    hud.toast(`Sky Shard ${run.shards} / ${shards.total}`, 'cyan');
    if (run.shards >= shards.total) {
      endGame(true);
      return;
    }
  }

  if (player.state.pos.y < VOID.belowY || player.state.pos.y > VOID.aboveY) {
    loseHeart();
    if (run.mode !== 'play') return;
  }

  player.updateCamera(camera, dt);
}

function titleCamera(elapsed) {
  const angle = elapsed * 0.09;
  camera.position.set(Math.cos(angle) * 48, 17 + Math.sin(elapsed * 0.8) * 4, Math.sin(angle) * 48);
  camera.up.set(0, 1, 0);
  camera.lookAt(-15, 12, 0);
}

startButton.addEventListener('click', start);
// A click on the canvas while playing without a locked pointer (a lost lock, a refused request)
// simply asks for it again, so the mouse never stays dead.
canvas.addEventListener('click', () => {
  if (run.mode === 'play' && !input.locked) input.requestLock();
});
document.getElementById('end-button').addEventListener('click', restart);
pauseButton.addEventListener('click', () => {
  sfx.unlock();
  input.requestLock();
});

document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === canvas;
  if (locked) {
    if (run.mode === 'paused') {
      run.mode = 'play';
      pauseScreen.classList.add('hidden');
    }
  } else if (run.mode === 'play') {
    run.mode = 'paused';
    pauseScreen.classList.remove('hidden');
  }
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  hand.resize(camera.aspect);
  renderer.setSize(window.innerWidth, window.innerHeight);
});

resetRun();
hud.setVisible(false);

let last = performance.now();
let elapsed = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  elapsed += dt;
  sky.update(dt, elapsed);

  if (run.mode === 'play') {
    updatePlay(dt, elapsed);
  } else if (run.mode === 'title' || run.mode === 'won' || run.mode === 'lost') {
    titleCamera(elapsed);
    shards.update(dt, elapsed);
  } else {
    shards.update(dt, elapsed);
  }

  if (input.pressed('KeyR') && run.mode !== 'title' && run.mode !== 'play') restart();

  hand.update(dt, {
    mining: input.mine,
    moving: Math.hypot(player.state.vel.x, player.state.vel.z) > 0.4,
    grounded: player.state.grounded,
  });
  render();
  window.__fliprockReady = true;
  window.__fliprockFrames = (window.__fliprockFrames ?? 0) + 1;
  input.endFrame();
}

// A small handle for the maker's own screenshots and the browser console: `tick(seconds)` advances
// the real rules at a fixed step even when the page is not the focused tab.
window.__fliprock = {
  player, world, castle, shards, run, camera, scene, renderer, start, restart, endGame, hud,
  tick(seconds = 1 / 60) {
    const dt = 1 / 60;
    const steps = Math.max(1, Math.min(1800, Math.round(seconds / dt)));
    for (let i = 0; i < steps; i += 1) {
      elapsed += dt;
      sky.update(dt, elapsed);
      if (run.mode === 'play') updatePlay(dt, elapsed);
      else shards.update(dt, elapsed);
      input.endFrame();
    }
    hand.update(1 / 60, { mining: input.mine, moving: false, grounded: player.state.grounded });
    render();
    return { mode: run.mode, time: run.time, pos: player.state.pos.toArray(), gravity: player.state.g };
  },
  inspect(x, y, z, tx, ty, tz) {
    run.mode = 'inspect';
    hud.setVisible(false);
    highlight.visible = false;
    camera.up.set(0, 1, 0);
    camera.position.set(x, y, z);
    camera.lookAt(tx, ty, tz);
    render();
  },
  mineAim() {
    player.eye(tmpEye);
    player.aim(tmpAim);
    const hit = world.raycast(tmpEye, tmpAim, PLAYER.reach);
    if (hit && hit.distance <= PLAYER.reach) breakBlock(hit);
    return hit ? { x: hit.x, y: hit.y, z: hit.z, type: hit.type } : null;
  },
  placeAim() {
    player.eye(tmpEye);
    player.aim(tmpAim);
    const hit = world.raycast(tmpEye, tmpAim, PLAYER.reach);
    if (hit && hit.distance <= PLAYER.reach) placeBlock(hit);
    return hit ? { x: hit.x, y: hit.y, z: hit.z } : null;
  },
};

requestAnimationFrame(frame);
