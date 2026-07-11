import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { getRailMission, RAIL_CAMPAIGN } from "../../../src/game/rail/RailCampaign";
import { getEncounterProfile, RAIL_ENCOUNTERS } from "../../../src/game/rail/RailEncounters";
import { getBossProfile, RAIL_BOSSES } from "../../../src/game/rail/RailBosses";

describe("rail campaign", () => {
  it("contains fifteen playable mission definitions and three vehicle classes", () => {
    expect(RAIL_CAMPAIGN).toHaveLength(15);
    expect(new Set(RAIL_CAMPAIGN.map((mission) => mission.id)).size).toBe(15);
    expect(new Set(RAIL_CAMPAIGN.map((mission) => mission.vehicle))).toEqual(
      new Set(["interceptor", "skimmer", "submersible"]),
    );
  });

  it("keeps every route edge inside the campaign graph", () => {
    const ids = new Set(RAIL_CAMPAIGN.map((mission) => mission.id));
    RAIL_CAMPAIGN.forEach((mission) => {
      mission.next.forEach((next) => expect(ids.has(next), `${mission.id} -> ${next}`).toBe(true));
    });
  });

  it("makes every mission reachable from Border Orbit and converges on Regent Core", () => {
    const visited = new Set<string>();
    const visit = (id: string) => {
      if (visited.has(id)) return;
      visited.add(id);
      getRailMission(id).next.forEach(visit);
    };
    visit("border_orbit");
    expect(visited.size).toBe(15);
    expect(getRailMission("regent_core").next).toEqual([]);
  });

  it("gives every mission a concrete, countable route objective", () => {
    RAIL_CAMPAIGN.forEach((mission) => {
      expect(["destroy", "collect", "rescue", "protect", "survive", "charge"]).toContain(mission.objectiveType);
      expect(mission.objectiveTarget).toBeGreaterThan(0);
      expect(["sweep", "rush", "radial", "cloak", "swarm", "lattice"]).toContain(mission.bossPattern);
    });
  });

  it("keeps authored objective verbs aligned with runtime interaction", () => {
    expect(getRailMission("shard_belt")).toMatchObject({ objectiveType: "collect", objectiveTarget: 6 });
    expect(getRailMission("nebula_graveyard")).toMatchObject({ objectiveType: "destroy", objectiveTarget: 5 });
    expect(getRailMission("regent_core")).toMatchObject({ objectiveType: "charge", objectiveTarget: 3 });
  });

  it("authors three ordered set-piece beats for every mission", () => {
    expect(Object.keys(RAIL_ENCOUNTERS)).toHaveLength(15);
    expect(new Set(RAIL_CAMPAIGN.map((mission) => mission.encounterProfile)).size).toBe(15);
    RAIL_CAMPAIGN.forEach((mission) => {
      const profile = getEncounterProfile(mission.encounterProfile);
      expect(profile.label.length).toBeGreaterThan(3);
      expect(profile.beats).toHaveLength(3);
      expect(profile.beats.map((beat) => beat.at)).toEqual([...profile.beats.map((beat) => beat.at)].sort());
      profile.beats.forEach((encounterBeat) => {
        expect(encounterBeat.at).toBeGreaterThan(0.1);
        expect(encounterBeat.at).toBeLessThan(0.75);
        expect(encounterBeat.radio.length).toBeGreaterThan(8);
      });
    });
    const hazards = Object.values(RAIL_ENCOUNTERS).flatMap((profile) => profile.beats.map((encounterBeat) => encounterBeat.hazard));
    expect(new Set(hazards).size).toBe(15);
  });

  it("gives all fifteen bosses distinct combat profiles and silhouettes", () => {
    expect(Object.keys(RAIL_BOSSES)).toHaveLength(15);
    expect(new Set(RAIL_CAMPAIGN.map((mission) => mission.bossProfile)).size).toBe(15);
    const signatures = RAIL_CAMPAIGN.map((mission) => {
      const profile = getBossProfile(mission.bossProfile);
      expect(profile.armor.length).toBeGreaterThanOrEqual(2);
      expect(profile.armor.length).toBeLessThanOrEqual(5);
      expect(profile.coreHp).toBeGreaterThanOrEqual(390);
      expect(profile.phase2At).toBeGreaterThan(0.35);
      expect(profile.phase2At).toBeLessThan(0.7);
      expect(profile.phase2FireScale).toBeLessThan(1);
      return `${profile.geometry}:${profile.coreHp}:${profile.armor.length}:${profile.firePattern}`;
    });
    expect(new Set(signatures).size).toBe(15);
  });

  it("assigns a valid, distinct generated music loop to every mission", () => {
    expect(new Set(RAIL_CAMPAIGN.map((mission) => mission.musicKey)).size).toBe(15);
    RAIL_CAMPAIGN.forEach((mission) => {
      const wav = readFileSync(`public/assets/audio/${mission.musicKey}.wav`);
      expect(wav.subarray(0, 4).toString("ascii")).toBe("RIFF");
      expect(wav.subarray(8, 12).toString("ascii")).toBe("WAVE");
      expect(wav.length).toBeGreaterThan(100_000);
    });
    const bossWav = readFileSync("public/assets/audio/music_boss_engagement.wav");
    expect(bossWav.subarray(0, 4).toString("ascii")).toBe("RIFF");
    expect(bossWav.length).toBeGreaterThan(100_000);
  });

  it("falls back to the opening mission for an unknown id", () => {
    expect(getRailMission("not-a-mission").id).toBe("border_orbit");
  });
});
