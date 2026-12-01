// Cinderhollow — Seven Days to the Beacon (round 3 hand-in program).
// Node 22, standard library only. Stages game/ and screenshots/ from beside
// this file into the output directory and writes dossier.json with the kit's
// buildDossier. No network, no secrets, deterministic: the same inputs write
// the same bytes on every run.
//
//   node main.ts            (writes to $MAKEFUN_OUTPUT_DIR, default /output)
//
// The game sources live under ./game and the renders under ./screenshots;
// builders A/B fill those in. This file only stages and dossiers them.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
} as const;

const INDEX_HTML_MAX_BYTES = 1024 * 1024;
const SOURCE_MAX_BYTES = 163840; // same cap as text_max_bytes, used by the diagnostic

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG_MAGIC = [0xff, 0xd8, 0xff];

function isPngOrJpeg(bytes: Buffer): boolean {
  return (
    PNG_MAGIC.every((b, i) => bytes[i] === b) ||
    JPEG_MAGIC.every((b, i) => bytes[i] === b)
  );
}

function isSourceName(name: string): boolean {
  return /\.(?:html|js|mjs|css|glsl|vert|frag|wgsl|json)$/i.test(name);
}

function isSourcePath(rel: string): boolean {
  const segs = rel.split('/');
  const base = segs[segs.length - 1] ?? '';
  const dirs = segs.slice(0, -1);
  if (dirs.includes('vendor')) return false;
  if (/\.min\.(?:js|mjs|css)$/i.test(base)) return false;
  return isSourceName(base);
}

/** Every file and directory under `dir`, relative POSIX paths, in code-unit order. */
function walk(dir: string): { files: string[]; dirs: string[] } {
  const files: string[] = [];
  const dirs: string[] = [];
  const stack: string[] = [''];
  while (stack.length > 0) {
    const rel = stack.pop()!;
    const abs = rel === '' ? dir : join(dir, rel);
    for (const e of readdirSync(abs, { withFileTypes: true })) {
      const p = rel === '' ? e.name : `${rel}/${e.name}`;
      if (e.isDirectory()) {
        dirs.push(p);
        stack.push(p);
      } else {
        files.push(p);
      }
    }
  }
  files.sort();
  dirs.sort();
  return { files, dirs };
}

/**
 * When buildDossier refuses, walk the staged output and print one line per
 * broken cap/rule, then exit 1. Mirrors the caps buildDossier enforces so the
 * report points at the real cause instead of the bare error message.
 */
function listRefusals(outDir: string, err: unknown): void {
  const reasons: string[] = [];
  if (err instanceof DossierError) {
    reasons.push(`dossier error: ${err.message}`);
  } else if (err instanceof Error) {
    reasons.push(`unexpected error: ${err.message}`);
  } else {
    reasons.push(`unexpected error: ${String(err)}`);
  }

  const gameDir = join(outDir, 'game');
  if (!existsSync(gameDir)) {
    reasons.push('game/: missing (a game directory with index.html at its root is required)');
  } else if (!lstatSync(gameDir).isDirectory()) {
    reasons.push('game/: not a directory');
  } else {
    const { files, dirs } = walk(gameDir);
    const entries = files.length + dirs.length;
    if (entries > CAPS.game_max_files) {
      reasons.push(`game/: ${entries} entries, over the ${CAPS.game_max_files} allowed (game_max_files)`);
    }
    let totalBytes = 0;
    let sourceBytes = 0;
    for (const f of files) {
      const abs = join(gameDir, f);
      const st = lstatSync(abs);
      if (!st.isFile()) {
        reasons.push(`game/${f}: not a plain file (symbolic links and special files are refused)`);
        continue;
      }
      totalBytes += st.size;
      if (Buffer.byteLength(f, 'utf8') > CAPS.game_path_max_bytes) {
        reasons.push(`game/${f}: path of ${Buffer.byteLength(f, 'utf8')} bytes, over the ${CAPS.game_path_max_bytes} allowed (game_path_max_bytes)`);
      }
      if (isSourcePath(f)) sourceBytes += st.size;
    }
    if (totalBytes > CAPS.game_max_bytes) {
      reasons.push(`game/: ${totalBytes} bytes total, over the ${CAPS.game_max_bytes} allowed (game_max_bytes)`);
    }
    const index = join(gameDir, 'index.html');
    if (!existsSync(index)) {
      reasons.push('game/index.html: missing');
    } else if (statSync(index).size > INDEX_HTML_MAX_BYTES) {
      reasons.push(`game/index.html: ${statSync(index).size} bytes, over the ${INDEX_HTML_MAX_BYTES} allowed`);
    }
    if (sourceBytes > SOURCE_MAX_BYTES) {
      reasons.push(`sources: ${sourceBytes} bytes of source, over the ${CAPS.text_max_bytes} text cap`);
    }
  }

  const shotsDir = join(outDir, 'screenshots');
  if (!existsSync(shotsDir)) {
    reasons.push('screenshots/: missing (3 or 4 PNG or JPEG renders are required)');
  } else if (!lstatSync(shotsDir).isDirectory()) {
    reasons.push('screenshots/: not a directory');
  } else {
    const names = readdirSync(shotsDir)
      .filter((n) => !n.startsWith('.'))
      .sort();
    if (names.length === 0) {
      reasons.push('screenshots/: no images (3 or 4 PNG or JPEG renders are required)');
    }
    if (names.length > CAPS.screenshots.max) {
      reasons.push(`screenshots/: ${names.length} images, over the ${CAPS.screenshots.max} allowed`);
    }
    for (const name of names) {
      const abs = join(shotsDir, name);
      const st = lstatSync(abs);
      if (!st.isFile()) {
        reasons.push(`screenshots/${name}: not a plain file`);
        continue;
      }
      if (st.size > CAPS.screenshots.max_bytes) {
        reasons.push(`screenshots/${name}: ${st.size} bytes, over the ${CAPS.screenshots.max_bytes} allowed per image`);
      }
      const bytes = readFileSync(abs);
      if (!isPngOrJpeg(bytes)) {
        reasons.push(`screenshots/${name}: not a PNG or JPEG image`);
      }
    }
  }

  for (const line of reasons) console.error(line);
}

function main(): void {
  const srcGame = join(HERE, 'game');
  const srcShots = join(HERE, 'screenshots');
  if (!existsSync(srcGame) || !lstatSync(srcGame).isDirectory()) {
    console.error('game/: missing beside main.ts — nothing to hand in');
    process.exit(1);
  }

  mkdirSync(OUT, { recursive: true });
  const outGame = join(OUT, 'game');
  const outShots = join(OUT, 'screenshots');
  rmSync(outGame, { recursive: true, force: true });
  rmSync(outShots, { recursive: true, force: true });
  cpSync(srcGame, outGame, { recursive: true, dereference: false });
  if (existsSync(srcShots)) {
    cpSync(srcShots, outShots, { recursive: true, dereference: false });
  } else {
    mkdirSync(outShots, { recursive: true });
  }

  let dossier: Uint8Array;
  try {
    dossier = buildDossier(OUT, CAPS);
  } catch (err) {
    listRefusals(OUT, err);
    process.exit(1);
  }

  const dossierPath = join(OUT, 'dossier.json');
  writeFileSync(dossierPath, dossier);
  console.log(`dossier written: ${dossierPath} (${dossier.length} bytes)`);
}

main();
