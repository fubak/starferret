export type BossGeometry =
  | "carrier" | "crusher" | "sentinel" | "mimic" | "golem"
  | "mole" | "saucer" | "furnace" | "leviathan" | "refinery"
  | "centipede" | "frigate" | "grid" | "dreadnought" | "regent";
export type BossFirePattern = "aimed" | "fan" | "radial" | "lattice" | "swarm" | "burst" | "spiral";

export interface BossArmorNode {
  x: number;
  y: number;
  hp: number;
  radius: number;
}

export interface BossProfile {
  geometry: BossGeometry;
  firePattern: BossFirePattern;
  coreHp: number;
  radius: number;
  armor: BossArmorNode[];
  motion: { width: number; height: number; rate: number; depth: number; depthRate: number };
  fireDelay: [number, number];
  phase2At: number;
  phase2FireScale: number;
  phase2Call: string;
}

const node = (x: number, y: number, hp = 110, radius = 42): BossArmorNode => ({ x, y, hp, radius });

export const RAIL_BOSSES = {
  corsair_carrier: { geometry: "carrier", firePattern: "fan", coreHp: 460, radius: 215, armor: [node(-170, 60, 105), node(0, -10, 105), node(170, 60, 105)], motion: { width: 250, height: 55, rate: .00055, depth: 45, depthRate: .0008 }, fireDelay: [520, 790], phase2At: .48, phase2FireScale: .72, phase2Call: "Carrier launch bays open—second wave incoming!" },
  crusher_array: { geometry: "crusher", firePattern: "burst", coreHp: 520, radius: 225, armor: [node(-145, -80, 120), node(145, -80, 120), node(-145, 100, 120), node(145, 100, 120)], motion: { width: 175, height: 90, rate: .00072, depth: 190, depthRate: .0014 }, fireDelay: [650, 900], phase2At: .55, phase2FireScale: .68, phase2Call: "Crusher jaws accelerating—brake, then break through!" },
  vine_sentinel: { geometry: "sentinel", firePattern: "swarm", coreHp: 430, radius: 205, armor: [node(0, -145, 90), node(-165, 70, 90), node(165, 70, 90)], motion: { width: 290, height: 70, rate: .00048, depth: 35, depthRate: .0007 }, fireDelay: [1150, 1550], phase2At: .62, phase2FireScale: .72, phase2Call: "The seed core split—new drones are hatching!" },
  mimic_squadron: { geometry: "mimic", firePattern: "burst", coreHp: 390, radius: 185, armor: [node(-120, 55, 85), node(120, 55, 85)], motion: { width: 360, height: 125, rate: .00105, depth: 110, depthRate: .0011 }, fireDelay: [470, 680], phase2At: .45, phase2FireScale: .58, phase2Call: "True signature exposed—ignore the echoes!" },
  bone_golem: { geometry: "golem", firePattern: "aimed", coreHp: 610, radius: 245, armor: [node(-190, 45, 145, 48), node(0, -155, 145, 48), node(190, 45, 145, 48)], motion: { width: 150, height: 65, rate: .00065, depth: 225, depthRate: .00125 }, fireDelay: [760, 980], phase2At: .5, phase2FireScale: .62, phase2Call: "Reactor ribs are open—hit the glowing spine!" },
  razor_mole: { geometry: "mole", firePattern: "fan", coreHp: 470, radius: 210, armor: [node(-135, -65, 100), node(135, -65, 100), node(0, 125, 100)], motion: { width: 205, height: 115, rate: .00088, depth: 180, depthRate: .00155 }, fireDelay: [560, 780], phase2At: .58, phase2FireScale: .65, phase2Call: "Burrower surfaced—watch the crystal spray!" },
  saucer_prime: { geometry: "saucer", firePattern: "radial", coreHp: 540, radius: 235, armor: [node(-185, 0, 115), node(0, -95, 115), node(185, 0, 115), node(0, 95, 115)], motion: { width: 330, height: 45, rate: .00082, depth: 55, depthRate: .0007 }, fireDelay: [780, 1050], phase2At: .52, phase2FireScale: .62, phase2Call: "Saucer ring overcharged—find the gaps!" },
  brood_furnace: { geometry: "furnace", firePattern: "swarm", coreHp: 570, radius: 235, armor: [node(-175, -70, 100), node(175, -70, 100), node(-175, 95, 100), node(175, 95, 100)], motion: { width: 210, height: 85, rate: .0005, depth: 70, depthRate: .00085 }, fireDelay: [1000, 1400], phase2At: .6, phase2FireScale: .7, phase2Call: "Furnace shell ruptured—the brood is loose!" },
  pearl_leviathan: { geometry: "leviathan", firePattern: "spiral", coreHp: 600, radius: 250, armor: [node(-205, 25, 125, 46), node(-70, -120, 125, 46), node(70, -120, 125, 46), node(205, 25, 125, 46)], motion: { width: 275, height: 105, rate: .00044, depth: 90, depthRate: .00062 }, fireDelay: [820, 1080], phase2At: .5, phase2FireScale: .6, phase2Call: "Pearl chamber opening—charged sonar on the core!" },
  tidal_refinery: { geometry: "refinery", firePattern: "lattice", coreHp: 560, radius: 240, armor: [node(-210, 70, 120), node(-70, -110, 120), node(70, -110, 120), node(210, 70, 120)], motion: { width: 300, height: 60, rate: .00058, depth: 35, depthRate: .0008 }, fireDelay: [620, 850], phase2At: .55, phase2FireScale: .64, phase2Call: "Refinery grid collapsing—lanes are shifting!" },
  iron_centipede: { geometry: "centipede", firePattern: "burst", coreHp: 650, radius: 255, armor: [node(-225, 0, 130), node(-110, -75, 130), node(0, 70, 130), node(110, -75, 130), node(225, 0, 130)], motion: { width: 240, height: 100, rate: .00076, depth: 210, depthRate: .0013 }, fireDelay: [520, 760], phase2At: .48, phase2FireScale: .6, phase2Call: "Centipede cars uncoupled—head unit charging!" },
  wraith_frigate: { geometry: "frigate", firePattern: "fan", coreHp: 500, radius: 220, armor: [node(-180, 70, 105), node(0, -120, 105), node(180, 70, 105)], motion: { width: 355, height: 80, rate: .0004, depth: 65, depthRate: .00055 }, fireDelay: [580, 860], phase2At: .42, phase2FireScale: .55, phase2Call: "Ion cloak failing—finish it before it vanishes!" },
  grid_sentinel: { geometry: "grid", firePattern: "lattice", coreHp: 590, radius: 245, armor: [node(-210, -105, 120), node(210, -105, 120), node(-210, 105, 120), node(210, 105, 120)], motion: { width: 375, height: 35, rate: .00062, depth: 55, depthRate: .0008 }, fireDelay: [500, 720], phase2At: .58, phase2FireScale: .55, phase2Call: "Grid polarity reversed—cross the moving lanes!" },
  regent_dreadnought: { geometry: "dreadnought", firePattern: "lattice", coreHp: 720, radius: 275, armor: [node(-240, 75, 145, 50), node(-120, -120, 145, 50), node(0, 95, 145, 50), node(120, -120, 145, 50), node(240, 75, 145, 50)], motion: { width: 270, height: 55, rate: .00046, depth: 80, depthRate: .00065 }, fireDelay: [480, 690], phase2At: .5, phase2FireScale: .52, phase2Call: "Dreadnought shield deck gone—trench cannon online!" },
  umber_regent: { geometry: "regent", firePattern: "spiral", coreHp: 720, radius: 280, armor: [node(-230, 0, 130, 52), node(-115, -135, 130, 52), node(0, 125, 130, 52), node(115, -135, 130, 52), node(230, 0, 130, 52)], motion: { width: 390, height: 135, rate: .00052, depth: 120, depthRate: .00072 }, fireDelay: [520, 760], phase2At: .55, phase2FireScale: .58, phase2Call: "The true Regent is destabilizing—trust the lock tone!" },
} satisfies Record<string, BossProfile>;

export type BossProfileId = keyof typeof RAIL_BOSSES;

export function getBossProfile(id: BossProfileId): BossProfile {
  return RAIL_BOSSES[id];
}
