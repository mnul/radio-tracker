const http = require('http');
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
  } else if (req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(ui.renderPage(tracker.getActiveUrl(), tracker.getActiveName()));
  } else {
    res.writeHead(404);
    res.end();
  }
}).listen(8080);