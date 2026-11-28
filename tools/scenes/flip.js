// Fliprock Isles - Freebuff build 2026-11-28
// Scene 2: gravity inverted, standing under the high isle, one shard hanging in the dark.
const game = window.__fliprock;
game.start();
game.hud.setGravity(-1);
game.hud.setShards(5, 12);
game.run.shards = 5;
game.run.hearts = 3;
game.hud.setHearts(3);

const upperShards = game.shards.shards.filter((shard, index) => index >= 6).map((shard) => shard.mesh.position);
const target = upperShards[0];
const px = target.x + 3.5;
const pz = target.z + 3.5;
game.player.spawn(px, pz, 'upper', -1);
const state = game.player.state;
state.yaw = Math.atan2(-(target.x - px), -(target.z - pz));
const eyeY = state.pos.y - 0.64;
const dx = target.x - px;
const dy = target.y - eyeY;
const dz = target.z - pz;
state.pitch = Math.asin(dy / Math.hypot(dx, dy, dz));

// A short column of blocks placed against the ceiling, to show building upside down.
game.world.set(Math.round(px) + 1, 15, Math.round(pz), 4);
game.world.set(Math.round(px) + 1, 14, Math.round(pz), 3);
game.world.rebuild();

game.hud.toast('Gravity inverted — the sky is a floor', 'cyan');
game.hud.setHotbar(game.run.inventory, game.run.slot);
JSON.stringify(game.tick(0.25));
