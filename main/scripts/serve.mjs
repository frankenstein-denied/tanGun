import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';

const root = resolve('out');
const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 8765);
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.wav': 'audio/wav',
  '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json',
};

createServer(async (request, response) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname); }
  catch { response.writeHead(400).end(); return; }
  const path = resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
  if (!path.startsWith(root + sep)) { response.writeHead(404).end(); return; }
  try {
    if (!(await stat(path)).isFile()) { response.writeHead(404).end(); return; }
  } catch { response.writeHead(404).end(); return; }
  response.setHeader('Content-Type', types[extname(path)] || 'application/octet-stream');
  if (pathname === '/sw.js') response.setHeader('Cache-Control', 'no-cache');
  if (request.method === 'HEAD') { response.end(); return; }
  createReadStream(path).pipe(response);
}).listen(port, host, () => console.log('tanGun preview on http://' + host + ':' + port));

