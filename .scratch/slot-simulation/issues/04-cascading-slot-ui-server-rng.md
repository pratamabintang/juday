# 04 — Cascading Slot Machine UI & Core Server RNG

**What to build:** An interactive, responsive cascading slot machine web interface at `/` featuring symbol reels, bet controls, spin trigger, payout multiplier calculations, audio/visual win feedback, and server-side RNG spin outcome resolution.

**Blocked by:** 01 — Server & LAN Connection Infrastructure

**Status:** closed

- [x] Responsive modern slot machine UI rendered on `/` with customizable symbol set (e.g. Gems, Wilds, Scatters)
- [x] Spin requests are sent to server; outcomes and symbol matrices are generated purely server-side via cryptographic RNG
- [x] Client plays reel spin animations, displays cascading symbol drops, and updates user balance according to server payout instructions
- [x] Sound effects for reel spins, symbol drops, and win celebrations are integrated with toggle controls
