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
  private currentScroll = 0;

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
    this.currentScroll = 0;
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

  updateScroll(scroll: number) {
    this.currentScroll = scroll;
    // Auto-increment "survive" / ascent objectives based on scroll progress (1942 vertical style)
    this.objectives.forEach((obj, idx) => {
      if (obj.completed) return;
      const def = this.currentMission?.objectives[idx];
      if (def?.type === "survive" && def.durationMs) {
        // Treat scroll distance as "time survived" proxy (1 pixel ~ 1 "ms" for demo; real would scale by scroll speed)
        obj.progress = Math.min(def.durationMs, Math.floor(scroll));
        if (obj.progress >= (def.durationMs || 0)) {
          obj.completed = true;
          this.emit("objectivecomplete", obj);
        }
      }
    });
    this.emit("objectiveupdate", this.objectives);

    // Check for boss trigger by scroll
    if (this.currentMission?.bossTriggerScroll && scroll >= this.currentMission.bossTriggerScroll) {
      this.emit("bossTrigger", this.currentMission.bossId);
    }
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
        return `Ascend ${Math.round((obj.durationMs ?? 0) / 1000)} units`;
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

  getScroll(): number {
    return this.currentScroll;
  }
}
