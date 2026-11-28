// Fliprock Isles - Freebuff build 2026-11-28
// The sky over the isles: a dusk gradient dome, quiet stars, drifting dust and a handful of far
// rocks that give the drop some scale. All of it is generated, none of it is loaded.
import * as THREE from 'three';

const SKY_VERTEX = `
  varying vec3 vDirection;
  void main() {
    vDirection = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAGMENT = `
  varying vec3 vDirection;
  uniform vec3 zenith;
  uniform vec3 horizon;
  uniform vec3 ember;
  void main() {
    float h = clamp(vDirection.y * 0.5 + 0.5, 0.0, 1.0);
    vec3 color = mix(horizon, zenith, pow(h, 0.9));
    float glow = pow(max(0.0, 1.0 - abs(vDirection.y + 0.05) * 2.6), 6.0);
    color += ember * glow * 0.55;
    float high = pow(max(0.0, vDirection.y), 4.0);
    color += vec3(0.09, 0.13, 0.24) * high;
    gl_FragColor = vec4(color, 1.0);
  }
`;

export function createSky(scene, random) {
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(320, 32, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        zenith: { value: new THREE.Color('#0a1030') },
        horizon: { value: new THREE.Color('#2a2340') },
        ember: { value: new THREE.Color('#c46a3a') },
      },
      vertexShader: SKY_VERTEX,
      fragmentShader: SKY_FRAGMENT,
    }),
  );
  scene.add(dome);

  // Stars: a few hundred points on the inside of the dome, brighter near the zenith.
  const count = 640;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const theta = random() * Math.PI * 2;
    const phi = Math.acos(random() * 0.92 + 0.06);
    const radius = 280;
    positions[i * 3] = Math.sin(phi) * Math.cos(theta) * radius;
    positions[i * 3 + 1] = Math.cos(phi) * radius;
    positions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * radius;
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const stars = new THREE.Points(
    starGeometry,
    new THREE.PointsMaterial({ color: 0xdfe9ff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.85 }),
  );
  scene.add(stars);

  // Dust and far rocklets, so the empty air reads as depth rather than a flat fog.
  const dustPositions = new Float32Array(260 * 3);
  for (let i = 0; i < 260; i += 1) {
    dustPositions[i * 3] = (random() - 0.5) * 120;
    dustPositions[i * 3 + 1] = -16 + random() * 70;
    dustPositions[i * 3 + 2] = (random() - 0.5) * 120;
  }
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dust = new THREE.Points(
    dustGeometry,
    new THREE.PointsMaterial({ color: 0xffd9a8, size: 0.09, transparent: true, opacity: 0.55, depthWrite: false }),
  );
  scene.add(dust);

  const rockMaterial = new THREE.MeshLambertMaterial({ color: 0x2c3042 });
  const farRocks = new THREE.Group();
  for (let i = 0; i < 5; i += 1) {
    const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2 + random() * 2.6, 0), rockMaterial);
    const angle = random() * Math.PI * 2;
    const distance = 62 + random() * 55;
    rock.position.set(Math.cos(angle) * distance, -8 + random() * 48, Math.sin(angle) * distance);
    rock.rotation.set(random() * 3, random() * 3, random() * 3);
    farRocks.add(rock);
  }
  scene.add(farRocks);

  // One pale ringed world far out, to give the drop a horizon to read against.
  const planet = new THREE.Mesh(
    new THREE.SphereGeometry(18, 32, 24),
    new THREE.MeshBasicMaterial({ color: 0xe2cfae, fog: false }),
  );
  planet.position.set(-155, 112, -215);
  scene.add(planet);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(27, 1.5, 2, 72),
    new THREE.MeshBasicMaterial({ color: 0xbda582, fog: false, transparent: true, opacity: 0.5 }),
  );
  ring.position.copy(planet.position);
  ring.rotation.set(1.15, 0.35, 0.2);
  scene.add(ring);

  return {
    dome,
    update(dt, elapsed) {
      stars.rotation.y = elapsed * 0.004;
      dust.rotation.y = elapsed * 0.008;
      farRocks.rotation.y = elapsed * 0.002;
    },
  };
}
