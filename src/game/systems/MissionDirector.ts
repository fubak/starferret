import Phaser from "phaser";
import borderOrbit from "../../data/missions/border_orbit.json";
import glassCanyon from "../../data/missions/glass_canyon.json";
import verdantMonolith from "../../data/missions/verdant_monolith.json";
import nebulaGraveyard from "../../data/missions/nebula_graveyard.json";
import magmaHive from "../../data/missions/magma_hive.json";
import citadelRun from "../../data/missions/citadel_run.json";
import { MissionDefinition } from "../utils/types";

const missionMap = {
  border_orbit: borderOrbit,
  glass_canyon: glassCanyon,
  verdant_monolith: verdantMonolith,
  nebula_graveyard: nebulaGraveyard,
  magma_hive: magmaHive,
  citadel_run: citadelRun,
} as Record<string, MissionDefinition>;

export interface ObjectiveStatus {
  id: string;
  name: string;
  completed: boolean;
  target?: number;
  progress: number;
}

export class MissionDirector extends Phaser.Events.EventEmitter {
  private currentMission: MissionDefinition | null = null;
  private objectives: ObjectiveStatus[] = [];

  constructor(private scene: Phaser.Scene) {
    super();
  }

  loadMission(id: string) {
    const mission = missionMap[id];
    if (!mission) {
      console.warn("Mission not found", id);
      return;
    }
    this.currentMission = mission;
    this.objectives = mission.objectives.map((obj) => ({
      id: obj.id,
      name: this.describeObjective(obj),
      completed: false,
      target: obj.count ?? undefined,
      progress: 0,
    }));
    this.emit("missionstart", mission);
    this.emit("objectiveupdate", this.objectives);
  }

  incrementObjective(id: string, amount = 1) {
    const idx = this.objectives.findIndex((o) => o.id === id);
    if (idx === -1 || this.objectives[idx].completed) {
      return;
    }
    const current = this.objectives[idx];
    const newProgress = current.target
      ? Math.min(current.progress + amount, current.target)
      : current.progress + amount;
    const completed = current.target ? newProgress >= current.target : false;
    const updated: ObjectiveStatus = {
      ...current,
      progress: newProgress,
      completed,
    };
    this.objectives = [
      ...this.objectives.slice(0, idx),
      updated,
      ...this.objectives.slice(idx + 1),
    ];
    if (completed) {
      this.emit("objectivecomplete", updated);
    }
    this.emit("objectiveupdate", this.objectives);
  }

  private describeObjective(obj: MissionDefinition["objectives"][number]) {
    switch (obj.type) {
      case "kill_group":
        return `Eliminate ${obj.count ?? "enemies"} ${obj.target ?? ""}`.trim();
      case "survive":
        return `Survive ${Math.round((obj.durationMs ?? 0) / 1000)}s`;
      case "destroy_target":
        return `Destroy ${obj.target ?? "target"}`;
      case "boss":
        return `Destroy ${obj.target ?? "boss"}`;
      case "escort":
        return `Escort ${obj.target ?? "asset"}`;
      case "timer":
        return `Complete timer ${Math.round((obj.durationMs ?? 0) / 1000)}s`;
      default:
        return obj.id;
    }
  }

  getObjectives(): ObjectiveStatus[] {
    return this.objectives;
  }

  getCurrentMission(): MissionDefinition | null {
    return this.currentMission;
  }

  destroy() {
    this.removeAllListeners();
    this.currentMission = null;
    this.objectives = [];
  }
}
