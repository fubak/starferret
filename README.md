# Star Ferret

A 2D top-down space shooter built with **Phaser 3** (v3.90+), **TypeScript**, and **Vite**. Play a six-mission campaign with bosses and ranks, or endless **Survival** mode. Meta progression includes ship selection, equipment (wings, drones, expert items), upgrades, and salvage currency stored in the browser.

See [CLAUDE.md](CLAUDE.md) for architecture notes aimed at AI assistants and contributors.

## Prerequisites

- **Node.js** 18 or newer
- **npm** (comes with Node)
- **Python 3** (only if you run the Retro Diffusion asset pipeline)

## Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Vite dev server with hot reload |
| `npm run build` | Production build to `dist/` |
| `npm run build:ci` | Strict asset validation, then build |
| `npm run preview` | Serve the production build locally |

### Asset pipeline (Retro Diffusion)

Assets are generated from `scripts/rd_manifest.json`:

| Command | Description |
|---------|-------------|
| `npm run rd:generate:pass1` | Core sprites (ships, wings, items, etc.) |
| `npm run rd:generate:pass2` | Backgrounds and effects |
| `npm run rd:generate:all` | All manifest entries |
| `npm run rd:validate` | Check PNGs exist and are valid |
| `npm run rd:validate:strict` | Required before `build:ci` |
| `npm run rd:pack` | Pack assets for distribution |

**Optional equipment art:** Wing and expert-item PNGs are registered in `src/game/config/assetRegistry.ts` with `required: false`. After updating the manifest, run:

```bash
npm run rd:generate:pass1
npm run rd:validate
npm run dev
```

Equipment cards in-game will use textures when files exist under `public/assets/images/wings/` and `public/assets/images/items/`.

**Optional boss regen:** `boss_brood` and `boss_regent` prompts in `rd_manifest.json` target strict top-down views. Regenerate via pass1 (or a filtered generate script if available), then `npm run rd:validate:strict` before release builds.

## Scene flow

**Campaign**

```
Boot → Preload → MainMenu → ShipSelect → [Equipment] → Briefing → Gameplay → Results
```

**Survival**

```
MainMenu → ShipSelect (survival) → Survival → Results
```

Pause overlays Gameplay or Survival. Credits and Upgrade Shop are reachable from the main menu.

## Project layout

| Path | Purpose |
|------|---------|
| `src/game/scenes/` | Phaser scenes |
| `src/game/systems/` | Gameplay systems (`PlaySession`, combat, save, spawn, etc.) |
| `src/game/ui/` | HUD, menus, `MenuBackground`, `PanelFrame` |
| `src/game/entities/` | Player, enemies, pickups, projectiles |
| `src/game/config/` | Constants, assets, scaling |
| `src/data/` | JSON content (missions, enemies, ships, weapons) |
| `public/assets/` | Loaded textures and audio |
| `scripts/` | Retro Diffusion generation and validation |

## Save data

Progress is stored in **localStorage** via `SaveService` (`SAVE_VERSION = 4`): campaign unlocks, ranks, salvage, ship/equipment choices, and options (difficulty, motion reduction, quality).

There are **no automated tests** in this repository; use the manual checklist below before releases.

## Manual test checklist

- [ ] `npm run build:ci` completes without errors
- [ ] **Campaign:** Main menu → Ship Select → Equipment → Briefing → Gameplay → Results; clear a wave, see boss warning, collect a pickup, open pause
- [ ] **Survival:** Main menu → Survival → Ship Select (survival banner) → Survival → advance waves → death → Results
- [ ] **Motion reduction:** Enable in options; main menu, briefing, and credits use static or twinkle-only stars and static nebula
- [ ] **Resize:** 1920×1080 and ultrawide; HUD and dialogue remain readable
- [ ] **Equipment art:** After `rd:generate:pass1`, wing/item thumbnails appear (not only fallbacks)
- [ ] **Persistence:** Salvage and rank survive refresh; selected ship carries into the next run
