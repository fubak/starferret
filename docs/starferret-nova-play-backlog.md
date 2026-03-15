# Starferret Backlog From Nova Play Comparison

## Goal
Use the strongest ideas from `nova-play` to improve `starferret` without turning our game into a free-roam shooter.

`nova-play` is strongest in four places:
- world density
- destruction and aftermath
- combat telegraphing and projectile identity
- moment-to-moment player feedback

`starferret` should borrow those strengths while keeping its own mission-based vertical-scroll structure.

## What To Copy vs What To Avoid

### Copy
- dense parallax backgrounds with rare landmark objects
- stronger enemy silhouettes and clearer projectile families
- more debris, wreckage, and destruction persistence
- better HUD art and warning indicators
- stronger shield, boost, charge, and low-health feedback
- encounter telegraphs before dangerous attacks

### Avoid
- free-roam exploration loop
- cargo-grid inventory as the main progression layer
- player-centered open-field asteroid survival as the core structure
- shop/event wandering between encounters

## Priority Order
1. Environment density and landmark passes
2. Enemy death debris and wreck aftermath
3. Projectile and telegraph FX families
4. Player presentation and state feedback
5. HUD art pass and warning language
6. Enemy silhouette expansion and more readable attack states

## Phase 1: Environment Density

### Why
Our current missions have the right structure, but the visual space can still read as empty. `nova-play` solves this with layered starfields, rare large objects, and persistent world clutter.

### Files To Edit
- [C:\github\starferret\src\game\scenes\GameplayScene.ts](C:\github\starferret\src\game\scenes\GameplayScene.ts)
- [C:\github\starferret\src\game\systems\EnvironmentRenderer.ts](C:\github\starferret\src\game\systems\EnvironmentRenderer.ts)
- [C:\github\starferret\src\game\config\assetRegistry.ts](C:\github\starferret\src\game\config\assetRegistry.ts)
- [C:\github\starferret\src\data\maps\placeholderMaps.ts](C:\github\starferret\src\data\maps\placeholderMaps.ts)

### Work
- Add 5 to 7 depth bands for starfields instead of relying mostly on simple background treatment.
- Add rare, oversized background objects per mission:
  - derelict frigates
  - comm towers
  - crystal spines
  - vine monoliths
  - molten vents
  - citadel superstructure
- Add mission-edge clutter props that scroll by:
  - debris chunks
  - cargo wreckage
  - antennas
  - broken station ribs
- Add landmark passes every 20 to 40 seconds so each mission has at least 3 memorable visual beats.
- Add subtle speed streaking during boost or fast scroll sections.

### Asset Work
- Expand `props` in the asset registry with mission-specific landmarks.
- Add near-field and mid-field clutter atlases or individual sprites.
- Add at least one rare "hero landmark" per mission.

### Acceptance
- Every mission has a recognizable visual identity within 10 seconds.
- No mission plays longer than 20 seconds without a new landmark, hazard cluster, or environment beat.
- Backgrounds feel layered on 1080p and 4K displays.

## Phase 2: Destruction And Aftermath

### Why
`nova-play` feels good because enemies and objects do not simply vanish. They split, fragment, and leave brief remains. Our combat will feel more expensive immediately if kills leave a readable aftermath.

### Files To Edit
- [C:\github\starferret\src\game\systems\FXSystem.ts](C:\github\starferret\src\game\systems\FXSystem.ts)
- [C:\github\starferret\src\game\systems\CombatSystem.ts](C:\github\starferret\src\game\systems\CombatSystem.ts)
- [C:\github\starferret\src\game\entities\enemies\EnemyShip.ts](C:\github\starferret\src\game\entities\enemies\EnemyShip.ts)
- [C:\github\starferret\src\game\entities\enemies\Boss.ts](C:\github\starferret\src\game\entities\enemies\Boss.ts)
- [C:\github\starferret\src\game\scenes\GameplayScene.ts](C:\github\starferret\src\game\scenes\GameplayScene.ts)

### Work
- Add death debris shards by enemy class:
  - swarm: 2 to 3 shards
  - light fighters: 3 to 5 shards
  - bomber/turret/sniper: 5 to 8 shards
  - ace/engineer: 6 to 10 shards plus a core flash
- Add temporary wreck husks that drift for 0.5 to 1.5 seconds after death.
- Add boss armor-shed bursts on phase changes.
- Add shield-break effect separate from hull-break effect.
- Add salvage burst trails so kills feel more rewarding.

### Asset Work
- Create broken variants or debris shards for:
  - player ship
  - all enemy families
  - bosses
- Add hull fragment sprites and scorch overlays.

