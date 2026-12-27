#!/usr/bin/env node
'use strict';
/* Local preview server: Web MIDI requires a secure context; localhost is treated as trustworthy.
   No dependencies. Serves only files inside this workbench directory. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const ROOT = __dirname;
const HOST = '127.0.0.1';
const PORT = Math.max(1, Math.min(65535, Number(process.env.PORT) || 8765));
const TYPES = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json; charset=utf-8', '.mid':'audio/midi', '.zip':'application/zip', '.svg':'image/svg+xml' };
function resolvePath(urlPath) {
  let decoded;
  try { decoded = decodeURIComponent(urlPath.split('?')[0].split('#')[0]); } catch (_) { return null; }
  if (decoded === '/') decoded = '/index.html';
  const full = path.resolve(ROOT, '.' + decoded);
  return full === ROOT || full.startsWith(ROOT + path.sep) ? full : null;
}
const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { 'Allow':'GET, HEAD' }); return res.end('Method not allowed'); }
  if (req.url === '/healthz') { res.writeHead(200, { 'Content-Type':'text/plain; charset=utf-8', 'Cache-Control':'no-store' }); return res.end('ok'); }
  const file = resolvePath(req.url || '/');
  if (!file) { res.writeHead(403); return res.end('Forbidden'); }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type':TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Content-Length':st.size, 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff' });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
});
server.listen(PORT, HOST, () => {
  const url = 'http://' + HOST + ':' + PORT + '/';
  console.log('HI-GTS local preview: ' + url);
  console.log('Web MIDI : utilise Chrome ou Edge, puis autorise l’accès MIDI.');
  console.log('Arrêt : Ctrl+C. Serveur limité à 127.0.0.1.');
  if (process.argv.includes('--open') && process.platform === 'win32') exec('start "" "' + url + '"');
});
server.on('error', e => { console.error('Serveur impossible à démarrer : ' + e.message); process.exitCode = 1; });
