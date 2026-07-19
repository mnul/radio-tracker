# Radio Tracker 📻

A lightweight, zero-dependency Node.js utility that connects to Shoutcast/Icecast audio streams, parses live ICY metadata intervals directly from the native network buffer, and continuously logs distinct track histories to organized text playlists.

> **Disclaimer:** This project was entirely vibe-coded for my own needs.

---

## Features

* **Zero Third-Party Dependencies:** Uses native Node.js network streams to parse raw audio chunks.
* **Auto-Redirection Handling:** Transparently follows HTTP 301/302 streaming server loops.
* **Web UI Layout:** Minimalist dark-mode dashboard to control stream hooks, refresh lists, and download logs.
* **Persistent History:** Automatically updates, sorts, and isolates tracks into dedicated plain-text lists.

---

## Deployment via Docker Compose

Save the following configuration block as docker-compose.yaml to spin up the container infrastructure:

``` yaml
services:
  radio-tracker:
    image: ghcr.io/mnul/radio-tracker:latest
    container_name: radio-tracker
    ports:
      - "8080:8080"
    volumes:
      - ./playlists:/app/playlists
    restart: unless-stopped
```


### Quick Start Instruction

1. Fire up the application stack:
   docker compose up -d
2. Open your web browser dashboard at http://localhost:8080.
3. Provide a designated target stream layout (e.g., https://stream.chillout.de/chillout/stream/mp3) along with a configuration label, and click Connect & Track.
