export type EncounterFormation = "wedge" | "wall" | "pincer" | "spiral" | "column" | "crossfire";
export type EncounterHazard =
  | "debris"
  | "minefield"
  | "ice-shard"
  | "vine-pod"
  | "turret-line"
  | "crystal-gate"
  | "satellite-grid"
  | "lava-plume"
  | "depth-charge"
  | "searchlight"
  | "rail-barrier"
  | "wreckage"
  | "shield-pylon"
  | "blast-door"
  | "decoy-core";

export interface EncounterBeat {
  at: number;
  formation: EncounterFormation;
  hazard: EncounterHazard;
  radio: string;
}

export interface EncounterProfile {
  label: string;
  beats: [EncounterBeat, EncounterBeat, EncounterBeat];
}

const beat = (at: number, formation: EncounterFormation, hazard: EncounterHazard, radio: string): EncounterBeat => ({
  at, formation, hazard, radio,
});

export const RAIL_ENCOUNTERS = {
  border_blockade: { label: "BLOCKADE RUN", beats: [
    beat(0.16, "wedge", "debris", "Carrier screen ahead—break the wedge."),
    beat(0.37, "wall", "turret-line", "Refinery guns are sealing the lane."),
    beat(0.62, "pincer", "minefield", "Pincer attack. Roll through the mine seam!"),
  ] },
  shard_storm: { label: "SHARD STORM", beats: [
    beat(0.15, "column", "debris", "Ore column tumbling across the route."),
    beat(0.39, "spiral", "minefield", "Cutters spiraling out of the rock field."),
    beat(0.64, "crossfire", "debris", "Navigation pulse opens between the shards."),
  ] },
  monolith_basin: { label: "LIVING BASIN", beats: [
    beat(0.17, "spiral", "vine-pod", "The basin is launching seed pods."),
    beat(0.40, "pincer", "vine-pod", "Hostiles around the trapped squadron!"),
    beat(0.63, "crossfire", "vine-pod", "Roots are closing over the relay."),
  ] },
  frost_infiltration: { label: "WHITEOUT", beats: [
    beat(0.15, "wall", "ice-shard", "Ice wall emerging through the storm."),
    beat(0.38, "pincer", "ice-shard", "False friendlies breaking formation."),
    beat(0.61, "spiral", "minefield", "Heat-seeking mines in the whiteout."),
  ] },
  titan_recovery: { label: "RUIN CHASE", beats: [
    beat(0.14, "column", "turret-line", "Ridge batteries walking fire toward us."),
    beat(0.36, "wall", "rail-barrier", "Ruined gate across the skimmer lane."),
    beat(0.65, "pincer", "debris", "Bone fighters rising from both flanks."),
  ] },
  glass_gauntlet: { label: "CRYSTAL GAUNTLET", beats: [
    beat(0.16, "wedge", "crystal-gate", "Crystal gate—pick the open side."),
    beat(0.41, "column", "crystal-gate", "The canyon is folding into our path."),
    beat(0.64, "crossfire", "turret-line", "Ridgeline crossfire. Stay low!"),
  ] },
  orbital_siege: { label: "PERIMETER SIEGE", beats: [
    beat(0.15, "crossfire", "satellite-grid", "First assault wave warping inside the grid."),
    beat(0.38, "spiral", "minefield", "Bombers have seeded the station orbit."),
    beat(0.66, "pincer", "satellite-grid", "Final wave on opposite bearings!"),
  ] },
  magma_brood: { label: "CALDERA DESCENT", beats: [
    beat(0.17, "wedge", "lava-plume", "Lava plume rising under the flight path."),
    beat(0.39, "spiral", "vine-pod", "Brood fighters hatching in the vents."),
    beat(0.63, "wall", "lava-plume", "The furnace mouth is erupting."),
  ] },
  abyssal_trench: { label: "SONAR DESCENT", beats: [
    beat(0.14, "column", "depth-charge", "Depth charges descending through the thermal layer."),
    beat(0.40, "spiral", "vine-pod", "Bioluminescent hunters on sonar."),
    beat(0.66, "pincer", "depth-charge", "Pressure mines closing from both walls."),
  ] },
  meridian_stealth: { label: "LOW-ALTITUDE RAID", beats: [
    beat(0.16, "column", "searchlight", "Searchlight sweep—stay beneath the beam."),
    beat(0.37, "pincer", "turret-line", "Coastal batteries have our altitude."),
    beat(0.62, "wedge", "searchlight", "Refinery patrol forming over the last light."),
  ] },
  foundry_pursuit: { label: "FOUNDRY EXPRESS", beats: [
    beat(0.14, "column", "rail-barrier", "Maintenance barrier on the live rail."),
    beat(0.38, "crossfire", "turret-line", "Train turrets traversing to both sides."),
    beat(0.65, "wall", "rail-barrier", "Depot doors closing—shoot the center lane!"),
  ] },
  graveyard_recovery: { label: "GHOST CONVOY", beats: [
    beat(0.17, "spiral", "wreckage", "Wreck field rotating in the ion current."),
    beat(0.39, "pincer", "minefield", "Wreckers uncloaking around the convoy."),
    beat(0.64, "crossfire", "wreckage", "Frigate debris blocking the signal buoy."),
  ] },
  grid_breach: { label: "PYLON BREACH", beats: [
    beat(0.15, "crossfire", "shield-pylon", "Grid nodes energizing on four bearings."),
    beat(0.40, "spiral", "satellite-grid", "Rotation accelerating—match the orbit."),
    beat(0.66, "wall", "shield-pylon", "Shield wall reforming ahead!"),
  ] },
  citadel_trench: { label: "TRENCH ASSAULT", beats: [
    beat(0.14, "column", "blast-door", "First blast door cycling shut."),
    beat(0.38, "crossfire", "turret-line", "Trench batteries firing in sequence."),
    beat(0.65, "wedge", "blast-door", "Final gate—boost through the breach!"),
  ] },
  regent_illusion: { label: "THRONE ILLUSION", beats: [
    beat(0.16, "spiral", "decoy-core", "False cores multiplying across the chamber."),
    beat(0.39, "crossfire", "satellite-grid", "The throne machine is rotating reality."),
    beat(0.67, "pincer", "decoy-core", "Two signatures—only the charged lock can tell."),
  ] },
} satisfies Record<string, EncounterProfile>;

export type EncounterProfileId = keyof typeof RAIL_ENCOUNTERS;

export function getEncounterProfile(id: EncounterProfileId): EncounterProfile {
  return RAIL_ENCOUNTERS[id];
}
