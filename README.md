# SINGULARITY

A space-themed orbital marble shooter built with React, PixiJS, and Vite.

Match three or more orbs, ricochet shots off plasma deflectors, and keep the chain from reaching the event horizon. Explore six sectors, ten-wave runs, perk drafts, upgradeable ships, daily runs, and challenge trials.

## Run locally

Install Node.js, then run:

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite (usually http://localhost:5173).

## Build

```sh
npm run build
npm run preview
```

## Controls

| Action | Control |
| --- | --- |
| Aim and shoot | Mouse and click, or touch and release |
| Swap loaded orb | Space or SWAP |
| Reverse orbit | R, right-click, or FLIP |
| Toggle automatic orbit | O |
| Manual orbit | A/D or arrow keys |
| Pause | P or Escape |

Standard runs include a gentler opening and progressive flight guidance. Daily and challenge runs retain their original difficulty. Progress and settings are stored locally in the browser.

## Project layout

- `src/game/`: game simulation and PixiJS renderer
- `src/screens/`: menus, gameplay, drafts, and results
- `src/components/`: HUD and reusable interface elements
- `src/lib/`: sectors, perks, ships, audio, and persistence
- `public/assets/`: game artwork

## CrazyGames build

Run `npm run build:crazygames` to validate and package `release/singularity-crazygames.zip`. See [submission notes](docs/CRAZYGAMES.md) for remaining release checks.

CrazyGames HTML5 SDK v3 integration is documented in [SDK notes](docs/CRAZYGAMES-SDK.md). Standalone/Firebase builds retain local saves; CrazyGames uses the SDK Data module.
