const { Reader } = require('icy-metadata');
const http = require('http');
const fs = require('fs');
const path = require('path');

let currentStreamRequest = null;
let activeStreamUrl = '';
let activeStreamName = '';

function connectToStream(streamUrl, streamName) {
  if (currentStreamRequest) {
    currentStreamRequest.destroy();
    console.log('Disconnected previous stream.');
  }

  activeStreamUrl = streamUrl;
  activeStreamName = streamName.replace(/[^a-zA-Z0-9-_]/g, '_'); // Sanitize filename
  console.log(`Connecting to: ${streamUrl} as ${activeStreamName}`);

  const filePath = path.join(__dirname, `${activeStreamName}-playlist.txt`);
  if (!fs.existsSync(filePath)) fs.writeFileSync(filePath, '');

  currentStreamRequest = http.get(streamUrl, (res) => {
    const metaInt = res.headers['icy-metaint'];
    if (!metaInt) {
      console.error('No icy-metaint header found.');
      return;
    }

    const reader = new Reader(metaInt);
    reader.on('metadata', (meta) => {
      const parsed = Reader.parse(meta);
      if (parsed && parsed.StreamTitle) {
        const track = parsed.StreamTitle.trim();
        if (track) saveUniqueTrack(track, filePath);
      }
    });
    res.pipe(reader);
  }).on('error', (err) => {
    console.error('Stream error:', err.message);
  });
}

function saveUniqueTrack(trackName, filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const tracks = content.split('\n').map(t => t.trim()).filter(Boolean);
  if (!tracks.includes(trackName)) {
    fs.appendFileSync(filePath, trackName + '\n');
  }
}

function getTrackListHTML() {
  if (!activeStreamName) return '<li>No active stream.</li>';
  const filePath = path.join(__dirname, `${activeStreamName}-playlist.txt`);
  if (!fs.existsSync(filePath)) return '<li>No tracks captured yet.</li>';

  const rawList = fs.readFileSync(filePath, 'utf-8');
  return rawList.split('\n')
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b))
    .map(track => `<li>${track}</li>`)
    .join('');
}

http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/set-stream') {
    let body = '';
    req.on('data', chunk => { body += chunk.toString(); });
    req.on('end', () => {
      const params = new URLSearchParams(body);
      const url = params.get('url');
      const name = params.get('name') || 'default';
      if (url) connectToStream(url, name);
      res.writeHead(303, { 'Location': '/' });
      res.end();
    });
  } else if (req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(`
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Radio Tracker</title>
        <style>
          body { font-family: sans-serif; background: #121212; color: #e0e0e0; padding: 20px; max-width: 600px; margin: 0 auto; }
          input { display: block; width: 100%; padding: 8px; margin-bottom: 10px; background: #222; color: #fff; border: 1px solid #444; box-sizing: border-box; }
          button { padding: 8px 15px; background: #007acc; color: #fff; border: none; cursor: pointer; }
          ul { list-style-type: none; padding: 0; }
          li { padding: 8px 12px; background: #1e1e1e; margin-bottom: 4px; border-radius: 4px; }
        </style>
      </head>
      <body>
        <h1>Radio Tracker</h1>
        <form action="/set-stream" method="POST">
          <input type="text" name="name" placeholder="Stream Name (e.g. synthwave)" value="${activeStreamName}" required>
          <input type="url" name="url" placeholder="Stream URL (http://...)" value="${activeStreamUrl}" required>
          <button type="submit">Connect & Track</button>
        </form>
        <h3>Active File: ${activeStreamName ? activeStreamName + '-playlist.txt' : 'None'}</h3>
        <h2>Alphabetical Tracklist</h2>
        <ul>${getTrackListHTML()}</ul>
      </body>
      </html>
    `);
  } else {
    res.writeHead(404);
    res.end();
  }
}).listen(8080);