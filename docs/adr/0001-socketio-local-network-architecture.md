# 1. Node.js + Express + Socket.io for Local Network Seminar Simulation

* Status: Accepted
* Date: 2026-08-18

## Context and Problem Statement
The application is built for an educational seminar demonstrating the dangers, probability traps, and surveillance mechanisms of online slot gambling. It will be run over a local network (LAN) where multiple seminar attendees connect using their own devices (mobile browsers or laptops), while a presenter controls and projects the backend telemetry live on screen.

We need an architecture that supports:
1. Real-time synchronization between the presenter control panel and attendee player devices.
2. Low-friction deployment on any local host without cloud dependencies.
3. Centralized server-side odds engine and device fingerprint tracking.

## Decision Drivers
- Real-time live control by presenter (changing odds, triggering near-misses, auditing player streams).
- Zero external internet dependency (100% LAN operable).
- Low complexity for setup and presentation runtime.

## Considered Options
1. **Node.js + Express + Socket.io (Selected)**
2. **Pure Client-Side Static App (Single page per device)**
3. **Docker Compose + PostgreSQL + Next.js**

## Decision Outcome
Chosen Option: **1. Node.js + Express + Socket.io**

### Positives:
- **Instant Synchronization**: Socket.io provides bi-directional web-socket communication between presenter actions and player screens instantly.
- **Unified Codebase**: JavaScript/Node on both server and client simplifies RNG auditing and probability manipulation logic.
- **Easy LAN Access**: Local IP host (`http://192.168.x.x:3000`) allows quick QR code scanning by seminar attendees.
- **Centralized Surveillance State**: Device fingerprint hashes, session logs, and e-wallet mock links are aggregated centrally in memory/lightweight store for presenter presentation.

### Negatives:
- Requires Node.js installed on presenter machine (minimal prerequisite).
