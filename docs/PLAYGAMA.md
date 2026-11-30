# Playgama build

Branch: codex/playgama. Base: standalone main; no CrazyGames integration.

Run npm test and npm run build:playgama. Upload release/singularity-playgama.zip with index.html and playgama-bridge-config.json at archive root.

The first blocking script loads Bridge v2 stable from its official CDN. Bridge initialization and one batched Storage read finish before importing the game. The game uses an in-memory cache with serialized batched Storage writes at meaningful progress changes, no direct browser storage. Failed startup does not reset saves; failed writes remain available for retry.

Platform audio and pause events override game controls. Interstitials are requested on completed runs and return to menu, never during active play; Bridge owns ad frequency. There are no rewarded ads, payments, external account buttons or online leaderboards. Scores in the game are personal run history.

Language: English only, with English fallback selected from platform.language. Declare only English. Mobile hints use touch wording and starting a run requests fullscreen where the browser permits it.

Before publication: run Playgama hosted QA for ads (shown/skipped/error), platform pause/mute, reloading saved progress and real mobile fullscreen/orientations. A local mock test cannot prove hosted cloud sync or ad delivery. No publication is performed by building this ZIP.

Verification: 11 automated tests passed. The production build was opened with the official Bridge CDN runtime on localhost; startup, gameplay, pause, saved orbit preference across reload, and return-to-menu fallback were checked without console errors. Hosted ad delivery and cross-device cloud sync remain to be checked in Playgama preview.
