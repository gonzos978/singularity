# First minute implementation plan

Goal: improve comprehension and feedback in the opening minute.
Architecture: GState owns pacing, match progress and breach timing; Renderer owns target and breach markers; a small React overlay owns ammo and coaching.
Tech stack: React, PixiJS, Vite.

- [ ] Adjust standard opening wave configuration, paired colors and basic match bounty in GState.
- [ ] Add game-state coaching snapshots and a readable ammo/coaching overlay.
- [ ] Highlight the trajectory target and breach location in Renderer; preserve the failed board for 1.8 seconds.
- [ ] Build with npm run build; exercise actual matching, swapping, pausing, failure and portrait layout in the browser.
- [ ] Verify standard pacing versus daily/trial/mutator runs with deterministic state checks.