### Acceptance
- Kills leave readable debris in all quality tiers.
- Elite and boss kills feel materially bigger than standard kills.
- Shield break, hull break, and boss phase break each have distinct visuals.

## Phase 3: Projectile Identity And Telegraphs

### Why
Our combat logic is in decent shape, but dangerous attacks are not always visually distinct enough. `nova-play` makes beams, bursts, rockets, and charged attacks obvious before and during fire.

### Files To Edit
- [C:\github\starferret\src\game\systems\CombatSystem.ts](C:\github\starferret\src\game\systems\CombatSystem.ts)
- [C:\github\starferret\src\game\systems\ProjectileManager.ts](C:\github\starferret\src\game\systems\ProjectileManager.ts)
- [C:\github\starferret\src\game\systems\FXSystem.ts](C:\github\starferret\src\game\systems\FXSystem.ts)
- [C:\github\starferret\src\game\entities\enemies\EnemyShip.ts](C:\github\starferret\src\game\entities\enemies\EnemyShip.ts)
- [C:\github\starferret\src\game\entities\enemies\Boss.ts](C:\github\starferret\src\game\entities\enemies\Boss.ts)
- [C:\github\starferret\src\game\config\assetRegistry.ts](C:\github\starferret\src\game\config\assetRegistry.ts)

### Work
- Split projectile visuals into stronger families:
  - needle bolts
  - plasma orbs
  - bomb globs
  - beam lances
  - flak rounds
  - homing missiles
  - support drone bolts
- Add telegraph layers before high-threat attacks:
  - sniper line
  - boss warning reticle
  - lane marker for bombardment
  - radial marker before EMP or burst attacks
- Add distinct hit effects:
  - shield hit
  - armor scrape
  - hull puncture
  - boss weakpoint hit
- Add missile trails, beam charge glows, and launch smoke.

### Asset Work
- Expand `projectiles` and `fx` asset groups.
- Add warning glyphs, targeting lines, and impact variants.

### Acceptance
- A player can identify threat type by projectile silhouette and pre-fire cue alone.
- Boss attacks have a visible tell before major damage windows.
- Charge shots and support weapons feel visually premium instead of functional-only.

## Phase 4: Player Presentation And State Feedback

### Why
Our player mechanics are there, but visual state feedback is still thin compared to the best parts of `nova-play`. The ship should instantly communicate shield status, charge level, damage state, and movement state.

### Files To Edit
- [C:\github\starferret\src\game\entities\player\PlayerShip.ts](C:\github\starferret\src\game\entities\player\PlayerShip.ts)
- [C:\github\starferret\src\game\systems\FXSystem.ts](C:\github\starferret\src\game\systems\FXSystem.ts)
- [C:\github\starferret\src\game\scenes\GameplayScene.ts](C:\github\starferret\src\game\scenes\GameplayScene.ts)
- [C:\github\starferret\src\game\config\assetRegistry.ts](C:\github\starferret\src\game\config\assetRegistry.ts)

### Work
- Add shield overlay sprite or ring.
- Add engine-thrust variants for:
  - idle drift
  - active thrust
  - dodge
  - forward boost
- Add charge-stage glow rings.
- Add low-health smoke, flicker, and warning pulse.
- Add support-mode identity:
  - missile mode = rack glow
  - EMP mode = electric ring
  - drone mode = companion deployment light
- Add damage flash with better color language:
  - cyan for shield
  - orange/red for hull

### Asset Work
- Add player shield overlay.
- Add thrust sheets or layered thruster FX.
- Add charge aura and critical-state overlays.

### Acceptance
- A player can tell current shield state, charge state, and support mode without reading HUD text.
- Movement states feel different visually even when mechanics stay unchanged.

## Phase 5: HUD Art Pass

### Why
Our HUD is responsive and functional, but still too plain. `nova-play` shows how much value comes from authored bars, panels, icons, and warning language.

### Files To Edit
- [C:\github\starferret\src\game\ui\HudSceneGraph.ts](C:\github\starferret\src\game\ui\HudSceneGraph.ts)
- [C:\github\starferret\src\game\ui\HealthBar.ts](C:\github\starferret\src\game\ui\HealthBar.ts)
- [C:\github\starferret\src\game\scenes\MainMenuScene.ts](C:\github\starferret\src\game\scenes\MainMenuScene.ts)
- [C:\github\starferret\src\game\scenes\BriefingScene.ts](C:\github\starferret\src\game\scenes\BriefingScene.ts)
- [C:\github\starferret\src\game\scenes\PauseScene.ts](C:\github\starferret\src\game\scenes\PauseScene.ts)
- [C:\github\starferret\src\game\scenes\ResultsScene.ts](C:\github\starferret\src\game\scenes\ResultsScene.ts)
- [C:\github\starferret\src\game\config\assetRegistry.ts](C:\github\starferret\src\game\config\assetRegistry.ts)

