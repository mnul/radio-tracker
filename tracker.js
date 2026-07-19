// tracker.js
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

let currentStreamRequest = null;
let activeStreamUrl = '';
let activeStreamName = '';

async function connectToStream(streamUrl, streamName) {
  if (currentStreamRequest) {
    currentStreamRequest.destroy();
    console.log('Disconnected previous stream.');
  }

  activeStreamUrl = streamUrl;
  activeStreamName = streamName.replace(/[^a-zA-Z0-9-_]/g, '_');
  console.log(`Connecting to: ${streamUrl} as ${activeStreamName}`);

  const playlistsDir = path.join(__dirname, 'playlists');
  if (!fs.existsSync(playlistsDir)) fs.mkdirSync(playlistsDir, { recursive: true });

  const filePath = path.join(playlistsDir, `${activeStreamName}-playlist.txt`);
  if (!fs.existsSync(filePath)) fs.writeFileSync(filePath, '');

  try {
    const client = streamUrl.startsWith('https') ? https : http;
    const options = { headers: { 'Icy-MetaData': '1' } };

    currentStreamRequest = client.get(streamUrl, options, (res) => {
      console.log(`HTTP Status: ${res.statusCode}`);
      
      if (res.statusCode === 301 || res.statusCode === 302) {
        console.log(`Following redirect to: ${res.headers.location}`);
        connectToStream(res.headers.location, streamName);
        return;
      }

      const metaint = parseInt(res.headers['icy-metaint'], 10);
      if (!metaint) {
        console.error('Stream does not support ICY metadata or missing icy-metaint header.');
        return;
      }

      let buffer = Buffer.alloc(0);
      let bytesUntilMetadata = metaint;
      let metadataLength = 0;

      res.on('data', (chunk) => {
        buffer = Buffer.concat([buffer, chunk]);

        while (buffer.length > 0) {
          if (metadataLength === 0) {
            if (buffer.length < bytesUntilMetadata) {
              bytesUntilMetadata -= buffer.length;
              buffer = Buffer.alloc(0);
              break;
            } else {
              buffer = buffer.subarray(bytesUntilMetadata);
              bytesUntilMetadata = metaint;
              if (buffer.length === 0) break;
              metadataLength = buffer[0] * 16;
              buffer = buffer.subarray(1);
            }
          }

          if (metadataLength > 0) {
            if (buffer.length < metadataLength) {
              break;
            } else {
              const metaBuffer = buffer.subarray(0, metadataLength);
              buffer = buffer.subarray(metadataLength);
              metadataLength = 0;

              const metaString = metaBuffer.toString('utf-8').replace(/\0/g, '');
              const match = metaString.match(/StreamTitle='(.*?)';/);
              if (match && match[1]) {
                const track = match[1].trim();
                if (track) {
                  console.log(`Track caught: ${track}`);
                  saveUniqueTrack(track, filePath);
                }
              }
            }
          }
        }
      });
    }).on('error', (err) => {
      console.error('Network stream error:', err.message);
    });
  } catch (e) {
    console.error('Initialization error:', e.message);
  }
}

function saveUniqueTrack(trackName, filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const tracks = content.split(/\r?\n/).map(t => t.trim()).filter(Boolean);
  if (!tracks.includes(trackName)) {
    fs.appendFileSync(filePath, trackName + '\n');
  }
}

module.exports = {
  connectToStream,
  getActiveUrl: () => activeStreamUrl,
  getActiveName: () => activeStreamName
};