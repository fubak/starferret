import { beforeEach, describe, expect, it, vi } from "vitest";
import { SaveService } from "../../../src/game/systems/SaveService";
import { RAIL_CAMPAIGN } from "../../../src/game/rail/RailCampaign";

const values = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => values.set(key, value),
  removeItem: (key: string) => values.delete(key),
});

describe("SaveService campaign progress", () => {
  beforeEach(() => values.clear());

  it("persists mission completion, medals, and branch unlocks", () => {
    const save = new SaveService();
    save.completeMission("border_orbit", ["shard_belt", "verdant_monolith"], true);
    expect(save.getCampaignProgress()).toMatchObject({
      completed: ["border_orbit"],
      unlocked: ["border_orbit", "shard_belt", "verdant_monolith"],
      medals: ["border_orbit"],
      expertUnlocked: false,
    });
  });

  it("unlocks expert only after medals on all fifteen missions", () => {
    const save = new SaveService();
    RAIL_CAMPAIGN.forEach((mission) => save.completeMission(mission.id, mission.next, true));
    const progress = save.getCampaignProgress();
    expect(progress.medals).toHaveLength(15);
    expect(progress.expertUnlocked).toBe(true);
  });

  it("persists laser power between missions and clamps it to three levels", () => {
    const save = new SaveService();
    expect(save.getCampaignLaserLevel()).toBe(1);
    save.setCampaignLaserLevel(2);
    expect(save.getCampaignLaserLevel()).toBe(2);
    save.setCampaignLaserLevel(99);
    expect(save.getCampaignLaserLevel()).toBe(3);
  });

  it("records repeat campaign clears", () => {
    const save = new SaveService();
    expect(save.getCampaignProgress().clears).toBe(0);
    save.recordCampaignClear();
    save.recordCampaignClear();
    expect(save.getCampaignProgress().clears).toBe(2);
  });
});
