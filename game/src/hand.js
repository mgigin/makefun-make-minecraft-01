// Fliprock Isles - Freebuff build 2026-11-28
// The miner's pick, drawn in its own little scene over the world so it never clips into a wall.
// It sways with the walk and swings while a block is being mined.
import * as THREE from 'three';

export function createHand() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.01, 10);
  scene.add(new THREE.AmbientLight(0xdbe8ff, 1.15));
  const key = new THREE.DirectionalLight(0xffd9a5, 1.5);
  key.position.set(-1.4, 2.2, 1.6);
  scene.add(key);
  const cool = new THREE.DirectionalLight(0x8fb8ff, 0.5);
  cool.position.set(1.5, -1.2, 0.8);
  scene.add(cool);

  const group = new THREE.Group();
  const wood = new THREE.MeshLambertMaterial({ color: 0x9c6a3f });
  const steel = new THREE.MeshLambertMaterial({ color: 0xc3ccdd });
  const wrap = new THREE.MeshLambertMaterial({ color: 0x5d3d28 });

  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.66, 0.065), wood);
  handle.position.set(0, -0.06, 0);
  group.add(handle);

  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.13, 0.08), wrap);
  grip.position.set(0, -0.28, 0);
  group.add(grip);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.085, 0.1), steel);
  head.position.set(0, 0.29, 0);
  group.add(head);
  const pickPoint = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.18, 4), steel);
  pickPoint.position.set(0.27, 0.29, 0);
  pickPoint.rotation.z = -Math.PI / 2;
  group.add(pickPoint);

  group.scale.setScalar(0.5);
  group.position.set(0.36, -0.4, -1.02);
  group.rotation.set(-0.2, -0.5, -0.55);
  scene.add(group);

  let swing = 0;
  let sway = 0;

  return {
    scene,
    camera,
    update(dt, { mining, moving, grounded }) {
      const targetSwing = mining ? 1 : 0;
      swing += (targetSwing - swing) * Math.min(1, dt * 12);
      sway += dt * (moving && grounded ? 8 : 2);
      group.rotation.x = -0.2 + Math.sin(sway) * (moving ? 0.035 : 0.012) + Math.sin(swing * Math.PI) * -0.7;
      group.rotation.z = -0.55 + Math.sin(swing * Math.PI * 1.1) * 0.22;
      group.position.y = -0.4 + Math.sin(sway * 0.9) * (moving ? 0.022 : 0.008) - swing * 0.03;
      group.position.x = 0.36 + Math.sin(sway * 0.5) * 0.006;
    },
    resize(aspect) {
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    },
  };
}
