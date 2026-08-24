# 02 — Device Fingerprint & Telemetry Collector

**What to build:** Client-side browser fingerprinting module that gathers non-cookie hardware parameters (Canvas hash, WebGL renderer info, AudioContext hash, screen metrics, User-Agent, and LAN IP) when a player connects to `/`. Transmits telemetry via WebSocket to the server, which aggregates active device profiles and projects them live on the `/admin` Presenter Dashboard table.

**Blocked by:** 01 — Server & LAN Connection Infrastructure

**Status:** closed

- [x] Client script generates a unique hash based on Canvas rendering, WebGL renderer, AudioContext, Screen dimensions, and User-Agent
- [x] Device fingerprint hash and connection metadata are transmitted automatically via Socket.io upon joining `/`
- [x] Server maintains an in-memory registry of active connected device fingerprints
- [x] Presenter Dashboard (`/admin`) displays a live updating table of connected devices with hardware fingerprints and connection timestamps
