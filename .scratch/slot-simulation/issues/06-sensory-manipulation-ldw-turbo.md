# 06 — Sensory Manipulation: Losses Disguised as Wins (LDW) & Speed Acceleration

**What to build:** Features that demonstrate psychological manipulation tactics, including "Turbo Spin" and "Auto Spin" controls on the Player UI to accelerate spin frequency, alongside Losses Disguised as Wins (LDWs) where the app triggers celebratory fanfare and flashing lights when a win payout is lower than the wager amount (e.g. betting $10 and receiving $2 back).

**Blocked by:** 04 — Cascading Slot Machine UI & Core Server RNG, 05 — Deception Engine: Configurable RTP Decay & Forced Near-Misses

**Status:** closed

- [x] Player UI supports "Turbo Spin" and "Auto Spin (10, 50, 100)" speed controls
- [x] Client interface triggers celebratory win audio, coin animations, and flashing graphics when payout > 0, even if payout < wager amount (LDW)
- [x] Server tracks cumulative LDW occurrences and player spin frequency per minute
- [x] Presenter Dashboard (`/admin`) displays LDW metrics and spin acceleration stats per connected device
