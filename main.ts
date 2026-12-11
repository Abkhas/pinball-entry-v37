// THE ALIBI — a crime-scene pinball table. This program is the hand-in: it copies the entry's
// game/ (plain static files, no network, three.js vendored under game/vendor/) and its four
// screenshots/ beside this file to /output, then writes /output/dossier.json with the vendored
// make.fun library — the summary the judge reads.
//
//   node main.ts                     # writes /output (the grader's directory)
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # a local run
//
// It refuses, before buildDossier does, anything the scorer's caps would refuse: more than four
// screenshots or one over 256 KiB; more than 993 game files or 48 MiB of them in all.

import { existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { cpSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps (reference/gate.json).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Every file under `dir`, relative, with its size. */
function walk(dir: string, prefix = ''): { path: string; bytes: number }[] {
  const files: { path: string; bytes: number }[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
    const full = join(dir, entry.name);
    if (lstatSync(full).isDirectory()) files.push(...walk(full, rel));
    else files.push({ path: rel, bytes: lstatSync(full).size });
  }
  return files;
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const gameFiles = walk(join(out, 'game'));
const gameBytes = gameFiles.reduce((sum, f) => sum + f.bytes, 0);
const shots = existsSync(join(out, 'screenshots'))
  ? readdirSync(join(out, 'screenshots'))
      .filter((name) => !name.startsWith('.'))
      .sort()
      .map((name) => ({ name, bytes: lstatSync(join(out, 'screenshots', name)).size }))
  : [];

const refused: string[] = [];
if (!existsSync(join(out, 'game', 'index.html'))) refused.push('game/index.html is missing');
if (gameFiles.length > caps.game_max_files) {
  refused.push(`game/ holds ${gameFiles.length} files (max ${caps.game_max_files})`);
}
if (gameBytes > caps.game_max_bytes) {
  refused.push(`game/ comes to ${gameBytes} bytes (max ${caps.game_max_bytes})`);
}
if (shots.length < 3 || shots.length > caps.screenshots.max) {
  refused.push(`screenshots/ holds ${shots.length} images (3 or 4)`);
}
for (const shot of shots) {
  if (shot.bytes > caps.screenshots.max_bytes) {
    refused.push(`screenshots/${shot.name} is ${shot.bytes} bytes (max ${caps.screenshots.max_bytes})`);
  }
}

if (refused.length > 0) {
  console.error(`main.ts: no dossier.json written: ${refused.join('; ')}`);
  process.exitCode = 1;
} else {
  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
    console.log(
      `main.ts: wrote ${out}/dossier.json — game/ ${gameFiles.length} files, ${gameBytes} bytes; ` +
        `screenshots/ ${shots.length}: ${shots.map((s) => `${s.name} ${s.bytes}B`).join(', ')}`,
    );
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(`main.ts: no dossier.json written: buildDossier refuses this entry: ${err.message}`);
    process.exitCode = 1;
  }
}
