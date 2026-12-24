#!/usr/bin/env node
'use strict';
/* Mini serveur statique local, sans dépendance : `node serve.js` puis http://localhost:8080/dev.html
   (ou /index.html). Utile uniquement pour dev.html ; index.html s'ouvre aussi par double-clic. */
const http = require('http'), fs = require('fs'), path = require('path');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.mid': 'audio/midi', '.zip': 'application/zip', '.md': 'text/markdown; charset=utf-8' };
const root = __dirname, port = +process.env.PORT || 8080;
http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(root, path.normalize(p));
  if (!f.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (e, d) => {
    if (e) { res.writeHead(404); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); res.end(d);
  });
}).listen(port, '127.0.0.1', () => console.log('http://localhost:' + port + '/dev.html'));
