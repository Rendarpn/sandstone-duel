// main.ts — SANDSTONE DUEL's hand-in program (Node 22, standard library only).
// It copies this repository's game/ and screenshots/ to /output and writes
// /output/dossier.json with the vendored make.fun library, exactly as the
// kit's starter does. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for
// /output:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps: only text_max_bytes shapes the dossier bytes; the
// rest refuse an entry the scorer would refuse anyway.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(listRefusals(out));
  process.exitCode = 1;
}

// A short plain-language list of everything that would keep buildDossier
// from accepting this entry, so a local run shows all of it at once.
function listRefusals(dir: string): string {
  const lines: string[] = [];
  const gameDir = join(dir, 'game');
  const countTree = (path: string): { files: number; bytes: number } => {
    let files = 0;
    let bytes = 0;
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      const full = join(path, entry.name);
      if (entry.isDirectory()) {
        const sub = countTree(full);
        files += sub.files + 1;
        bytes += sub.bytes;
      } else if (entry.isFile()) {
        files++;
        bytes += lstatSync(full).size;
      } else {
        lines.push(`dossier: game/${entry.name} is not a plain file`);
      }
    }
    return { files, bytes };
  };
  if (!existsSync(gameDir)) {
    lines.push('dossier: game/ is missing');
  } else {
    const total = countTree(gameDir);
    if (total.files > 993) lines.push(`dossier cap: game/ has ${total.files} files and directories (max 993)`);
    if (total.bytes > 50331648) lines.push(`dossier cap: game/ is ${total.bytes} bytes (max 50331648)`);
    const indexPath = join(gameDir, 'index.html');
    if (!existsSync(indexPath)) lines.push('dossier: game/index.html is missing');
    else if (lstatSync(indexPath).size > 1048576) lines.push('dossier cap: game/index.html is over 1 MiB');
  }
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) {
    lines.push('dossier: screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
    if (shots.length === 0) lines.push('dossier: screenshots/ holds no image');
    if (shots.length > 4) lines.push(`dossier cap: screenshots/ has ${shots.length} files (max 4)`);
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) lines.push(`dossier: screenshots/${name} has a bad name`);
      const shotPath = join(shotsDir, name);
      if (lstatSync(shotPath).size > DOSSIER_MAX_BYTES) lines.push(`dossier cap: screenshots/${name} is over 256 KiB`);
      // PNG and JPEG magic bytes, so a misnamed file is caught locally.
      const head = Buffer.alloc(8);
      const fd = openSync(shotPath, 'r');
      try { readSync(fd, head, 0, 8, 0); } finally { closeSync(fd); }
      const isPng = head.equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) lines.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  if (lines.length === 0) lines.push('(no other refusal found by this check)');
  return lines.map((l) => `  ${l}`).join('\n');
}
