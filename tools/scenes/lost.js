// Fliprock Isles - Freebuff build 2026-11-28
// Scene 4: the loss screen, with the isles dimmed behind it and a real run's numbers.
const game = window.__fliprock;
game.start();
const state = game.player.state;
state.pos.set(7, -6, 9);
state.vel.set(0, 0, 0);
state.pitch = 0.42;
state.yaw = Math.PI * 0.72;
state.flips = 7;

game.run.time = 252;
game.run.shards = 7;
game.run.hearts = 0;
game.run.mined = 63;
game.run.placed = 38;
game.hud.setShards(7, 12);
game.hud.setHearts(0);
game.hud.setGravity(1);

game.tick(0.05);
game.endGame(false);
game.tick(0.05);
'ok';
