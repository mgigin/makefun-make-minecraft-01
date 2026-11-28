// Fliprock Isles - Freebuff build 2026-11-28
// Scene 2: first-person gameplay on the low isle, the Sunmoss Keep lit ahead, the inverted isle
// overhead and a few Sky Shards burning between them.
const game = window.__fliprock;
game.start();

const { player, shards, hud, run } = game;
const state = player.state;

// Stand at the south of the isle, on the axis of the gate, looking up the approach.
player.spawn(7, 12, 'lower', 1);
state.yaw = Math.atan2(-(game.castle.center.x - state.pos.x), -(game.castle.center.z - state.pos.z));
state.pitch = 0.14;

run.shards = 5;
run.hearts = 3;
hud.setShards(5, 12);
hud.setHearts(3);
hud.setGravity(1);
hud.setHotbar(run.inventory, run.slot);
document.getElementById('toast').style.display = 'none';

// Three shards hang where the shot can see them: two over the low isle, one by the keep.
const spots = [
  { x: 5.5, y: 9.5, z: 7.5 },
  { x: -5.5, y: 8.8, z: 6.5 },
  { x: 5.5, y: 12.4, z: 12.5 },
];
for (let i = 0; i < spots.length; i += 1) {
  const shard = shards.shards[i];
  const spot = spots[i];
  shard.baseY = spot.y;
  shard.mesh.position.set(spot.x, spot.y, spot.z);
  shard.glow.position.set(spot.x, spot.y, spot.z);
  shard.mesh.visible = true;
  shard.glow.visible = true;
}

JSON.stringify(game.tick(0.6));
