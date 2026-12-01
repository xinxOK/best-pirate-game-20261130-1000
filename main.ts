// Tide of the Black Gull, handed in (Node 22, standard library only).
// The game is this directory's game/ folder, plain static files a desktop
// browser loads offline; this program copies game/ and screenshots/ beside
// this file to /output and writes /output/dossier.json, the summary the
// judge reads, with the vendored make.fun library.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files in all).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Every plain refusal this entry would draw, one line each, found by walking. */
function findRefusals(): string[] {
  const found: string[] = [];
  const walk = (dir: string, rel: string): { entries: number; bytes: number } => {
    let entries = 0;
    let bytes = 0;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      entries += 1;
      const full = join(dir, entry.name);
      if (!entry.isFile() && !entry.isDirectory()) {
        found.push(`dossier: game/${path} is a symbolic link or special file`);
        continue;
      }
      if (entry.isDirectory()) {
        const sub = walk(full, path);
        entries += sub.entries;
        bytes += sub.bytes;
      } else {
        bytes += lstatSync(full).size;
        if (Buffer.byteLength(path) > 1000) found.push(`dossier cap: game/${path} is over 1000 bytes`);
      }
    }
    return { entries, bytes };
  };
  const gameDir = join(out, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) found.push('dossier: game/index.html is missing');
  const total = walk(gameDir, '');
  if (total.entries > 993) found.push(`dossier cap: game/ has ${total.entries} files and directories (max 993)`);
  if (total.bytes > 50331648) found.push(`dossier cap: game/ is ${total.bytes} bytes (max 50331648)`);
  const shotsDir = join(out, 'screenshots');
  const shots = existsSync(shotsDir)
    ? readdirSync(shotsDir, { withFileTypes: true }).filter((e) => e.isFile() && !e.name.startsWith('.')).map((e) => e.name).sort()
    : [];
  if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
  if (shots.length > Math.min(4, DOSSIER_MAX_IMAGES)) found.push(`dossier cap: screenshots/ has ${shots.length} files (max 4)`);
  for (const name of shots) {
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) found.push(`dossier: screenshots/${name} has a bad name`);
    if (lstatSync(join(shotsDir, name)).size > Math.min(262144, DOSSIER_MAX_BYTES)) {
      found.push(`dossier cap: screenshots/${name} is over 256 KiB`);
    }
  }
  return found;
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const found = findRefusals();
  console.error('main.ts: no dossier.json written: buildDossier refuses this entry:');
  for (const line of found) console.error(`  ${line}`);
  console.error(`(buildDossier stopped at the first it met: ${err.message})`);
  process.exitCode = 1;
}
