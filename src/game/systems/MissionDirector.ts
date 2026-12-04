import Phaser from "phaser";
import borderOrbit from "../../data/missions/border_orbit.json";
import glassCanyon from "../../data/missions/glass_canyon.json";
import verdantMonolith from "../../data/missions/verdant_monolith.json";
import nebulaGraveyard from "../../data/missions/nebula_graveyard.json";
import magmaHive from "../../data/missions/magma_hive.json";
import citadelRun from "../../data/missions/citadel_run.json";
import borderDialogue from "../../data/dialogue/border_orbit.json";
import glassDialogue from "../../data/dialogue/glass_canyon.json";
import verdantDialogue from "../../data/dialogue/verdant_monolith.json";
import nebulaDialogue from "../../data/dialogue/nebula_graveyard.json";
import magmaDialogue from "../../data/dialogue/magma_hive.json";
import citadelDialogue from "../../data/dialogue/citadel_run.json";
import { MissionDefinition, ObjectiveDefinition, ObjectiveStatus } from "../utils/types";

interface DialogueLine {
  speakerId: string;
  portraitKey?: string;
  text: string;
}

const dialogueMap: Record<string, DialogueLine[]> = {
  border_orbit: (borderDialogue as { lines: DialogueLine[] }).lines,
  glass_canyon: (glassDialogue as { lines: DialogueLine[] }).lines,
  verdant_monolith: (verdantDialogue as { lines: DialogueLine[] }).lines,
  nebula_graveyard: (nebulaDialogue as { lines: DialogueLine[] }).lines,
  magma_hive: (magmaDialogue as { lines: DialogueLine[] }).lines,
  citadel_run: (citadelDialogue as { lines: DialogueLine[] }).lines,
};

const missionMap: Record<string, MissionDefinition> = {
  border_orbit: borderOrbit as MissionDefinition,
  glass_canyon: glassCanyon as MissionDefinition,
  verdant_monolith: verdantMonolith as MissionDefinition,
  nebula_graveyard: nebulaGraveyard as MissionDefinition,
  magma_hive: magmaHive as MissionDefinition,
  citadel_run: citadelRun as MissionDefinition,
};

export class MissionDirector extends Phaser.Events.EventEmitter {
  private currentMission: MissionDefinition | null = null;
  private objectives: ObjectiveStatus[] = [];
  private startedAt = 0;
  private spawnedWaveIds = new Set<string>();
  private bossSpawned = false;
  private dialogueQueue: { time: number; line: DialogueLine }[] = [];
  private nextDialogueIndex = 0;

  /** Tracks whether a wave is currently active (enemies still alive). */
  private waveActive = false;
  /** Queue of time-based wave IDs whose trigger time has passed but are waiting for the current wave to clear. */
  private pendingTimeWaves: string[] = [];

  constructor(private scene: Phaser.Scene) {
    super();
  }

  /**
   * Call this from GameplayScene when all enemies from the current wave are dead.
   * Releases the next pending time-based wave if one is queued.
   */
  notifyWaveCleared() {
    this.waveActive = false;
    if (this.pendingTimeWaves.length > 0) {
      const nextWaveId = this.pendingTimeWaves.shift()!;
      this.waveActive = true;
      this.spawnedWaveIds.add(nextWaveId);
      this.emit("wavespawn", nextWaveId);
    }
  }

  loadMission(id: string) {
    const mission = missionMap[id];
    if (!mission) {
      throw new Error(`Mission not found: ${id}`);
    }

    this.currentMission = mission;
    this.startedAt = this.scene.time.now;
    this.spawnedWaveIds.clear();
    this.bossSpawned = false;
    this.objectives = mission.objectives.map((obj) => ({
      id: obj.id,
      name: this.describeObjective(obj),
      completed: false,
      optional: Boolean(obj.optional),
      target: obj.count,
      progress: 0,
      type: obj.type,
      raw: obj,
    }));

    // Schedule dialogue lines spread throughout mission (every 12s starting at 3s)
    const lines = dialogueMap[id] ?? [];
    this.dialogueQueue = lines.map((line, i) => ({
      time: 3000 + i * 12000,
      line,
    }));
    this.nextDialogueIndex = 0;

    this.emit("missionstart", mission);
    this.emit("objectiveupdate", this.objectives);
  }

