// Fliprock Isles - Freebuff build 2026-11-28
// Scene 3: a built pier of ridgestone and duskrock running out over the void, both isles in view.
const game = window.__fliprock;
game.start();
game.hud.setShards(4, 12);
game.run.shards = 4;
game.hud.setHearts(2);
game.run.hearts = 2;

const world = game.world;
for (let z = 8; z <= 18; z += 1) {
  for (let x = 0; x <= 2; x += 1) world.set(x, 3, z, x === 2 ? 4 : 3);
}
for (let z = 8; z <= 10; z += 1) {
  for (let y = world.surfaceY(1, z, 'lower') + 1; y < 3; y += 1) world.set(1, y, z, 4);
}
world.set(2, 4, 18, 1);
world.set(2, 5, 18, 1);
world.rebuild();

const state = game.player.state;
state.g = 1;
state.pos.set(1.5, 3 + 1 + 0.86, 16.5);
state.vel.set(0, 0, 0);
state.grounded = true;
state.yaw = 0;
state.pitch = 0.18;
game.hud.setGravity(1);
game.hud.setHotbar(game.run.inventory, game.run.slot);
JSON.stringify(game.tick(0.25));
