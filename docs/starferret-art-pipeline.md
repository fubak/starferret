# Star Ferret Art Pipeline and Budget

## Current Sprite Inventory

These assets are live in `public/assets/sprites/` and loaded by `PreloadScene`:

| File | Source | Size (px) | Display size |
| --- | --- | --- | --- |
| `ship_player.png` | grok HD generation | 1024×1024 | 96×96 |
| `ship_enemy_needle.png` | grok HD generation | 1024×1024 | 64×64 |
| `ship_enemy_pike.png` | grok early-pass generation | 32×32 | default |
| `bg_stars.png` | `gen_sprites.py` (procedural LCG) | 960×540 | full canvas |
| `proj_blaster.png` | `gen_sprites.py` (char grid) | 16×16 | 16×16 |
| `pickup_health.png` | grok early-pass generation | 16×16 | 32×32 |
| `pickup_shield.png` | grok early-pass generation | 16×16 | 32×32 |
| `pickup_boost.png` | grok early-pass generation | 16×16 | 32×32 |

### Sprite generation workflow

**HD ships** — generated with `grok --always-approve -p "<prompt>"`. Key constraints:
- Do not specify pixel dimensions smaller than 512 in the prompt; grok enforces a 512-total-pixel minimum.
- Ask for "at least 256×256" or omit dimensions entirely; grok will default to a large canvas.
- Results are 1024×1024 PNG with transparent backgrounds.
- After generation, copy the output to `public/assets/sprites/<key>.png`.
- In entity code, call `setDisplaySize(w, h)` and `body.setCircle(r, displayW/2 - r, displayH/2 - r)` so the physics circle centers correctly on the scaled visual.

**Procedural assets** — `gen_sprites.py` (pure Python stdlib, gitignored) generates `bg_stars.png` and `proj_blaster.png`. Run with `python3 gen_sprites.py` to regenerate.

---

## Planned Art Direction (Retro Diffusion)

The sections below describe the target art style and Retro Diffusion generation plan for a full production pass. Not yet implemented.

---

## Reference Direction

Primary character reference:

- `https://www.ferretforge.ai/ff_logo.webp`

Observed traits from the provided Ferret Forge image:

- orange / amber fur with darker rust shadows
- slim ferret face with narrow muzzle
- confident mascot expression
- dark sunglasses for promotional poses
- shield-emblem framing that reads as heroic and clean

Use those traits for Sable Voss and for squad branding. Gameplay sprites should usually drop the sunglasses for readability, but menu art and title cards can keep them.

## Visual Rules

- native asset scale stays low-res; render in-game at `4x`
- strong silhouette first, detail second
- keep outlines dark charcoal, not pure black
- one dominant glow color per sprite only
- avoid noisy dithering on gameplay actors
- use transparent backgrounds for all actors, VFX, icons, and pickups

## Core Palette

| Role | Hex |
| --- | --- |
| Fur primary | `#d96b1d` |
| Fur highlight | `#f39a3c` |
| Fur shadow | `#8d3e12` |
| Metal dark | `#1b2430` |
| Metal mid | `#4f5d73` |
| Glow teal | `#4fe3d6` |
| Hazard red | `#ef5a43` |
| UI gold | `#f3c969` |
| Deep space | `#05070b` |

## Retro Diffusion Workflow

### 1. Style Setup

Create one RD Pro user style before bulk generation:

- source reference: the Ferret Forge logo image
- goal: lock fur color, muzzle shape, confidence level, and clean polished pixel rendering
- template type: RD Pro user style via `POST /v1/styles`

Suggested style metadata:

- name: `Star Ferret Core Style`
- icon: `rocket`
- description: `Clean retro sci-fi pixel art for ferret pilots, starfighters, bosses, and mission key art.`
- llm instructions: `Favor orange ferret features, confident ace-pilot body language, clean outlines, controlled highlights, and retro arcade readability.`
- user prompt template: `Retro pixel art for a Star Ferret space shooter: {prompt}. Use bold silhouettes, clear materials, and readable gameplay shapes.`

Note:

- the official Retro Diffusion examples do not list a balance charge for `/v1/styles`
- the budget below covers image generation only

### 2. Generation Rules

- portraits and key art: `RD_PRO`
- isometric bosses and premium hero assets: `RD_PRO`
- mission backdrops: `RD_PLUS`
- tilesets: `RD_TILE`
- animated VFX and 8-direction rotations: animation styles
- pickups and HUD icons: `RD_PLUS` low-res styles

### 3. Post-Processing Rules

- trim transparent bounds consistently
- set a documented pivot for every gameplay sprite
- export atlases by category
- remove single-pixel noise by hand only when it affects readability
- generate normal maps from final approved sprites as a build artifact, not as source art

