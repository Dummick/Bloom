# Bloom

**Grow a little every day.**

Bloom is a calm, nature-inspired time-tracking and personal productivity web application backed by a persistent Google Cloud Firestore Enterprise database (`bloom-db`) and hosted on Google Cloud Run.

## Features

- **Home (Daily Activity Hub):** Prominent live timer derived from UTC timestamps (survives refreshes and restarts), one-tap activity switching that atomically closes the previous session to prevent overlaps, cross-midnight day splitting, forgotten-timer safeguard with trim modal, untracked flexible-time gap detection, manual past session logging & editing (without duplicate XP farming), and optional 30-second Daily Intentions.
- **World (Cozy Interactive Island & Social Archipelago):** Illustrated personal island with customizable placed decorations, expressive avatar reflecting equipped cosmetics, interactive island decorator mode, selectable friend islands with strict server-side privacy filtering, warm encouragements, and a Monday–Sunday Weekly XP Leaderboard.
- **Missions (Goals & Rewards):** Daily and weekly missions computed live from tracked sessions and intentions, adjustable healthy targets, and transactional idempotent reward claiming that awards XP and unlocks island/avatar cosmetics.
- **Stats (Time Insights & Plan Adherence):** Daily, 7-day, and 30-day summaries, custom SVG category donut and daily stacked activity charts, period comparisons, peak focus window, Private Plan Adherence Score (cleanly omitting Calendar when unconnected), and read-only `.ics` calendar import.
- **Profile (Identity, Wardrobe & Settings):** Avatar customization studio, unlocked cosmetics wardrobe, achievements showcase, custom activity category manager, privacy controls (defaulting to private), timezone configuration, auditable XP ledger, and full JSON data export.

## Implementation Log

- **Complete & persisted in Firestore (`bloom-db`):**
  - All 5 responsive pages (desktop persistent sidebar + mobile bottom nav) with PWA manifest
  - Real-time activity tracker (start, stop, atomic switch, cross-midnight splitting, manual CRUD, overlap validation, gap detection, forgotten-timer trim)
  - Auditable XP ledger with anti-exploit rules (2-min minimum, daily/session caps, no duplicate XP on edits)
  - Daily & weekly missions + achievements with transactional idempotent claims
  - Daily intentions, private `.ics` calendar import, and daily/weekly/monthly analytics
  - Interactive Bloom World island decorator, avatar studio, custom categories, privacy settings, and JSON export
- **Sample companions:** Four starter sample friend islands (`Maya`, `Theo`, `Hana`, `Rowan`) are seeded and clearly labeled as `Sample` in Bloom World to demonstrate privacy states alongside any friends you add.
- **Future optional additions:** Multi-user Google Sign-In accounts and direct live Google Calendar OAuth sync can be enabled anytime when needed.

## Local Development

```bash
npm install
npm run build
npm start
```
