// Emberwood — Survive the Hollow: tiny static server for local play.
// Node 22 standard library only. Serves game/ on 127.0.0.1.
//
//   node serve.ts --port 8080
//   node serve.ts            (default port 8080)

import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';

const GAME_DIR = resolve(new URL('.', import.meta.url).pathname, 'game');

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
for (let i = 2; i < process.argv.length; i++) {
  if (process.argv[i] === '--port' && i + 1 < process.argv.length) {
    port = Number(process.argv[i + 1]);
    i++;
  }
}
if (!Number.isSafeInteger(port) || port < 1 || port > 65535) {
  console.error(`serve.ts: bad --port value: ${process.argv.join(' ')}`);
  process.exit(1);
}

const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://127.0.0.1');
  let path = decodeURIComponent(url.pathname);
  if (path === '/') path = '/index.html';
  // Path-traversal guard: the resolved file must stay under game/.
  const file = resolve(join(GAME_DIR, normalize(path)));
  if (file !== GAME_DIR && !file.startsWith(GAME_DIR + sep)) {
    res.writeHead(403, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' });
    res.end('403 forbidden\n');
    return;
  }
  if (!existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' });
    res.end('404 not found\n');
    return;
  }
  res.writeHead(200, {
    'content-type': MIME[extname(file).toLowerCase()] ?? 'application/octet-stream',
    'cache-control': 'no-store',
  });
  createReadStream(file).pipe(res);
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Emberwood served at http://127.0.0.1:${port}/`);
});
