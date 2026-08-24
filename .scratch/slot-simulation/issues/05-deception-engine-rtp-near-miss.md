# 05 — Deception Engine: Configurable RTP Decay & Forced Near-Misses

**What to build:** Server-side odds manipulation engine controllable from `/admin`. Presenters can dynamically slide base RTP (0% to 100%), enable dynamic RTP decay (silently reducing win probability over spin count), and activate the Forced Near-Miss Engine (manipulating reel stop positions on losing spins so 2 out of 3 key scatter/jackpot symbols align).

**Blocked by:** 04 — Cascading Slot Machine UI & Core Server RNG

**Status:** closed

- [x] Presenter Dashboard (`/admin`) provides live RTP sliders (0% to 100%) and a toggle for Dynamic RTP Decay Mode
- [x] Server RNG engine adjusts symbol probabilities in real time based on active RTP configuration
- [x] Server engine detects losing spins and forcibly alters reel landing positions to display 2 matching high-value symbols ("Near-Miss") to trigger dopamine response
- [x] All odds manipulations occur seamlessly without visual anomalies or client-side tampering warnings
