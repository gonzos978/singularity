# GamePix build

Branch: codex/gamepix, based on standalone main.

Uses GamePix JavaScript SDK v3 from the official CDN, before any game/save code.
Manual lifecycle reports all 51 image loads, waits for fonts, reports loaded after
the menu mounts, and signals gameStart when the renderer starts. A local loading
screen has a connection error/retry path.

Pause/resume events freeze the Pixi ticker and block gameplay input and menu actions.
Audio uses a separate platform mute, preserving the player's mute preference.
Document visibility is an independent pause reason, so an ad ending cannot resume
a hidden page. Window blur only clears held movement keys. Manual pause remains set
across platform interruptions. No third-party analytics or other platform SDKs.

Interstitials: player selects a perk after waves 2, 4, 6, 8; player retries a finished
run. No timers, in-play ads, or overlapping requests. No fill/rejections continue the
game. Rewarded ads are not currently offered; no rewarded feature is declared.

Known save keys remain in localStorage; the SDK automatically synchronizes them.
Guest play requires no sign-in. English is the fallback language.

Validation: npm test; npm run build; official SDK Local Dev inspector on localhost,
640x480 iframe, desktop and 390x844 portrait viewport. Live platform QA remains a
separate step after upload. ZIP must contain dist contents with index.html at root.

References:
- https://my.gamepix.com/guidelines/submission
- https://my.gamepix.com/sdk/doc

Hosted preview additionally checks standalone soundOff/soundOn events. These use an
independent mute reason and do not pause gameplay by themselves.
