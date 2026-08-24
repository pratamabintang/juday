# 03 — Mock E-Wallet Top-Up & Identity Linking Matrix

**What to build:** A modal on the Player UI for depositing mock funds using simulated e-wallet channels (DANA, OVO, GoPay, Bank Transfer). When a user submits e-wallet info, the server cross-references the payment identifier with the device fingerprint hash, revealing on `/admin` how platforms track single physical devices across multiple created accounts and calculating a vulnerability/target risk score.

**Blocked by:** 02 — Device Fingerprint & Telemetry Collector

**Status:** closed

- [x] Player UI includes a "Top-Up Balance" modal allowing selection of mock e-wallets (DANA, OVO, GoPay, Bank) and entering mock account names/numbers
- [x] Server associates top-up transactions with the player's device fingerprint
- [x] Server detects when multiple distinct e-wallet accounts originate from the same hardware fingerprint and flags cross-account identity links
- [x] Presenter Dashboard (`/admin`) highlights linked accounts and computes a dynamic Target Risk Score based on deposit amounts and spin velocity
