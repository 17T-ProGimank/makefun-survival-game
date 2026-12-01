// Emberwood — Survive the Hollow: hand-in program for the make.fun bounty
// "Make the best survival game" (best-survival-game-20261130-2200).
//
// It copies game/ and screenshots/ from beside this file into the output
// directory and writes /output/dossier.json with buildDossier from
// vendor/makefun-game.ts. Node 22 standard library only; no build step.
//
// Run it locally:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
} from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const ROOT = new URL('.', import.meta.url).pathname;
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Copy a directory tree (files only; symlinks are refused downstream). */
function copyTree(src: string, dest: string): void {
  mkdirSync(dest, { recursive: true });
  cpSync(src, dest, { recursive: true, force: true });
}

/** Walk a directory, calling fn for every entry (files and directories). */
function walk(dir: string, rel: string, fn: (path: string, full: string) => void): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
    const full = join(dir, entry.name);
    fn(path, full);
    if (entry.isDirectory()) walk(full, path, fn);
  }
}

/**
 * Check the staged output against every cap and rule buildDossier enforces
 * and return one line per broken item (empty when nothing is broken).
 * This runs when buildDossier refuses, so the failure names each cause
 * instead of only the first one the dossier builder hit.
 */
function listRefusals(outDir: string): string[] {
  const bad: string[] = [];
  const gameDir = join(outDir, 'game');
  const shotsDir = join(outDir, 'screenshots');

  if (!existsSync(gameDir) || !lstatSync(gameDir).isDirectory()) {
    bad.push('game/: no such directory');
    return bad;
  }
  let entries = 0;
  let totalBytes = 0;
  let sourceBytes = 0;
  const SOURCE_EXT = new Set(['html', 'js', 'mjs', 'css', 'glsl', 'vert', 'frag', 'wgsl', 'json']);
  walk(gameDir, '', (path, full) => {
    entries++;
    const bytes = Buffer.byteLength(path, 'utf8');
    if (bytes > GAME_PATH_MAX_BYTES) {
      bad.push(`game/${path}: path of ${bytes} bytes, over game_path_max_bytes ${GAME_PATH_MAX_BYTES}`);
    }
    const st = lstatSync(full);
    if (st.isFile()) {
      totalBytes += st.size;
      const ext = path.split('.').pop()?.toLowerCase() ?? '';
      if (SOURCE_EXT.has(ext) && !path.includes('vendor/') && !/\.min\.(js|mjs|css)$/i.test(path)) {
        sourceBytes += st.size;
      }
    } else if (!st.isDirectory()) {
      bad.push(`game/${path}: a symbolic link or special file`);
    }
  });
  if (entries > 993) bad.push(`game/: ${entries} files and directories, over game_max_files 993`);
  if (totalBytes > 50331648) bad.push(`game/: ${totalBytes} bytes, over game_max_bytes 50331648`);
  const indexHtml = join(gameDir, 'index.html');
  if (!existsSync(indexHtml)) {
    bad.push('game/index.html: no such file');
  } else if (statSync(indexHtml).size > INDEX_HTML_MAX_BYTES) {
    bad.push(`game/index.html: ${statSync(indexHtml).size} bytes, over INDEX_HTML_MAX_BYTES ${INDEX_HTML_MAX_BYTES}`);
  }
  if (sourceBytes > CAPS.text_max_bytes) {
    bad.push(`sources total ${sourceBytes} bytes, over text_max_bytes ${CAPS.text_max_bytes} (buildDossier truncates the text)`);
  }

  if (!existsSync(shotsDir) || !lstatSync(shotsDir).isDirectory()) {
    bad.push('screenshots/: no such directory');
  } else {
    const images = readdirSync(shotsDir).filter((n) => !n.startsWith('.'));
    if (images.length === 0) bad.push('screenshots/: holds no image');
    if (images.length > 4) bad.push(`screenshots/: ${images.length} images, over screenshots.max 4`);
    if (images.length > DOSSIER_MAX_IMAGES) {
      bad.push(`screenshots/: ${images.length} images, over DOSSIER_MAX_IMAGES ${DOSSIER_MAX_IMAGES}`);
    }
    for (const name of images) {
      const full = join(shotsDir, name);
      if (!lstatSync(full).isFile()) {
        bad.push(`screenshots/${name}: not a file`);
        continue;
      }
      const bytes = readFileSync(full);
      const isPng = bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50;
      const isJpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
      if (!isPng && !isJpeg) bad.push(`screenshots/${name}: neither PNG nor JPEG`);
      if (bytes.length > 262144) {
        bad.push(`screenshots/${name}: ${bytes.length} bytes, over screenshots.max_bytes 262144`);
      }
    }
  }
  return bad;
}

function main(): void {
  mkdirSync(OUT_DIR, { recursive: true });
  copyTree(join(ROOT, 'game'), join(OUT_DIR, 'game'));
  if (existsSync(join(ROOT, 'screenshots'))) {
    copyTree(join(ROOT, 'screenshots'), join(OUT_DIR, 'screenshots'));
  }
  try {
    const dossier = buildDossier(OUT_DIR, CAPS);
    if (dossier.length > DOSSIER_MAX_BYTES) {
      throw new DossierError(`dossier: ${dossier.length} bytes, over DOSSIER_MAX_BYTES ${DOSSIER_MAX_BYTES}`);
    }
    writeFileSync(join(OUT_DIR, 'dossier.json'), dossier);
    console.log(`dossier written: ${join(OUT_DIR, 'dossier.json')} (${dossier.length} bytes)`);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`DossierError: ${err.message}`);
      const refusals = listRefusals(OUT_DIR);
      if (refusals.length === 0) {
        console.error('(no further broken cap or rule found by the walk)');
      } else {
        for (const line of refusals) console.error(`refused: ${line}`);
      }
      process.exit(1);
    }
    throw err;
  }
}

main();
