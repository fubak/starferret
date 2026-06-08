import Phaser from "phaser";
import borderOrbit from "../../data/missions/border_orbit.json";
import glassCanyon from "../../data/missions/glass_canyon.json";
import verdantMonolith from "../../data/missions/verdant_monolith.json";
import nebulaGraveyard from "../../data/missions/nebula_graveyard.json";
import magmaHive from "../../data/missions/magma_hive.json";
import citadelRun from "../../data/missions/citadel_run.json";
import { MissionDefinition } from "../utils/types";

const missionMap: Record<string, MissionDefinition> = {
  border_orbit: borderOrbit as unknown as MissionDefinition,
  glass_canyon: glassCanyon as unknown as MissionDefinition,
  verdant_monolith: verdantMonolith as unknown as MissionDefinition,
  nebula_graveyard: nebulaGraveyard as unknown as MissionDefinition,
  magma_hive: magmaHive as unknown as MissionDefinition,
  citadel_run: citadelRun as unknown as MissionDefinition,
};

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
    const objective = this.objectives.find((o) => o.id === id);
    if (!objective || objective.completed) {
      return;
    }
    objective.progress += amount;
    if (objective.target && objective.progress >= objective.target) {
      objective.progress = objective.target;
      objective.completed = true;
      this.emit("objectivecomplete", objective);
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
}
