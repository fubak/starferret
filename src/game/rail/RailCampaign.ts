import type { EncounterProfileId } from "./RailEncounters";
import type { BossProfileId } from "./RailBosses";

export type RailMissionMode = "rail" | "all-range";
export type RailVehicle = "interceptor" | "skimmer" | "submersible";
export type MissionObjectiveType = "destroy" | "collect" | "rescue" | "protect" | "survive" | "charge";
export type BossPattern = "sweep" | "rush" | "radial" | "cloak" | "swarm" | "lattice";

export interface RailMission {
  id: string;
  displayName: string;
  sectorCode: string;
  mode: RailMissionMode;
  vehicle: RailVehicle;
  backgroundKey: string;
  musicKey: string;
  bossName: string;
  bossColor: number;
  bossPattern: BossPattern;
  bossProfile: BossProfileId;
  encounterProfile: EncounterProfileId;
  durationSeconds: number;
  medalHits: number;
  briefing: string;
  objective: string;
  objectiveType: MissionObjectiveType;
  objectiveTarget: number;
  radio: [string, string, string];
  next: string[];
}

export const RAIL_CAMPAIGN: RailMission[] = [
  {
    id: "border_orbit", displayName: "BORDER ORBIT", sectorCode: "FRONTIER 01", mode: "rail", vehicle: "interceptor",
    backgroundKey: "bg_border_orbit_far", musicKey: "music_border_orbit", bossName: "CORSAIR CARRIER", bossColor: 0xff7a2f,
    bossPattern: "sweep", bossProfile: "corsair_carrier", encounterProfile: "border_blockade",
    durationSeconds: 62, medalHits: 80,
    briefing: "The Crown Armada is cutting a path through the orbital refinery. Fly the debris corridor and open the blockade.",
    objective: "Destroy all four route beacons to reveal the hard approach.",
    objectiveType: "destroy", objectiveTarget: 4,
    radio: ["Stay in formation, Sable.", "I have the carrier on scope.", "Try not to scratch the paint."],
    next: ["shard_belt", "verdant_monolith"],
  },
  {
    id: "shard_belt", displayName: "SHARD BELT", sectorCode: "ASTEROID M-4", mode: "rail", vehicle: "interceptor",
    backgroundKey: "bg_nebula_graveyard_far", musicKey: "music_shard_belt", bossName: "CRUSHER ARRAY", bossColor: 0xb7c8dc,
    bossPattern: "rush", bossProfile: "crusher_array", encounterProfile: "shard_storm",
    durationSeconds: 65, medalHits: 100,
    briefing: "The safe lane has collapsed into a storm of tumbling ore and automated cutters. Follow the navigation pulses.",
    objective: "Fly through every navigation gate without losing a wing.",
    objectiveType: "collect", objectiveTarget: 6,
    radio: ["Rocks dead ahead!", "Cutters are hiding in the field.", "I knew we should have taken the scenic route."],
    next: ["frost_relay", "orbital_ambush"],
  },
  {
    id: "verdant_monolith", displayName: "VERDANT MONOLITH", sectorCode: "RELIC WORLD V", mode: "all-range", vehicle: "interceptor",
    backgroundKey: "bg_verdant_monolith_far", musicKey: "music_verdant_monolith", bossName: "VINE SENTINEL", bossColor: 0x4fe38d,
    bossPattern: "swarm", bossProfile: "vine_sentinel", encounterProfile: "monolith_basin",
    durationSeconds: 68, medalHits: 105,
    briefing: "A living weapons platform has rooted itself around the relay. Break into the basin and free the trapped squadron.",
    objective: "Rescue every wingmate before the sentinel wakes.",
    objectiveType: "rescue", objectiveTarget: 3,
    radio: ["Something is tracking us.", "I can see the relay!", "Bogeys behind—turn and burn!"],
    next: ["glass_canyon", "orbital_ambush"],
  },
  {
    id: "frost_relay", displayName: "FROST RELAY", sectorCode: "CRYO MOON F", mode: "all-range", vehicle: "interceptor",
    backgroundKey: "bg_frost_relay", musicKey: "music_frost_relay", bossName: "MIMIC SQUADRON", bossColor: 0x9fe9ff,
    bossPattern: "cloak", bossProfile: "mimic_squadron", encounterProfile: "frost_infiltration",
    durationSeconds: 66, medalHits: 85,
    briefing: "A friendly relay has gone silent beneath a polar storm. Identify the infiltrators before they reach the reactor.",
    objective: "Protect the relay core and expose the disguised ace.",
    objectiveType: "protect", objectiveTarget: 1,
    radio: ["Snow is washing out my scope.", "Those friendlies are not answering.", "Missiles! Someone has a lock!"],
    next: ["titan_wastes"],
  },
  {
    id: "titan_wastes", displayName: "TITAN WASTES", sectorCode: "FORBIDDEN T-7", mode: "rail", vehicle: "skimmer",
    backgroundKey: "bg_titan_wastes", musicKey: "music_titan_wastes", bossName: "BONE GOLEM", bossColor: 0xe6b46f,
    bossPattern: "rush", bossProfile: "bone_golem", encounterProfile: "titan_recovery",
    durationSeconds: 69, medalHits: 110,
    briefing: "Kite is down on the desert world. Take the assault skimmer through the ruins and recover their flight recorder.",
    objective: "Recover all three distress capsules before extraction.",
    objectiveType: "collect", objectiveTarget: 3,
    radio: ["Skimmer controls are live.", "Ground batteries on both ridges.", "That skeleton has a reactor."],
    next: ["broken_foundry"],
  },
  {
    id: "glass_canyon", displayName: "GLASS CANYON", sectorCode: "PLANET KHEPRI", mode: "rail", vehicle: "interceptor",
    backgroundKey: "bg_glass_canyon_far", musicKey: "music_glass_canyon", bossName: "RAZOR MOLE", bossColor: 0xffc04d,
    bossPattern: "rush", bossProfile: "razor_mole", encounterProfile: "glass_gauntlet",
    durationSeconds: 66, medalHits: 95,
    briefing: "Enemy drill columns are surfacing beneath the crystal shelf. Thread the canyon and silence their burrower.",
    objective: "Keep both wings intact through the crystal gates.",
    objectiveType: "survive", objectiveTarget: 1,
    radio: ["Canyon narrows ahead!", "Turrets on the ridgeline.", "That rock just moved."],
    next: ["magma_hive", "abyssal_bloom"],
  },
  {
    id: "orbital_ambush", displayName: "ORBITAL AMBUSH", sectorCode: "OUTPOST K-9", mode: "all-range", vehicle: "interceptor",
    backgroundKey: "bg_border_orbit_mid", musicKey: "music_orbital_ambush", bossName: "SAUCER PRIME", bossColor: 0x6fe6d8,
    bossPattern: "radial", bossProfile: "saucer_prime", encounterProfile: "orbital_siege",
    durationSeconds: 70, medalHits: 150,
    briefing: "A defense outpost is under siege. Hold the perimeter until the station cannon can reacquire the mothership.",
    objective: "Keep the outpost above fifty percent integrity.",
    objectiveType: "protect", objectiveTarget: 1,
    radio: ["Multiple formations warping in.", "The station cannon needs time.", "Now this is a proper furball!"],
    next: ["nebula_graveyard"],
  },
  {
    id: "magma_hive", displayName: "MAGMA HIVE", sectorCode: "CALDERA IX", mode: "rail", vehicle: "interceptor",
    backgroundKey: "bg_magma_hive_far", musicKey: "music_magma_hive", bossName: "BROOD FURNACE", bossColor: 0xff3d2e,
    bossPattern: "swarm", bossProfile: "brood_furnace", encounterProfile: "magma_brood",
    durationSeconds: 72, medalHits: 125,
    briefing: "The Armada is growing fighters inside the planet's mantle. Skim the lava sea and collapse the foundry vents.",
    objective: "Destroy every cooling vent before entering the hive.",
    objectiveType: "destroy", objectiveTarget: 4,
    radio: ["Hull temperature climbing.", "The whole mountain is alive!", "No pressure, but we are melting."],
    next: ["polluted_meridian"],
  },
  {
    id: "abyssal_bloom", displayName: "ABYSSAL BLOOM", sectorCode: "OCEAN A-6", mode: "rail", vehicle: "submersible",
    backgroundKey: "bg_abyssal_bloom", musicKey: "music_abyssal_bloom", bossName: "PEARL LEVIATHAN", bossColor: 0x57d6ff,
    bossPattern: "radial", bossProfile: "pearl_leviathan", encounterProfile: "abyssal_trench",
    durationSeconds: 74, medalHits: 150,
    briefing: "The bioweapon convoy vanished beneath a global ocean. Take the prototype submersible down to the thermal trench.",
    objective: "Use charged sonar shots to illuminate all six samples.",
    objectiveType: "charge", objectiveTarget: 6,
    radio: ["Pressure seals holding.", "Sonar contact—very large.", "Why does the water have teeth?"],
    next: ["polluted_meridian"],
  },
  {
    id: "polluted_meridian", displayName: "POLLUTED MERIDIAN", sectorCode: "OCEAN Z-1", mode: "rail", vehicle: "interceptor",
    backgroundKey: "bg_polluted_meridian", musicKey: "music_polluted_meridian", bossName: "TIDAL REFINERY", bossColor: 0x8fd34f,
    bossPattern: "sweep", bossProfile: "tidal_refinery", encounterProfile: "meridian_stealth",
    durationSeconds: 70, medalHits: 140,
    briefing: "The Armada poisoned a resort world to hide a fuel refinery. Stay below the searchlights and sever the supply line.",
    objective: "Destroy every searchlight for a stealth approach.",
    objectiveType: "destroy", objectiveTarget: 6,
    radio: ["This place used to be beautiful.", "Searchlight sweeping left.", "Let's send them the cleanup bill."],
    next: ["broken_foundry", "nebula_graveyard"],
  },
  {
    id: "broken_foundry", displayName: "BROKEN FOUNDRY", sectorCode: "RAIL WORLD M", mode: "rail", vehicle: "skimmer",
    backgroundKey: "bg_citadel_run_mid", musicKey: "music_broken_foundry", bossName: "IRON CENTIPEDE", bossColor: 0xff9b42,
    bossPattern: "rush", bossProfile: "iron_centipede", encounterProfile: "foundry_pursuit",
    durationSeconds: 75, medalHits: 150,
    briefing: "An armored supply train is carrying the Citadel's shield core. Chase it through the foundry and throw the switches.",
    objective: "Hit all eight track switches to force the train into the depot.",
    objectiveType: "destroy", objectiveTarget: 8,
    radio: ["Target is gaining speed.", "Switch ahead—fire!", "Skimmer versus train. Seems fair."],
    next: ["crown_defense_grid"],
  },
  {
    id: "nebula_graveyard", displayName: "NEBULA GRAVEYARD", sectorCode: "DARK SECTOR N", mode: "rail", vehicle: "interceptor",
    backgroundKey: "bg_nebula_graveyard_far", musicKey: "music_nebula_graveyard", bossName: "WRAITH FRIGATE", bossColor: 0x9d7dff,
    bossPattern: "cloak", bossProfile: "wraith_frigate", encounterProfile: "graveyard_recovery",
    durationSeconds: 70, medalHits: 115,
    briefing: "The missing convoy is drifting inside an ion storm. Recover its black boxes before the wreckers erase the evidence.",
    objective: "Shoot the five signal buoys hidden among the wrecks.",
    objectiveType: "destroy", objectiveTarget: 5,
    radio: ["Sensors are full of ghosts.", "Watch the mines, captain.", "I found the convoy... mostly."],
    next: ["crown_defense_grid", "citadel_run"],
  },
  {
    id: "crown_defense_grid", displayName: "CROWN DEFENSE GRID", sectorCode: "ORBITAL B-0", mode: "all-range", vehicle: "interceptor",
    backgroundKey: "bg_citadel_run_far", musicKey: "music_crown_defense_grid", bossName: "GRID SENTINEL", bossColor: 0xff527d,
    bossPattern: "lattice", bossProfile: "grid_sentinel", encounterProfile: "grid_breach",
    durationSeconds: 76, medalHits: 160,
    briefing: "The fortress shield is anchored to a rotating satellite grid. Split up, breach the pylons, and escape the collapse.",
    objective: "Destroy six shield pylons before the grid completes one orbit.",
    objectiveType: "destroy", objectiveTarget: 6,
    radio: ["Pylons marked on radar.", "Grid rotation accelerating.", "Meet you on the far side."],
    next: ["regent_core"],
  },
  {
    id: "citadel_run", displayName: "CITADEL RUN", sectorCode: "CROWN PRIME", mode: "rail", vehicle: "interceptor",
    backgroundKey: "bg_citadel_run_far", musicKey: "music_citadel_run", bossName: "REGENT DREADNOUGHT", bossColor: 0x55e8ff,
    bossPattern: "lattice", bossProfile: "regent_dreadnought", encounterProfile: "citadel_trench",
    durationSeconds: 78, medalHits: 180,
    briefing: "The hard route is open. Breach the fortress trench and reach the throne core before the blast doors seal.",
    objective: "Reach the core with the whole squadron and both wings intact.",
    objectiveType: "survive", objectiveTarget: 1,
    radio: ["All wings report ready.", "No turning back now.", "Let's make this legendary."],
    next: ["regent_core"],
  },
  {
    id: "regent_core", displayName: "REGENT CORE", sectorCode: "THRONE ZERO", mode: "all-range", vehicle: "interceptor",
    backgroundKey: "bg_citadel_run_near", musicKey: "music_regent_core", bossName: "THE UMBER REGENT", bossColor: 0xf3c969,
    bossPattern: "cloak", bossProfile: "umber_regent", encounterProfile: "regent_illusion",
    durationSeconds: 82, medalHits: 200,
    briefing: "The Armada has nowhere left to run. Enter the throne machine, survive its illusions, and finish the war.",
    objective: "Choose the true core when the Regent splits into decoys.",
    objectiveType: "charge", objectiveTarget: 3,
    radio: ["We are with you, captain.", "Core signature dead ahead.", "Time to collect our fee."],
    next: [],
  },
];

export function getRailMission(id: string | undefined): RailMission {
  return RAIL_CAMPAIGN.find((mission) => mission.id === id) ?? RAIL_CAMPAIGN[0];
}
