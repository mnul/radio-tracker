// ui.js
const fs = require('fs');
const path = require('path');

function getTrackListHTML(activeStreamName) {
  if (!activeStreamName) return '<li>No active stream.</li>';
  const filePath = path.join(__dirname, 'playlists', `${activeStreamName}-playlist.txt`);
  if (!fs.existsSync(filePath)) return '<li>No tracks captured yet.</li>';
  
  const rawList = fs.readFileSync(filePath, 'utf-8');
  return rawList.split(/\r?\n/)
    .map(track => track.trim())
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b))
    .map(track => `<li>${track}</li>`)
    .join('');
}

function renderPage(activeStreamUrl, activeStreamName) {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Radio Tracker</title>
      <style>
        body { font-family: sans-serif; background: #121212; color: #e0e0e0; padding: 20px; max-width: 600px; margin: 0 auto; }
        input { display: block; width: 100%; padding: 8px; margin-bottom: 10px; background: #222; color: #fff; border: 1px solid #444; box-sizing: border-box; }
        button { padding: 8px 15px; background: #007acc; color: #fff; border: none; cursor: pointer; margin-right: 5px; }
        .btn-secondary { background: #444; }
        .actions { margin-bottom: 20px; }
        ul { list-style-type: none; padding: 0; }
        li { padding: 8px 12px; background: #1e1e1e; margin-bottom: 4px; border-radius: 4px; }
      </style>
    </head>
    <body>
      <h1>Radio Tracker</h1>
      <form action="/set-stream" method="POST">
        <input type="text" name="name" placeholder="Stream Name (e.g. chillout)" value="${activeStreamName || ''}" required>
        <input type="url" name="url" placeholder="Stream URL (https://...)" value="${activeStreamUrl || ''}" required>
        <button type="submit">Connect & Track</button>
      </form>
      
      <h3>Active File: ${activeStreamName ? activeStreamName + '-playlist.txt' : 'None'}</h3>
      
      <div class="actions">
        <button onclick="window.location.reload();">Refresh List</button>
        <button class="btn-secondary" onclick="window.location.href='/download';">Download TXT</button>
      </div>

      <h2>Alphabetical Tracklist</h2>
      <ul>${getTrackListHTML(activeStreamName)}</ul>
    </body>
    </html>
  `;
}

module.exports = { renderPage };