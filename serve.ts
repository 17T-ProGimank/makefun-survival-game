// Tiny static server for playing the game locally. Node 22, standard library
// only. Serves game/ on 127.0.0.1; nothing else, no logging of requests.
//
//   node serve.ts            (http://127.0.0.1:8080/)
//   node serve.ts --port 9000

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = resolve(fileURLToPath(import.meta.url), '..');
const GAME_DIR = join(HERE, 'game');

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

let port = 8080;
const args = process.argv.slice(2);
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--port' && args[i + 1] !== undefined) {
    const n = Number(args[i + 1]);
    if (Number.isSafeInteger(n) && n > 0 && n < 65536) port = n;
    i++;
  } else if (args[i] !== undefined && args[i]!.startsWith('--port=')) {
    const n = Number(args[i]!.slice('--port='.length));
    if (Number.isSafeInteger(n) && n > 0 && n < 65536) port = n;
  }
}

const server = createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');
    let path = decodeURIComponent(url.pathname);
    if (path === '/' || path === '') path = '/index.html';
    // Resolve against game/ and refuse anything that climbs out of it.
    const file = resolve(GAME_DIR, `.${sep}${path}`);
    if (file !== GAME_DIR && !file.startsWith(GAME_DIR + sep)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('403 Forbidden\n');
      return;
    }
    const ext = file.slice(file.lastIndexOf('.')).toLowerCase();
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': MIME[ext] ?? 'application/octet-stream' });
    res.end(body);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === 'ENOENT' || code === 'EISDIR') {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Not Found\n');
    } else {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('500 Internal Server Error\n');
    }
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Cinderhollow is live at http://127.0.0.1:${port}/`);
});
