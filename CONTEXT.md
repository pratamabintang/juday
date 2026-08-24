# Domain Context & Ubiquitous Language

## Overview
This file defines the shared terminology, domain concepts, and architectural decisions for the Online Slot Gambling Simulation App (Educational Seminar Tool).

## Ubiquitous Language & Concepts
- **Player UI**: The modern cascading/grid slot machine interface accessed by seminar attendees on local network (LAN) featuring win animations, audio feedback, Turbo Spin, and Auto Spin controls.
- **Presenter Control Panel**: The administrative command console (`/admin`) used by the speaker to dynamically adjust odds live, trigger manipulation events, audit server RNG, and project attendee surveillance data.
- **Deception Mechanics**:
  - **Dynamic RTP Decay**: Silently decreasing Return-to-Player percentage over time after hooking players with initial high win rates.
  - **Near-Miss Engine**: Manipulated reel logic that frequently aligns 2 out of 3 key symbols to induce dopamine and urge to replay.
  - **Losses Disguised as Wins (LDW)**: Sensory feedback (cheers, flashing lights) celebrating a win payout lower than the wager amount.
  - **Pola Myth-Buster**: Real-time server audit ticker proving pattern algorithms ("pola slot") or timing clicks have zero effect on server RNG.
- **Surveillance Matrix**:
  - **Device Fingerprint**: Canvas hash, WebGL renderer info, AudioContext hash, screen resolution, User-Agent, and LAN IP hashed into a persistent client device identifier.
  - **Mock E-Wallet Linkage**: Cross-account tracking demonstrating how top-ups using mock e-wallets (DANA, OVO, GoPay, Bank) reveal identity links across multiple accounts on the same hardware.
  - **Target Risk Scoring**: Vulnerability profiling rating players based on spin rate, loss tolerance, and bet frequency to tune targeted odds traps.
- **Seminar Controls**:
  - **Freeze & Broadcast**: Remote lock trigger on presenter console that pauses player screens and displays educational takeaways.
  - **Session Export/Reset**: In-memory state control allowing instant session wiping or telemetry JSON export.

## Architecture & Conventions
- **Stack**: Node.js + Express backend with Socket.io real-time websockets, serving responsive HTML5/Vanilla CSS/JS frontend.
- **Deployment**: LAN local host (`http://<LAN-IP>:3000`).
- **Code Decisions**: Architectural records are kept in `docs/adr/`.


