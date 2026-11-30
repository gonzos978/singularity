# CrazyGames HTML5 v3 integration

The bootstrap loads the official crazygames-sdk-v3.js and awaits SDK.init before rendering React or reading progression. Loading failure on CrazyGames stops startup and offers reload rather than opening a fresh local save. On unsupported standalone/Firebase hosts, local saves remain available.

Data saves: all existing meta, run history, daily scores, statistics, and achievement keys route exclusively to SDK.data in local/CrazyGames environments. No automatic local-to-cloud migration or dual write occurs. Existing cloud data takes priority; this game has not yet been released on CrazyGames. The SDK handles guest/account data switching and page reloads on login. Save failures produce a player-visible message.

Audio: SDK.game.settings.muteAudio and addSettingsChangeListener control a master output gain. Platform mute takes priority over the in-game toggle and immediately silences active audio. User mute preference survives platform mute/unmute changes.

Events: loadingStart/loadingStop bracket artwork loading. gameplayStart fires only after artwork is ready, and on explicit resume or next wave. gameplayStop fires for explicit pause/menu, perk draft, breach/results, and teardown. Focus loss pauses simulation but emits no stop event, as required by the SDK documentation. Event transitions are deduplicated. Ads remain disabled and no ad methods are called.

Submission options must be changed to Yes, using the Data Module from the CrazyGames SDK and platform audio muting enabled. The former LocalStorage selection is no longer appropriate for the CrazyGames build.

Run npm test and npm run build:crazygames. Then verify in the CrazyGames QA preview: lifecycle events on play/pause/draft/resume/results, muteAudio changes including unmute attempts in-game, guest save/reload, signed-in cross-device save, and account switching. Firebase is a standalone environment and cannot prove account cloud synchronization.

Official references: https://docs.crazygames.com/sdk/intro/ https://docs.crazygames.com/sdk/game/ https://docs.crazygames.com/sdk/data/

Verified locally with the real v3 SDK: initialization and Data reads, artwork loading events, gameplay start/pause/resume, SDK save and restore across reload, and forced muteAudio=true remaining muted when the in-game toggle is pressed. Ten automated tests passed, including master-gain muting of active sound and preserving user mute preference. Live account cloud sync still requires the portal QA environment with Data Module enabled.
