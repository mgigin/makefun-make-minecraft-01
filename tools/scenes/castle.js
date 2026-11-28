// Fliprock Isles - Freebuff build 2026-11-28
// Scene 3: the Sunmoss Keep seen from beyond the isle's rim, the inverted isle hanging above it
// and the shards still burning over the towers.
const game = window.__fliprock;
game.start();

const { castle, shards, hud, run } = game;
run.shards = 6;
run.hearts = 3;
hud.setShards(6, 12);
hud.setHearts(3);
hud.setGravity(1);

const spots = [
  { x: castle.center.x + 4.5, y: castle.baseY + 7.6, z: castle.center.z + 4.5 },
  { x: castle.center.x - 4.5, y: castle.baseY + 9.2, z: castle.center.z - 2.5 },
  { x: castle.center.x + 1.5, y: castle.baseY + 4.4, z: castle.center.z + 7.5 },
];
for (let i = 0; i < spots.length; i += 1) {
  const shard = shards.shards[i];
  shard.baseY = spots[i].y;
  shard.mesh.position.set(spots[i].x, spots[i].y, spots[i].z);
  shard.glow.position.set(spots[i].x, spots[i].y, spots[i].z);
  shard.mesh.visible = true;
  shard.glow.visible = true;
}

game.inspect(
  13,
  castle.baseY + 5,
  18,
  castle.center.x,
  castle.baseY + 7,
  castle.center.z,
);
game.tick(0.7);
JSON.stringify({ baseY: castle.baseY, mode: game.run.mode });