### Work
- Replace plain rectangles and text blocks with framed panels and icon-led readouts.
- Add support icons next to current support mode and cooldown.
- Add a more authored boss bar and phase indicator.
- Add critical warnings:
  - incoming sniper shot
  - low health
  - shield offline
  - boss phase shift
- Add mission objective panel treatment so the HUD looks integrated, not developer-facing.

### Asset Work
- Expand `ui` asset group with:
  - panel frames
  - bar caps
  - combo badges
  - alert borders
  - support icons
  - boss marker treatment

### Acceptance
- HUD remains readable at 1080p, 1440p, and 4K.
- HUD looks authored rather than debug-like.
- Important warnings are readable without overpowering the playfield.

## Phase 6: Enemy Presentation And Attack States

### Why
`nova-play` benefits from enemies that read as intentional actors, not just targets. Our AI should stay compatible with a vertical scroller, but become more legible in silhouette and attack rhythm.

### Files To Edit
- [C:\github\starferret\src\game\entities\enemies\EnemyShip.ts](C:\github\starferret\src\game\entities\enemies\EnemyShip.ts)
- [C:\github\starferret\src\game\entities\enemies\Boss.ts](C:\github\starferret\src\game\entities\enemies\Boss.ts)
- [C:\github\starferret\src\game\systems\SpawnSystem.ts](C:\github\starferret\src\game\systems\SpawnSystem.ts)
- [C:\github\starferret\src\data\enemies.json](C:\github\starferret\src\data\enemies.json)
- [C:\github\starferret\src\data\bosses.json](C:\github\starferret\src\data\bosses.json)
- [C:\github\starferret\src\game\config\assetRegistry.ts](C:\github\starferret\src\game\config\assetRegistry.ts)

### Work
- Give each enemy family a clearer pose and silhouette role:
  - needle = thin chaser
  - pike = hard-burst striker
  - bomber = heavy drop craft
  - turret = anchored suppressor
  - sniper = long, glass-cannon silhouette
  - swarm = tiny fast nuisance
  - ace = aggressive elite duelist
  - engineer = support/control ship
- Add readable attack-state sequencing:
  - enter
  - line up
  - telegraph
  - fire
  - recover
- Add sprite-level cues for firing state:
  - muzzle glow
  - charge color
  - recoil shift
  - warning light blink

### Asset Work
- Add alternate variants for each enemy family so waves do not feel copy-pasted.
- Add weapon glow overlays or animated emissive frames for charge states.

### Acceptance
- Enemy role is readable from silhouette and pre-fire behavior.
- Elites feel visually distinct from standard enemies without changing their core function.

## Supporting Asset Backlog

### Must-Have Sprite Categories
- enemy debris shards
- boss weakpoint break states
- wreck husks
- lane telegraph markers
- beam target line graphics
- missile smoke and exhaust
- shield overlay and shield-break flashes
- critical damage overlays
- environment landmark props
- enhanced HUD frames and support icons

### Nice-To-Have Categories
- animated heat shimmer for magma missions
- additive nebula wisps
- drifting salvage cables and wreck sparks
- off-screen warning arrows for bosses and hazards

## Suggested Execution Order
1. Environment density and landmark props
2. Destruction and debris
3. Projectile/telegraph FX
4. Player state feedback
5. HUD art pass
6. Enemy silhouette and attack-state polish

## Recommended First PR

### Scope
- environment landmark pass
- debris and wreck aftermath pass
- telegraph FX pass

### Files
- [C:\github\starferret\src\game\systems\EnvironmentRenderer.ts](C:\github\starferret\src\game\systems\EnvironmentRenderer.ts)
- [C:\github\starferret\src\game\scenes\GameplayScene.ts](C:\github\starferret\src\game\scenes\GameplayScene.ts)
- [C:\github\starferret\src\game\systems\FXSystem.ts](C:\github\starferret\src\game\systems\FXSystem.ts)
- [C:\github\starferret\src\game\systems\CombatSystem.ts](C:\github\starferret\src\game\systems\CombatSystem.ts)
- [C:\github\starferret\src\game\config\assetRegistry.ts](C:\github\starferret\src\game\config\assetRegistry.ts)

### Why This First
- Highest perceived quality gain
- Lowest risk to mission logic
- Makes every later asset pass more visible and easier to judge

## Notes
- Keep the vertical-scroll lane language. Do not import free-roam combat structure.
- Prefer mission-authored spectacle over systemic wandering.
- Use `nova-play` as a source of presentation ideas, not as a blueprint for progression structure.

