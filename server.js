// server.js
const http = require('http');
const fs = require('fs');
const path = require('path');
const tracker = require('./tracker');
const ui = require('./ui');

http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/set-stream') {
    let body = '';
    req.on('data', chunk => { body += chunk.toString(); });
    req.on('end', () => {
      const params = new URLSearchParams(body);
      const url = params.get('url');
      const name = params.get('name') || 'default';
      if (url) tracker.connectToStream(url, name);
      res.writeHead(303, { 'Location': '/' });
      res.end();
    });
  } else if (req.url === '/download') {
    const name = tracker.getActiveName();
    if (!name) {
      res.writeHead(400, { 'Content-Type': 'text/plain' });
      return res.end('No active stream to download.');
    }
    const filePath = path.join(__dirname, 'playlists', `${name}-playlist.txt`);
    if (!fs.existsSync(filePath)) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      return res.end('No tracks captured yet.');
    }
    res.writeHead(200, {
      'Content-Type': 'text/plain',
      'Content-Disposition': `attachment; filename="${name}-playlist.txt"`
    });
    fs.createReadStream(filePath).pipe(res);
  } else if (req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(ui.renderPage(tracker.getActiveUrl(), tracker.getActiveName()));
  } else {
    res.writeHead(404);
    res.end();
  }
}).listen(8080);
console.log('Server running on port 8080');