## Prompt Library

### Hero Portrait

```text
anthropomorphic ferret ace pilot portrait bust, orange fur, narrow muzzle, black nose, confident grin, retro sci-fi flight suit, subtle visor glow, readable dialogue framing, transparent background
```

### Player Ship Rotation

```text
agile ferret squadron interceptor, compact wings, twin engines, orange and gunmetal paint, glowing teal cockpit, readable 8 direction rotation sheet for a retro top-down shooter
```

### Canyon Tileset

```text
orange canyon rock with crystal seams and dusty floor transitions, retro pixel art tileset, playable readability, not noisy
```

### Alien Ruin Scene Object

```text
large alien ruin arch for a retro top-down shooter, readable silhouette, broken stone, glowing teal glyph accents, transparent background
```

### Boss Prompt

```text
large biomechanical war machine boss for an isometric top-down shooter, glowing weak points, layered armor, intimidating silhouette, transparent background
```

### HUD Icon Prompt

```text
retro pixel art icon for charge shot / boost / shield / salvage / missile / objective warning, strong silhouette, transparent background
```

## Asset Manifest

The following scope supports the full six-mission campaign.

| Category | Style | Size | Count | Estimated Cost (USD) | Estimate Source |
| --- | --- | --- | --- | ---: | --- |
| Title logo | `rd_pro__typography` | `256x128` | `1` | `0.220` | Live `check_cost` |
| Main menu key art | `rd_pro__scifi` | `384x216` | `1` | `0.220` | Live `check_cost` |
| Character portraits | `rd_pro__default` | `192x192` | `6` | `1.320` | Live `check_cost` |
| Mission backgrounds | `rd_plus__environment` | `384x216` | `18` | `1.196` | Live `check_cost` |
| UI sheets | `rd_pro__ui_panel` | `256x256` | `2` | `0.440` | Live `check_cost` |
| HUD and gameplay icons | `rd_plus__skill_icon` | `64x64` | `12` | `0.356` | Live `check_cost` |
| Ship rotation sprites | `animation__8_dir_rotation` | `80x80` | `8` | `2.000` | Official pricing fallback |
| Boss sprites | `rd_pro__isometric` | `192x192` | `6` | `1.320` | Live `check_cost` |
| VFX animations | `animation__vfx` | `64x64` | `10` | `0.700` | Live `check_cost` |
| Terrain tilesets | `rd_tile__tileset_advanced` | `32x32` | `5` | `0.500` | Live `check_cost` |
| Large scene objects | `rd_tile__scene_object` | `192x192` | `12` | `0.521` | Live `check_cost` |
| Prop sheets | `rd_fast__game_asset` | `256x256` | `4` | `0.110` | Live `check_cost` |
| Pickups and projectile items | `rd_plus__topdown_item` | `64x64` | `12` | `0.356` | Live `check_cost` |
| **Total** |  |  |  | **`9.259`** | Mixed; see notes |

## Budget Notes

Live account balance check on `2026-03-07`:

- `GET /v1/inferences/credits` returned `{"credits":50,"balance":10.5}`

Interpretation:

- current balance: `$10.50`
- approximate current credits: `50`
- total estimated art budget: `$9.259`
- estimated shortfall before full generation pass: `$0.000`
- projected balance after full generation pass: `$1.241`

Special case:

- `animation__8_dir_rotation` returned `500 Internal Server Error` on `check_cost`
- the estimate for ship rotations therefore falls back to the official Retro Diffusion API pricing note of `$0.25` per image for `animation__8_dir_rotation`

## Generation Order

1. Create the RD Pro user style from the ferret reference.
2. Generate title logo, menu art, and six portraits first.
3. Generate player ship, ally ship, and core enemy rotations.
4. Generate five terrain tilesets and the first mission background set.
5. Generate bosses, large props, pickups, and VFX.
6. Freeze naming, atlas packing, and pivots before code integration.

## Naming Convention

Use lowercase snake case:

- `portrait_sable_voss`
- `ship_player_interceptor_rot8`
- `boss_regent_dreadnought`
- `tileset_glass_canyon`
- `bg_nebula_graveyard_far`
- `vfx_charge_burst`
- `ui_hud_sheet_a`

## Packaging Rules

- `portraits.atlas`
- `ships.atlas`
- `bosses.atlas`
- `props.atlas`
- `pickups.atlas`
- `vfx.atlas`
- `ui.atlas`
- `tilesets/` stay as individual PNGs plus Tiled metadata

## Reproducibility

Use the local helper:

```bash
python3 scripts/estimate_rd_costs.py
```

The script re-runs the estimate against the live API and uses the same fallback for the current `animation__8_dir_rotation` cost-check failure.
