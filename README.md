# Cloudgarden Courier

Cloudgarden Courier is a complete one-button browser game built with Phaser 3, React, HTML, CSS, and TypeScript. You pilot a flower-rotor courier craft through procedurally assembled floating gardens, deliver magical cargo, wake sleeping plants, find secret routes, rescue cloud creatures, and restore a six-location world map.

The project has no backend and stores progress locally in the browser. It includes live-synthesized music, procedural scenery, and an original illustrated route atlas, so it runs without downloading third-party media.

## Features

- Mission deliveries, endless flight, and a deterministic daily challenge
- Cargo-specific weight, handling, and fragility
- Growing friendly and hostile plants, wind currents, secret routes, rescues, bonus blooms, weather, ruins, waterfalls, vines, and thorns
- Eight functional power-ups, including three route pickups: Tailwind Feather, Bubble Bloom, and Time Dew
- Three horizontal speed profiles (slow, normal, and expert) plus adjustable rise sensitivity
- Five seasonal routes, four original Storybook Legends, and five original Animated Dreamways with route-specific illustrated characters, scenery, objectives, palettes, and music
- Three-star ratings, local high scores, best-distance ghost, achievements, statistics, cosmetics, upgrades, a garden almanac, and a restored-garden map
- Keyboard/mouse, laptop touchpad, and mobile control modes saved to `localStorage`
- Safe-area-aware portrait and landscape layouts, fullscreen, independent audio controls, reduced motion, colorblind-friendly indicators, difficulty settings, and screen-shake control
- Exportable/importable local save data
- Optional Google account sign-in through the site's existing Firebase Authentication project
- Procedural fallback art loaded through an extensible asset manifest

## Project structure

```text
app/
  game/
    scenes/GameScene.ts       Phaser gameplay and procedural encounters
    GameShell.tsx             menus, HUD, settings, progression, and overlays
    proceduralArt.ts          procedural scenery and illustrated atlas cropping
    themedRoutes.ts           storybook, animation, and combined route data
    audio.ts                  Web Audio music, ambience, rotor, and effects
    config.ts                 balancing values, cargo, powers, achievements
    missions.ts               mission, plant, and creature data
    save.ts                   local save, progression, export, and import
    events.ts                 React ↔ Phaser event bridge
    createGame.ts             Phaser configuration
  globals.css                 complete responsive visual system
public/assets/route-sprite-atlas.png  original illustrated themed-route art
public/assets/manifest.json   replaceable art and audio manifest
ASSET_REPLACEMENT.md          custom artwork and audio guide
.github/workflows/            GitHub Pages deployment
```

## Run locally

Requirements: Node.js 22 or newer and pnpm 11.

```bash
pnpm install
pnpm dev
```

Open the local URL printed in the terminal. The first click or tap unlocks browser audio.

Create a production build with:

```bash
pnpm build
```

Create the standalone static GitHub Pages output with:

```bash
pnpm build:pages
```

The static site is written to `out/` and can be served by any static file host.

## Deploy to GitHub Pages

1. Push this project to a GitHub repository whose default branch is `main`.
2. In the repository, open **Settings → Pages**.
3. Set **Source** to **GitHub Actions**.
4. Push to `main` or run the **Deploy Cloudgarden Courier to GitHub Pages** workflow manually.

The workflow automatically computes the repository subpath, builds a static export, uploads `out/`, and deploys it. Repositories named `username.github.io` are handled without a subpath.

For the `dannysiu/helicloud` repository, the configured custom-domain project URL is `https://dannysiudata.com/helicloud/`.

## Google sign-in

The courier desk offers optional **Sign in with Gmail or Google** using Firebase Authentication. It reuses the Firebase web app already configured for `dannysiudata.com`. Authentication identifies the current player but does not upload game progress: saves remain in that browser's local storage and can still be moved with the export/import tool.

## Balancing and content

All flight physics, difficulty multipliers, spawn timing, gap sizes, and scoring live in `app/game/config.ts`. Mission distances, cargo, objectives, unlock thresholds, and weather are in `app/game/missions.ts`. Changes are immediately visible during local development.

## Custom assets

See [ASSET_REPLACEMENT.md](./ASSET_REPLACEMENT.md). Every manifest slot is optional; missing custom art or audio falls back gracefully to the included procedural presentation.

## Save data

Progress is stored under `cloudgarden-courier-save-v1` in browser `localStorage`. The settings screen can export it as a portable text code and import it on another device. No personal information or analytics are collected.
