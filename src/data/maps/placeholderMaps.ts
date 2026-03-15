export interface PlaceholderZone {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PlaceholderMap {
  id: string;
  world: { width: number; height: number };
  spawnPoints: Record<string, { x: number; y: number }>;
  checkpoints: Record<string, { x: number; y: number }>;
  zones: PlaceholderZone[];
}

/* Spawn points use corridor-local X (0–480) and world Y spread across the
   16 384-px tall level.  The camera auto-scrolls downward, so lower Y values
   are *later* in the mission (top of the world = end of the level). */

const commonSpawns = {
  spawn_entry: { x: 240, y: 15800 },
  spawn_start: { x: 240, y: 15800 },
  spawn_north: { x: 240, y: 0 },
  spawn_north_east: { x: 360, y: 0 },
  spawn_north_west: { x: 120, y: 0 },
  spawn_east: { x: 420, y: 0 },
  spawn_west: { x: 60, y: 0 },
};

const commonCheckpoints = {
  cp_opening_platform: { x: 240, y: 14500 },
  cp_debris_lane: { x: 240, y: 12000 },
  cp_pre_boss_dock: { x: 240, y: 2000 },
};

const commonZones: PlaceholderZone[] = [
  { id: "start_zone", x: 140, y: 15600, width: 200, height: 200 },
  { id: "mid_zone", x: 60, y: 8000, width: 360, height: 400 },
  { id: "boss_zone", x: 30, y: 800, width: 420, height: 400 },
  { id: "rescue_zone", x: 60, y: 6000, width: 200, height: 300 },
];

export const placeholderMaps: Record<string, PlaceholderMap> = {
  border_orbit: {
    id: "border_orbit",
    world: { width: 480, height: 16384 },
    spawnPoints: {
      ...commonSpawns,
      dock_left: { x: 100, y: 0 },
      dock_right: { x: 380, y: 0 },
      canyon_left: { x: 80, y: 0 },
      canyon_right: { x: 400, y: 0 },
      tower_one: { x: 130, y: 0 },
      tower_two: { x: 350, y: 0 },
      relay_center: { x: 240, y: 0 },
      sniper_perch: { x: 240, y: 0 },
      reactor_center: { x: 240, y: 0 },
      trench_left: { x: 80, y: 0 },
      trench_right: { x: 400, y: 0 },
      relay_ring: { x: 240, y: 0 },
      core_wing_left: { x: 140, y: 0 },
      core_wing_right: { x: 340, y: 0 },
      core_center: { x: 240, y: 0 },
    },
    checkpoints: { ...commonCheckpoints, cp_canyon_gate: { x: 240, y: 14500 }, cp_crystal_bridge: { x: 240, y: 10000 }, cp_burrow_arena: { x: 240, y: 2000 } },
    zones: commonZones,
  },
  glass_canyon: {
    id: "glass_canyon",
    world: { width: 480, height: 16384 },
    spawnPoints: {
      ...commonSpawns,
      // Canyon: narrower spawn lanes, enemies funnel through tight gaps
      dock_left: { x: 120, y: 0 },
      dock_right: { x: 360, y: 0 },
      canyon_left: { x: 60, y: 0 },
      canyon_right: { x: 420, y: 0 },
      tower_one: { x: 160, y: 0 },
      tower_two: { x: 320, y: 0 },
      relay_center: { x: 240, y: 0 },
      sniper_perch: { x: 200, y: 0 },
      reactor_center: { x: 280, y: 0 },
      trench_left: { x: 100, y: 0 },
      trench_right: { x: 380, y: 0 },
      relay_ring: { x: 240, y: 0 },
      core_wing_left: { x: 150, y: 0 },
      core_wing_right: { x: 330, y: 0 },
      core_center: { x: 240, y: 0 },
    },
    checkpoints: { ...commonCheckpoints, cp_canyon_gate: { x: 240, y: 14500 }, cp_crystal_bridge: { x: 240, y: 10000 }, cp_burrow_arena: { x: 240, y: 2000 } },
    zones: [
      { id: "start_zone", x: 160, y: 15600, width: 160, height: 200 },
      { id: "mid_zone", x: 80, y: 8000, width: 320, height: 400 },
      { id: "boss_zone", x: 50, y: 800, width: 380, height: 400 },
      { id: "rescue_zone", x: 80, y: 6000, width: 180, height: 300 },
    ],
  },
  verdant_monolith: {
    id: "verdant_monolith",
    world: { width: 480, height: 16384 },
    spawnPoints: {
      ...commonSpawns,
      // Bio-organic: spread spawns widely across organic structure
      dock_left: { x: 70, y: 0 },
      dock_right: { x: 410, y: 0 },
      canyon_left: { x: 50, y: 0 },
      canyon_right: { x: 430, y: 0 },
      tower_one: { x: 110, y: 0 },
      tower_two: { x: 370, y: 0 },
      relay_center: { x: 240, y: 0 },
      sniper_perch: { x: 300, y: 0 },
      reactor_center: { x: 180, y: 0 },
      trench_left: { x: 90, y: 0 },
      trench_right: { x: 390, y: 0 },
      relay_ring: { x: 240, y: 0 },
      core_wing_left: { x: 120, y: 0 },
      core_wing_right: { x: 360, y: 0 },
      core_center: { x: 240, y: 0 },
    },
    checkpoints: { ...commonCheckpoints, cp_ruin_entry: { x: 240, y: 14800 }, cp_scan_circle: { x: 240, y: 10000 }, cp_heart_grove: { x: 240, y: 2000 } },
    zones: [
      { id: "start_zone", x: 120, y: 15600, width: 240, height: 200 },
      { id: "mid_zone", x: 40, y: 8000, width: 400, height: 400 },
      { id: "boss_zone", x: 20, y: 800, width: 440, height: 400 },
      { id: "rescue_zone", x: 80, y: 6000, width: 240, height: 300 },
    ],
  },
  nebula_graveyard: {
    id: "nebula_graveyard",
    world: { width: 480, height: 16384 },
    spawnPoints: {
      ...commonSpawns,
      // Graveyard: staggered asymmetric spawns among wreckage
      dock_left: { x: 90, y: 0 },
      dock_right: { x: 350, y: 0 },
      canyon_left: { x: 70, y: 0 },
      canyon_right: { x: 440, y: 0 },
      tower_one: { x: 150, y: 0 },
      tower_two: { x: 380, y: 0 },
      relay_center: { x: 220, y: 0 },
      sniper_perch: { x: 400, y: 0 },
      reactor_center: { x: 260, y: 0 },
      trench_left: { x: 60, y: 0 },
      trench_right: { x: 420, y: 0 },
      relay_ring: { x: 200, y: 0 },
      core_wing_left: { x: 130, y: 0 },
      core_wing_right: { x: 370, y: 0 },
      core_center: { x: 260, y: 0 },
    },
    checkpoints: { ...commonCheckpoints, cp_wreck_entry: { x: 240, y: 14800 }, cp_minefield: { x: 240, y: 10000 }, cp_ghost_drydock: { x: 240, y: 2000 } },
    zones: [
      { id: "start_zone", x: 130, y: 15600, width: 220, height: 200 },
      { id: "mid_zone", x: 50, y: 8000, width: 380, height: 400 },
      { id: "boss_zone", x: 30, y: 800, width: 420, height: 400 },
      { id: "rescue_zone", x: 70, y: 6000, width: 220, height: 300 },
    ],
  },
  magma_hive: {
    id: "magma_hive",
    world: { width: 480, height: 16384 },
    spawnPoints: {
      ...commonSpawns,
      // Volcanic: tight central spawns with flanking positions
      dock_left: { x: 80, y: 0 },
      dock_right: { x: 400, y: 0 },
      canyon_left: { x: 100, y: 0 },
      canyon_right: { x: 380, y: 0 },
      tower_one: { x: 170, y: 0 },
      tower_two: { x: 310, y: 0 },
      relay_center: { x: 240, y: 0 },
      sniper_perch: { x: 140, y: 0 },
      reactor_center: { x: 240, y: 0 },
      trench_left: { x: 110, y: 0 },
      trench_right: { x: 370, y: 0 },
      relay_ring: { x: 240, y: 0 },
      core_wing_left: { x: 160, y: 0 },
      core_wing_right: { x: 320, y: 0 },
      core_center: { x: 240, y: 0 },
    },
    checkpoints: { ...commonCheckpoints, cp_hive_entry: { x: 240, y: 14800 }, cp_reactor_lift: { x: 240, y: 10000 }, cp_furnace_chamber: { x: 240, y: 2000 } },
    zones: [
      { id: "start_zone", x: 150, y: 15600, width: 180, height: 200 },
      { id: "mid_zone", x: 70, y: 8000, width: 340, height: 400 },
      { id: "boss_zone", x: 40, y: 800, width: 400, height: 400 },
      { id: "rescue_zone", x: 100, y: 6000, width: 200, height: 300 },
    ],
  },
  citadel_run: {
    id: "citadel_run",
    world: { width: 480, height: 16384 },
    spawnPoints: {
      ...commonSpawns,
      // Fortress: offset spawns, enemies approach from both flanks
      dock_left: { x: 60, y: 0 },
      dock_right: { x: 420, y: 0 },
      canyon_left: { x: 40, y: 0 },
      canyon_right: { x: 440, y: 0 },
      tower_one: { x: 100, y: 0 },
      tower_two: { x: 380, y: 0 },
      relay_center: { x: 240, y: 0 },
      sniper_perch: { x: 340, y: 0 },
      reactor_center: { x: 240, y: 0 },
      trench_left: { x: 50, y: 0 },
      trench_right: { x: 430, y: 0 },
      relay_ring: { x: 240, y: 0 },
      core_wing_left: { x: 100, y: 0 },
      core_wing_right: { x: 380, y: 0 },
      core_center: { x: 240, y: 0 },
    },
    checkpoints: { ...commonCheckpoints, cp_outer_wall: { x: 240, y: 14800 }, cp_relay_ring: { x: 240, y: 10000 }, cp_command_core: { x: 240, y: 2000 } },
    zones: [
      { id: "start_zone", x: 120, y: 15600, width: 240, height: 200 },
      { id: "mid_zone", x: 30, y: 8000, width: 420, height: 400 },
      { id: "boss_zone", x: 20, y: 800, width: 440, height: 400 },
      { id: "rescue_zone", x: 40, y: 6000, width: 280, height: 300 },
    ],
  },
};
