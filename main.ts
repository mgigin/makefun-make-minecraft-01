// Fliprock Isles - Freebuff build 2026-11-28
// Fliprock Isles — the hand-in program (Node 22+, standard library only).
//
// The game itself is the static folder game/ (index.html, src/*.js and the vendored three.js build);
// it runs offline in desktop Chrome. This program copies game/ and screenshots/ beside itself into
// /output (or $MAKEFUN_OUTPUT_DIR outside the grader) and writes /output/dossier.json, the summary
// the judge reads, using make.fun's vendored library. The library is unchanged: the gate rebuilds
// the dossier with its own copy and compares the two files byte for byte.
//
// Local build:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally: node serve.ts   (http://localhost:8080)

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repository = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const gameSource = join(repository, 'game');
const shotSource = join(repository, 'screenshots');

// The scorer's caps, copied from the bounty: the dossier text, the screenshot count and size, and
// the game's entry/byte/path limits. They also make this program refuse an entry the gate would.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outputDir, { recursive: true });
cpSync(gameSource, join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(shotSource)) {
  cpSync(shotSource, join(outputDir, 'screenshots'), { recursive: true });
}

const dossier = buildDossier(outputDir, caps);
writeFileSync(join(outputDir, 'dossier.json'), dossier);

// A short receipt in the grader's log, and a check that what was copied is what we meant to hand in.
function walk(dir: string): string[] {
  const found: string[] = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    found.push(...(statSync(path).isDirectory() ? walk(path) : [path]));
  }
  return found;
}

const gameFiles = walk(join(outputDir, 'game'));
const shots = walk(join(outputDir, 'screenshots'));
const gameBytes = gameFiles.reduce((total, path) => total + statSync(path).size, 0);
const biggest = gameFiles.reduce(
  (best, path) => Math.max(best, statSync(path).size),
  0,
);

console.log(`Fliprock Isles handed in: ${gameFiles.length} game files (${gameBytes} bytes, largest ${biggest})`);
console.log(`Screenshots: ${shots.length} (${shots.map((path) => relative(outputDir, path)).sort().join(', ')})`);
console.log(`Dossier: ${Buffer.byteLength(dossier)} bytes`);
