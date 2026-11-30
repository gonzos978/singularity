# CrazyGames Basic Launch preparation

Build the upload with npm ci followed by npm run build:crazygames. Upload release/singularity-crazygames.zip, whose root contains index.html. The ZIP is generated from dist only; dependencies, source, and local documentation are excluded. release/build-report.json records total file count and download size. Build validation rejects missing static assets, root-absolute asset URLs, and external Google Fonts dependencies.

This Basic Launch build integrates the CrazyGames HTML5 v3 SDK for lifecycle events, platform mute, and Data saves. Ads remain disabled. See CRAZYGAMES-SDK.md for integration details and required portal selections.

Compatibility changes: relative Vite base and asset URLs, removed missing menu background, bundled licensed fonts, focus-loss pause, audio unlock on user gestures after interruptions, ignored keyboard auto-repeat for toggles and browser modifier shortcuts, and fixed 60 Hz simulation steps across display refresh rates. Escape does not toggle pause while fullscreen is active; P is always available. Coaching can be skipped.

Before submitting:
- Test the ZIP in CrazyGames preview, including hosted iframe loading and input.
- Confirm all code, art, and sound ownership or licensing.
- Have an independent tester complete a run start to finish.
- Keep mobile disabled until testing on physical mobile devices, including iOS interruption/audio recovery.
- Review submission/ covers (1920x1080, 800x1200, 800x800) and silent 18-second previews (1920x1080, 1080x1620). These are separate from the original promotional trailer.

Official references reviewed 2026-11-30:
https://docs.crazygames.com/requirements/technical/
https://docs.crazygames.com/requirements/gameplay/
https://docs.crazygames.com/requirements/game-covers/

## Verification

Build and ZIP integrity passed. Tested production assets at a nested URL in a 907x510 iframe: all resource requests returned 200. Verified starting play, skipping tips, focus-loss pause, resume, and skip persistence after pause. Node regression tests confirm identical game state after ten seconds at 30, 60, 144, and 165 Hz, plus paused state and capped frame stalls. These checks do not replace the independent complete-run or physical-device tests.
