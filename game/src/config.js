// Fliprock Isles - Freebuff build 2026-11-28
// Fliprock Isles: every number that shapes the two islands, the miner and the fall, in one place.
// One block is one unit; the world is measured in blocks.

export const WORLD = { minX: -26, maxX: 26, minY: -16, maxY: 34, minZ: -26, maxZ: 26 };

/** The two islands: the low one is upright, the high one hangs inverted above it. */
export const ISLANDS = {
  lower: { top: 0, radius: 14.5, depth: 10.5, yMin: -16, yMax: 7 },
  upper: { underside: 17, radius: 13.5, depth: 9.5, yMin: 9, yMax: 33 },
};

export const AIR = 0;
export const MOSS = 1;
export const SOIL = 2;
export const STONE = 3;
export const BASALT = 4;

/** Each block kind: its label, its base colour and the little face brightness it takes. */
export const BLOCKS = [
  { name: 'Air', color: null, swatch: 'transparent' },
  { name: 'Sunmoss', color: '#7d9c66', swatch: '#7d9c66' },
  { name: 'Loam', color: '#6a4b34', swatch: '#6a4b34' },
  { name: 'Ridgestone', color: '#7b8697', swatch: '#7b8697' },
  { name: 'Duskrock', color: '#454d61', swatch: '#454d61' },
];

export const HOTBAR = [MOSS, SOIL, STONE, BASALT];
export const START_INVENTORY = { [MOSS]: 10, [SOIL]: 22, [STONE]: 18, [BASALT]: 8 };

export const PLAYER = {
  width: 0.64,
  height: 1.72,
  speed: 5.6,
  jump: 8.6,
  gravity: 24,
  reach: 6.5,
  eye: 1.5,
  coyote: 0.1,
  sensitivity: 0.0022,
};

export const SHARD_COUNT = 12;
export const SHARDS_PER_ISLAND = SHARD_COUNT / 2;
export const MAX_HEARTS = 3;
export const VOID = { belowY: -24, aboveY: 42 };

export const SEED = 90210;
