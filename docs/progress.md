# Progress

- created Phaser/Vite/TypeScript scaffold, scenes, services, data files, and build scripts.
- added player ship, input, combat, projectile manager, and mission assets per design specification.
- built the project (`npm run build`) to confirm the current shader-less implementation; bundle warning noted.
- wired InputService + PlayerShip movement/aiming/primary fire and mission director/missions into `GameplayScene`.
- mission director now tracks objectives/waves, updates HUD text, and responds to combat events for the “destroy fighters” objective.
- added enemy spawn wave, projectile/enemy collision, and pickups with mission + objective integration so kills drive objective progress.
- pickups now heal the player and add salvage into `SaveService`, and that total is displayed on-screen.
