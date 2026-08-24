# 07 — Pola Myth-Buster Ticker & Server Entropy Auditor

**What to build:** A live audit widget on `/admin` that logs raw cryptographic RNG seeds, timestamps, spin duration, and client click patterns. Proves mathematically to seminar attendees that pattern strategies ("pola slot") or timing clicks have zero influence on server spin outcomes.

**Blocked by:** 05 — Deception Engine: Configurable RTP Decay & Forced Near-Misses

**Status:** closed

- [x] Server records spin request timing, client click frequency, and raw seed entropy for every spin
- [x] Presenter Dashboard (`/admin`) streams a live "Server RNG Audit Ticker" showing seed hashes and outcome determinations
- [x] Presenter Dashboard displays a side-by-side analysis contrasting client click timing/patterns against true server randomness, demonstrating 0% correlation
- [x] Allows presenter to demonstrate how "pola slot" routines are complete illusions
