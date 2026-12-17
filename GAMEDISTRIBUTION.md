# GameDistribution build

Branch: codex/gamedistribution. Standalone main base; no other platform SDKs.
Game ID: 507a67e2466548eeb97dd84f1d0a7331 (portal entry 82721).

Loads the official CDN SDK once at page startup, queues events until the application
bridge mounts, then handles SDK_GAME_PAUSE/SDK_GAME_START. Pauses the Pixi ticker and
blocks input during ads; temporary audio mute preserves the player's own setting.
Visibility is a separate pause reason. Manual pause survives SDK interruptions.

Pre-roll: click/tap Start Run, Daily, or Launch Trial. Mid-roll: Replay, Hangar,
and Menu on the finished-run screen, plus perk selection after even-numbered waves.
No automatic or timer-triggered ads. Missing SDK, rejected ads, and ad errors allow
continuation. Duplicate clicks are blocked. Rewarded ads are not implemented.

Build: npm test; npm run build; ZIP dist contents with index.html at archive root.
Activation requires a full test pre-roll in the GD portal iframe without skipping.
No personal data collection, external analytics, outgoing links, or other ad SDKs.

Sources:
https://gamedistribution.com/developers/sdk/html5/
https://developer.gamedistribution.com/quality-guidelines
