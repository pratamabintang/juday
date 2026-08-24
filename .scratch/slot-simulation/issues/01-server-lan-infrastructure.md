# 01 — Server & LAN Connection Infrastructure

**What to build:** A Node.js + Express + Socket.io server capable of running over a local area network (LAN). Upon starting, the server detects and prints the local network IP address (`http://<LAN-IP>:3000`) to the console, serves static assets for both the Player UI (`/`) and Presenter Panel (`/admin`), and initializes WebSocket room management for real-time seminar events.

**Blocked by:** None — can start immediately

**Status:** closed

- [x] Express server starts on port 3000 and logs the local LAN IP address and QR-friendly URL on launch
- [x] Serves static frontend assets at `/` (Player UI) and `/admin` (Presenter Panel)
- [x] Socket.io server is initialized and handles client connections and disconnections
- [x] Basic HTTP and WebSocket healthcheck endpoints confirm connectivity over local network