  update(now: number) {
    const mission = this.currentMission;
    if (!mission) {
      return;
    }

    for (const objective of this.objectives) {
      if (objective.completed) {
        continue;
      }
      if ((objective.type === "survive" || objective.type === "timer") && objective.raw.durationMs) {
        objective.progress = Math.min(objective.raw.durationMs, now - this.startedAt);
        if (objective.progress >= objective.raw.durationMs) {
          objective.completed = true;
          this.emit("objectivecomplete", objective);
        }
      }
    }

    for (const wave of mission.waves) {
      if (this.spawnedWaveIds.has(wave.id) || this.pendingTimeWaves.includes(wave.id)) {
        continue;
      }

      if (wave.trigger === "time" && now - this.startedAt >= (wave.timeMs ?? 0)) {
        // Sequential wave gating: only one wave at a time.
        // If no wave is active, spawn immediately; otherwise queue it.
        if (!this.waveActive) {
          this.waveActive = true;
          this.spawnedWaveIds.add(wave.id);
          this.emit("wavespawn", wave.id);
        } else {
          this.pendingTimeWaves.push(wave.id);
        }
      }

      // Objective-triggered waves spawn immediately (they're event-driven)
      if (wave.trigger === "objective" && wave.objectiveId) {
        const objective = this.objectives.find((candidate) => candidate.id === wave.objectiveId);
        if (objective?.completed) {
          this.waveActive = true;
          this.spawnedWaveIds.add(wave.id);
          this.emit("wavespawn", wave.id);
        }
      }
    }

    const mandatoryDone = this.objectives.filter((obj) => !obj.optional).every((obj) => obj.completed || obj.type === "boss");
    if (mandatoryDone && !this.bossSpawned) {
      this.bossSpawned = true;
      this.emit("bossspawn", mission.bossId);
    }

    // Trigger scheduled dialogue lines
    const elapsed = now - this.startedAt;
    while (this.nextDialogueIndex < this.dialogueQueue.length) {
      const entry = this.dialogueQueue[this.nextDialogueIndex];
      if (elapsed >= entry.time) {
        this.emit("dialogue", entry.line);
        this.nextDialogueIndex++;
      } else {
        break;
      }
    }

    this.emit("objectiveupdate", this.objectives);
  }

  incrementObjective(id: string, amount = 1) {
    const objective = this.objectives.find((candidate) => candidate.id === id);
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

  markZoneReached(zoneId: string) {
    for (const objective of this.objectives) {
      if (objective.completed || objective.type !== "reach_zone") {
        continue;
      }
      if (objective.raw.zoneId === zoneId) {
        objective.progress = 1;
        objective.completed = true;
        this.emit("objectivecomplete", objective);
      }
    }
    this.emit("objectiveupdate", this.objectives);
  }

  markBossDefeated() {
    const objective = this.objectives.find((o) => o.id === "destroy_boss");
    if (objective && !objective.completed) {
      objective.progress = 1;
      objective.completed = true;
      this.emit("objectivecomplete", objective);
      this.emit("objectiveupdate", this.objectives);
    }
    if (this.currentMission && this.isMissionComplete()) {
      this.emit("missioncomplete", this.currentMission);
    }
  }

  isMissionComplete() {
    return this.objectives.filter((obj) => !obj.optional).every((obj) => obj.completed);
  }

  getObjectives(): ObjectiveStatus[] {
    return this.objectives;
  }

  getCurrentMission(): MissionDefinition | null {
    return this.currentMission;
  }

  private describeObjective(obj: ObjectiveDefinition) {
    /** Convert snake_case IDs to readable Title Case. */
    const fmt = (s: string) => s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    switch (obj.type) {
      case "kill_group":
        return `Eliminate ${obj.count ?? ""} ${fmt(obj.target ?? "targets")}`;
      case "survive":
      case "timer":
        return `Survive ${Math.round((obj.durationMs ?? 0) / 1000)}s`;
      case "destroy_target":
        return `Destroy ${obj.count ?? 1} ${fmt(obj.target ?? "targets")}`;
      case "boss":
        return `Destroy ${fmt(obj.target ?? "boss")}`;
      case "escort":
        return `Escort ${fmt(obj.target ?? "asset")}`;
      case "reach_zone":
        return `Reach ${fmt(obj.zoneId ?? "target")}`;
      default:
        return fmt(obj.id);
    }
  }
}
