// Fliprock Isles - Freebuff build 2026-11-28
// A seeded random generator (mulberry32) so the isles, the shards and the ore all fall the same
// way every visit, plus the small helper the rest of the game shares.
export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/** Smooth 2D noise from a few seeded sine waves: organic island edges without any tables. */
export function createBump(random) {
  const p = [random() * Math.PI * 2, random() * Math.PI * 2, random() * Math.PI * 2];
  return function bump(x, z) {
    return (
      Math.sin(x * 0.32 + p[0]) * Math.cos(z * 0.27 + p[1]) * 0.62 +
      Math.sin((x + z * 0.7) * 0.16 + p[2]) * 0.38
    );
  };
}
