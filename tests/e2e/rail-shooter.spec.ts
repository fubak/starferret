import { expect, test } from "@playwright/test";
import { RAIL_CAMPAIGN } from "../../src/game/rail/RailCampaign";
import { getBossProfile } from "../../src/game/rail/RailBosses";

test.describe("Star Ferret rail shooter", () => {
  test("boots through the real menu flow and renders perspective combat", async ({ page }) => {
    page.on("console", (message) => console.log(`[browser:${message.type()}] ${message.text()}`));
    page.on("pageerror", (error) => console.log(`[browser:error] ${error.stack ?? error.message}`));
    await page.goto("/");
    const canvas = page.locator("canvas");
    await expect(canvas).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(900);
    await canvas.screenshot({ path: "test-results/rail-menu.png" });

    const box = await canvas.boundingBox();
    if (!box) throw new Error("Game canvas has no layout box");
    await page.mouse.click(box.x + (200 / 960) * box.width, box.y + (226 / 540) * box.height);
    await page.waitForTimeout(350);
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => Boolean((window as any).__SF?.getMode), undefined, { timeout: 15_000 });

    const initial = await page.evaluate(() => ({
      mode: (window as any).__SF.getMode(),
      progress: (window as any).__SF.getProgress(),
      combat: (window as any).__SF.getCombatState(),
    }));
    expect(initial.mode).toBe("rail");
    expect(initial.combat.bombs).toBe(3);

    await page.waitForTimeout(3200);
    const firstTargets = await page.evaluate(() => (window as any).__SF.getTargets());
    expect(firstTargets.length).toBeGreaterThan(0);
    const firstZ = firstTargets[0].z;
    await page.waitForTimeout(500);
    const later = await page.evaluate(() => ({
      progress: (window as any).__SF.getProgress(),
      targets: (window as any).__SF.getTargets(),
    }));
    expect(later.progress).toBeGreaterThan(initial.progress);
    if (later.targets[0]) expect(later.targets[0].z).toBeLessThan(firstZ);

    await page.keyboard.down("b");
    await page.waitForTimeout(120);
    await page.keyboard.up("b");
    await page.waitForTimeout(250);
    expect(await page.evaluate(() => (window as any).__SF.getCombatState().bombs)).toBe(2);
    await canvas.screenshot({ path: "test-results/rail-combat.png" });
  });

  test("test mode auto-launches and exposes the rail combat API", async ({ page }) => {
    page.on("console", (message) => console.log(`[browser:${message.type()}] ${message.text()}`));
    page.on("pageerror", (error) => console.log(`[browser:error] ${error.stack ?? error.message}`));
    await page.goto("/?test=1");
    await page.waitForFunction(() => Boolean((window as any).__SF?.getPlayer), undefined, { timeout: 30_000 });
    const state = await page.evaluate(() => ({
      mission: (window as any).__SF.getMission(),
      player: (window as any).__SF.getPlayer(),
      combat: (window as any).__SF.getCombatState(),
    }));
    expect(state.mission).toBe("border_orbit");
    expect(state.player.shield).toBe(200);
    expect(state.player.x).toBeGreaterThan(0);
    expect(state.combat.laserLevel).toBe(1);
  });

  test("Expert difficulty applies reduced shields and is exposed in flight state", async ({ page }) => {
    await page.goto("/?test=border_orbit&difficulty=expert");
    await page.waitForFunction(() => (window as any).__SF?.getPlayer?.().difficulty === "expert", undefined, { timeout: 30_000 });
    const player = await page.evaluate(() => (window as any).__SF.getPlayer());
    expect(player.maxShield).toBe(150);
    expect(player.shield).toBe(150);
    await page.evaluate(() => (window as any).__SF.skipToBoss());
    await page.waitForFunction(() => (window as any).__SF.getCombatState().bossActive === true);
    const expertBoss = await page.evaluate(() => ({
      state: (window as any).__SF.getBossState(),
      armor: (window as any).__SF.getTargets().filter((target: any) => target.kind === "boss-part"),
    }));
    expect(expertBoss.state.coreMaxHp).toBeCloseTo(460 * 1.18);
    expect(expertBoss.armor[0].maxHp).toBeCloseTo(105 * 1.15);
  });

  test("training launches as a guided simulation and replacement craft consume lives", async ({ page }) => {
    await page.goto("/?training=1");
    await page.waitForFunction(() => (window as any).__SF?.getCombatState?.().training === true, undefined, { timeout: 30_000 });
    const training = await page.evaluate(() => ({
      mission: (window as any).__SF.getMission(),
      combat: (window as any).__SF.getCombatState(),
    }));
    expect(training.mission).toBe("border_orbit");
    expect(training.combat.lives).toBe(3);

    await page.evaluate(() => (window as any).__SF.destroyCraft());
    const replacement = await page.evaluate(() => ({
      player: (window as any).__SF.getPlayer(),
      combat: (window as any).__SF.getCombatState(),
    }));
    expect(replacement.combat.lives).toBe(2);
    expect(replacement.combat.laserLevel).toBe(1);
    expect(replacement.player.shield).toBe(replacement.player.maxShield);
  });

  test("craft loss during a boss returns to the last route checkpoint", async ({ page }) => {
    await page.goto("/?test=border_orbit");
    await page.waitForFunction(() => Boolean((window as any).__SF?.activateCheckpoint), undefined, { timeout: 30_000 });
    await page.evaluate(() => {
      (window as any).__SF.activateCheckpoint();
      (window as any).__SF.skipToBoss();
    });
    await page.waitForFunction(() => (window as any).__SF.getCombatState().bossActive === true);
    await page.evaluate(() => (window as any).__SF.destroyCraft());
    const respawn = await page.evaluate(() => ({
      progress: (window as any).__SF.getProgress(),
      combat: (window as any).__SF.getCombatState(),
      bossTargets: (window as any).__SF.getTargets().filter((target: any) => target.kind === "boss" || target.kind === "boss-part").length,
    }));
    expect(respawn.combat.lives).toBe(2);
    expect(respawn.combat.bossActive).toBe(false);
    expect(respawn.combat.checkpointProgress).toBeCloseTo(0.43);
    expect(respawn.progress).toBeCloseTo(0.43);
    expect(respawn.bossTargets).toBe(0);
  });

  test("wing damage degrades handling and lasers without creating a combat soft lock", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("starferret_save", JSON.stringify({ salvage: 0, purchasedUpgrades: [], campaignLaserLevel: 2 }));
    });
    await page.goto("/?test=border_orbit");
    await page.waitForFunction(() => (window as any).__SF?.getCombatState?.().laserLevel === 2, undefined, { timeout: 30_000 });
    await page.evaluate(() => (window as any).__SF.setWingIntegrity(50, 100));
    const damaged = await page.evaluate(() => (window as any).__SF.getPlayer());
    expect(damaged.handling).toBeCloseTo(0.775);
    expect(damaged.laserBarrels).toBe(2);

    await page.evaluate(() => (window as any).__SF.breakWing("left"));
    const broken = await page.evaluate(() => ({ player: (window as any).__SF.getPlayer(), combat: (window as any).__SF.getCombatState() }));
    expect(broken.player.leftWing).toBe(0);
    expect(broken.player.handling).toBe(0.55);
    expect(broken.player.laserBarrels).toBe(1);
    expect(broken.combat.laserLevel).toBe(1);

    await page.evaluate(() => (window as any).__SF.setWingIntegrity(100, 100));
    const repaired = await page.evaluate(() => ({ player: (window as any).__SF.getPlayer(), combat: (window as any).__SF.getCombatState() }));
    expect(repaired.player.handling).toBe(1);
    expect(repaired.player.laserBarrels).toBe(2);
    expect(repaired.combat.laserLevel).toBe(1);
  });

  test("all-range missions turn the arena, show radar state, and perform a U-turn", async ({ page }) => {
    await page.goto("/?test=verdant_monolith");
    const canvas = page.locator("canvas");
    await expect(canvas).toBeVisible({ timeout: 30_000 });
    await page.waitForFunction(() => (window as any).__SF?.getMode?.() === "all-range", undefined, { timeout: 30_000 });
    const before = await page.evaluate(() => (window as any).__SF.getArenaState());
    await page.keyboard.down("ArrowRight");
    await page.waitForTimeout(750);
    await page.keyboard.up("ArrowRight");
    const turned = await page.evaluate(() => (window as any).__SF.getArenaState());
    expect(Math.abs(turned.yaw - before.yaw)).toBeGreaterThan(0.01);
    await page.keyboard.down("x");
    await page.waitForTimeout(120);
    await page.keyboard.up("x");
    await page.waitForTimeout(200);
    const afterUTurn = await page.evaluate(() => (window as any).__SF.getArenaState());
    expect(afterUTurn.uTurnReadyAt).toBeGreaterThan(0);
    await canvas.screenshot({ path: "test-results/all-range.png" });
  });

  test("all-range bosses remain in arena space instead of snapping to the camera", async ({ page }) => {
    await page.goto("/?test=verdant_monolith");
    const canvas = page.locator("canvas");
    await expect(canvas).toBeVisible({ timeout: 30_000 });
    await page.waitForFunction(() => Boolean((window as any).__SF?.skipToBoss), undefined, { timeout: 30_000 });
    await page.evaluate(() => (window as any).__SF.skipToBoss());
    await page.waitForFunction(() => (window as any).__SF.getCombatState().bossActive === true);
    // Wait for approach (z > 900) to finish so boss motion uses arenaYaw world space.
    await page.waitForFunction(() => {
      const boss = (window as any).__SF.getTargets().find((target: any) => target.kind === "boss");
      return boss && boss.z <= 900;
    }, undefined, { timeout: 8_000 });
    const before = await page.evaluate(() => (window as any).__SF.getTargets().find((target: any) => target.kind === "boss"));
    // Drive arena yaw via keyboard (same path as the all-range turn test); mouse aim alone
    // does not reliably set Phaser pointerMoved in headless Chromium.
    await page.keyboard.down("ArrowRight");
    await page.waitForTimeout(1200);
    await page.keyboard.up("ArrowRight");
    const turned = await page.evaluate(() => ({
      arena: (window as any).__SF.getArenaState(),
      boss: (window as any).__SF.getTargets().find((target: any) => target.kind === "boss"),
    }));
    expect(Math.abs(turned.arena.yaw)).toBeGreaterThan(0.2);
    expect(Math.abs(turned.boss.x - before.x)).toBeGreaterThan(80);
    await page.keyboard.down("x");
    await page.waitForTimeout(120);
    await page.keyboard.up("x");
    await page.waitForTimeout(160);
    const reversed = await page.evaluate(() => (window as any).__SF.getTargets().find((target: any) => target.kind === "boss"));
    expect(Math.sign(reversed.z)).not.toBe(Math.sign(turned.boss.z));
  });

  test("protect missions use a physical structure and real integrity threshold", async ({ page }) => {
    await page.goto("/?test=orbital_ambush");
    await page.waitForFunction(() => (window as any).__SF?.getTargets?.().some((target: any) => target.kind === "protected"), undefined, { timeout: 30_000 });
    const initial = await page.evaluate(() => ({
      objective: (window as any).__SF.getObjectiveState(),
      target: (window as any).__SF.getTargets().find((candidate: any) => candidate.kind === "protected"),
    }));
    expect(initial.objective).toMatchObject({ type: "protect", progress: 1, target: 1, integrity: 100 });
    expect(initial.target.hp).toBe(100);

    await page.evaluate(() => (window as any).__SF.damageProtectedObjective(55));
    const damaged = await page.evaluate(() => ({
      objective: (window as any).__SF.getObjectiveState(),
      target: (window as any).__SF.getTargets().find((candidate: any) => candidate.kind === "protected"),
    }));
    expect(damaged.objective.integrity).toBe(45);
    expect(damaged.objective.progress).toBe(0);
    expect(damaged.target.hp).toBe(45);
  });

  test("Regent Core requires charged-lock identification of the true signature", async ({ page }) => {
    await page.goto("/?test=regent_core");
    const canvas = page.locator("canvas");
    await expect(canvas).toBeVisible({ timeout: 30_000 });
    await page.waitForFunction(() => Boolean((window as any).__SF?.spawnObjectiveNow), undefined, { timeout: 30_000 });
    await page.evaluate(() => (window as any).__SF.spawnObjectiveNow());
    await page.waitForFunction(() => (window as any).__SF.getTargets().filter((target: any) => target.kind === "beacon").length === 3);
    const box = await canvas.boundingBox();
    if (!box) throw new Error("Game canvas has no layout box");
    const signatures = await page.evaluate(() => (window as any).__SF.getTargets().filter((target: any) => target.kind === "beacon"));
    expect(signatures.filter((target: any) => target.objectiveDecoy)).toHaveLength(2);
    expect(signatures.filter((target: any) => !target.objectiveDecoy)).toHaveLength(1);

    const chargeTarget = async (target: any) => {
      // Hold a full charge (≥900ms) while tracking the live projected position.
      // Charge-type beacons only accept charged hits (charge ratio ≥ 0.9).
      await page.mouse.move(box.x + (target.screen.x / 960) * box.width, box.y + (target.screen.y / 540) * box.height);
      await page.waitForTimeout(120);
      await page.mouse.down({ button: "right" });
      const started = Date.now();
      await expect.poll(async () => {
        const current = await page.evaluate((id) => (window as any).__SF.getTargets().find((candidate: any) => candidate.id === id), target.id);
        if (!current) return { charging: false, targetId: 0 };
        await page.mouse.move(box.x + (current.screen.x / 960) * box.width, box.y + (current.screen.y / 540) * box.height);
        return page.evaluate(() => (window as any).__SF.getChargeState());
      }, { timeout: 4_000, intervals: [120, 160, 200] }).toMatchObject({ charging: true, targetId: target.id });
      while (Date.now() - started < 980) {
        const current = await page.evaluate((id) => (window as any).__SF.getTargets().find((candidate: any) => candidate.id === id), target.id);
        if (current) {
          await page.mouse.move(box.x + (current.screen.x / 960) * box.width, box.y + (current.screen.y / 540) * box.height);
        }
        await page.waitForTimeout(80);
      }
      await page.mouse.up({ button: "right" });
      await page.waitForTimeout(220);
    };
    await chargeTarget(signatures.find((target: any) => target.objectiveDecoy));
    expect((await page.evaluate(() => (window as any).__SF.getObjectiveState())).progress).toBe(0);
    const remaining = await page.evaluate(() => (window as any).__SF.getTargets().filter((target: any) => target.kind === "beacon"));
    await chargeTarget(remaining.find((target: any) => !target.objectiveDecoy));
    expect((await page.evaluate(() => (window as any).__SF.getObjectiveState())).progress).toBe(1);
    expect(await page.evaluate(() => (window as any).__SF.getTargets().filter((target: any) => target.kind === "beacon").length)).toBe(0);
  });

  test("alternate-vehicle missions load their own craft and handling stats", async ({ page }) => {
    await page.goto("/?test=titan_wastes");
    await page.waitForFunction(() => (window as any).__SF?.getPlayer?.().vehicle === "skimmer", undefined, { timeout: 30_000 });
    const skimmer = await page.evaluate(() => (window as any).__SF.getPlayer());
    expect(skimmer.texture).toBe("vehicle_skimmer");
    expect(skimmer.maxShield).toBe(260);
    await page.locator("canvas").screenshot({ path: "test-results/skimmer.png" });

    await page.goto("/?test=abyssal_bloom");
    await page.waitForFunction(() => (window as any).__SF?.getPlayer?.().vehicle === "submersible", undefined, { timeout: 30_000 });
    const submersible = await page.evaluate(() => (window as any).__SF.getPlayer());
    expect(submersible.texture).toBe("vehicle_submersible");
    expect(submersible.maxShield).toBe(220);
    await page.locator("canvas").screenshot({ path: "test-results/submersible.png" });
  });

  test("boss encounter renders procedural silhouette, armor nodes, and combat state", async ({ page }) => {
    await page.goto("/?test=border_orbit");
    const canvas = page.locator("canvas");
    await expect(canvas).toBeVisible({ timeout: 30_000 });
    await page.waitForFunction(() => Boolean((window as any).__SF?.skipToBoss), undefined, { timeout: 30_000 });
    await page.waitForTimeout(2100);
    await page.evaluate(() => (window as any).__SF.skipToBoss());
    await page.waitForFunction(() => (window as any).__SF.getCombatState().bossActive === true, undefined, { timeout: 5_000 });
    await page.waitForTimeout(900);
    const targets = await page.evaluate(() => (window as any).__SF.getTargets());
    expect(targets.filter((target: any) => target.kind === "boss")).toHaveLength(1);
    expect(targets.filter((target: any) => target.kind === "boss-part")).toHaveLength(3);
    expect(await page.evaluate(() => (window as any).__SF.getBossState())).toMatchObject({
      profile: "corsair_carrier", geometry: "carrier", firePattern: "fan", phase: 1, armorRemaining: 3, coreMaxHp: 460,
    });
    await canvas.screenshot({ path: "test-results/boss-encounter.png" });
  });

  test("authored mission encounters spawn distinct formations and physical hazards", async ({ page }) => {
    await page.goto("/?test=border_orbit");
    await page.waitForFunction(() => Boolean((window as any).__SF?.skipToEncounter), undefined, { timeout: 30_000 });
    await page.waitForTimeout(2100);
    await page.evaluate(() => (window as any).__SF.skipToEncounter(0));
    await page.waitForFunction(() => (window as any).__SF.getEncounterState().beatIndex === 1);
    const border = await page.evaluate(() => ({
      encounter: (window as any).__SF.getEncounterState(),
      hazards: (window as any).__SF.getTargets().filter((target: any) => target.kind === "hazard"),
    }));
    expect(border.encounter.profile).toBe("border_blockade");
    expect(border.hazards).toHaveLength(2);
    expect(border.hazards.every((target: any) => target.hazardKind === "debris")).toBe(true);
    await page.locator("canvas").screenshot({ path: "test-results/authored-encounter.png" });

    await page.goto("/?test=abyssal_bloom");
    await page.waitForFunction(() => Boolean((window as any).__SF?.skipToEncounter), undefined, { timeout: 30_000 });
    await page.evaluate(() => (window as any).__SF.skipToEncounter(0));
    await page.waitForFunction(() => (window as any).__SF.getEncounterState().beatIndex === 1);
    const abyssal = await page.evaluate(() => ({
      encounter: (window as any).__SF.getEncounterState(),
      hazards: (window as any).__SF.getTargets().filter((target: any) => target.kind === "hazard"),
    }));
    expect(abyssal.encounter.profile).toBe("abyssal_trench");
    expect(abyssal.hazards).toHaveLength(2);
    expect(abyssal.hazards.every((target: any) => target.hazardKind === "depth-charge")).toBe(true);
  });

  test("wingmates fly in formation, own rescue threats, and carry absence into the next mission", async ({ page }) => {
    await page.goto("/?test=border_orbit");
    await page.waitForFunction(() => Boolean((window as any).__SF?.getSquadState), undefined, { timeout: 30_000 });
    const initial = await page.evaluate(() => (window as any).__SF.getSquadState());
    expect(initial).toHaveLength(3);
    expect(initial.every((pilot: any) => pilot.visible && pilot.health === 100)).toBe(true);

    await page.evaluate(() => (window as any).__SF.spawnRescueThreat("MICA"));
    await page.waitForFunction(() => (window as any).__SF.getTargets().some((target: any) => target.rescuePilot === "MICA"));
    expect(await page.evaluate(() => (window as any).__SF.getSquadState().find((pilot: any) => pilot.name === "MICA").health)).toBe(70);

    await page.evaluate(() => {
      (window as any).__SF.setSquadHealth("KITE", 0);
      (window as any).__SF.launchMission("shard_belt");
    });
    await page.waitForFunction(() => (window as any).__SF?.getMission?.() === "shard_belt");
    const carried = await page.evaluate(() => (window as any).__SF.getSquadState());
    const kite = carried.find((pilot: any) => pilot.name === "KITE");
    expect(kite.health).toBe(0);
    expect(kite.visible).toBe(false);
  });

  test("boss can be defeated with real combat input and transitions to Results", async ({ page }) => {
    await page.goto("/?test=border_orbit");
    const canvas = page.locator("canvas");
    await expect(canvas).toBeVisible({ timeout: 30_000 });
    await page.waitForFunction(() => Boolean((window as any).__SF?.skipToBoss), undefined, { timeout: 30_000 });
    await page.evaluate(() => (window as any).__SF.skipToBoss());
    await page.waitForFunction(() => (window as any).__SF.getCombatState().bossActive === true, undefined, { timeout: 5_000 });

    const tapBomb = async () => {
      await page.keyboard.down("b");
      await page.waitForTimeout(100);
      await page.keyboard.up("b");
      await page.waitForTimeout(140);
    };
    await tapBomb();
    await page.waitForFunction(() => (window as any).__SF.getTargets().filter((target: any) => target.kind === "boss-part").length === 0);
    await tapBomb();
    await tapBomb();

    const box = await canvas.boundingBox();
    if (!box) throw new Error("Game canvas has no layout box");
    let sawPhaseTwo = false;
    for (let shot = 0; shot < 6; shot += 1) {
      const boss = await page.evaluate(() => (window as any).__SF.getTargets().find((target: any) => target.kind === "boss"));
      if (!boss) break;
      await page.mouse.move(box.x + (boss.screen.x / 960) * box.width, box.y + (boss.screen.y / 540) * box.height);
      await page.waitForTimeout(80);
      await page.mouse.down({ button: "right" });
      await page.waitForTimeout(980);
      await page.mouse.up({ button: "right" });
      await page.waitForTimeout(120);
      sawPhaseTwo ||= await page.evaluate(() => (window as any).__SF.getBossState().phase === 2);
    }

    await page.waitForFunction(() => (window as any).__SF_GAME.scene.isActive("Results"), undefined, { timeout: 8_000 });
    expect(sawPhaseTwo).toBe(true);
    await canvas.screenshot({ path: "test-results/results.png" });
  });

  test("flies from mission start to the boss and defeats it using only player controls", async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto("/?test=border_orbit");
    const canvas = page.locator("canvas");
    await expect(canvas).toBeVisible({ timeout: 30_000 });
    await page.waitForFunction(() => Boolean((window as any).__SF?.getCombatState), undefined, { timeout: 30_000 });
    const box = await canvas.boundingBox();
    if (!box) throw new Error("Game canvas has no layout box");

    await page.keyboard.down("Shift");
    await page.keyboard.down("Space");
    let reachedBoss = false;
    for (let second = 0; second < 65; second += 1) {
      const x = 480 + Math.sin(second * 0.72) * 250;
      const y = 245 + Math.cos(second * 0.51) * 105;
      await page.mouse.move(box.x + (x / 960) * box.width, box.y + (y / 540) * box.height);
      const rollKey = second % 2 ? "q" : "e";
      await page.keyboard.down(rollKey);
      await page.waitForTimeout(120);
      await page.keyboard.up(rollKey);
      if (second === 14 || second === 28) {
        await page.keyboard.down("b");
        await page.waitForTimeout(100);
        await page.keyboard.up("b");
      }
      await page.waitForTimeout(680);
      reachedBoss = await page.evaluate(() => (window as any).__SF?.getCombatState?.().bossActive === true);
      if (reachedBoss) break;
      const gameplayActive = await page.evaluate(() => (window as any).__SF_GAME.scene.isActive("Gameplay"));
      if (!gameplayActive) break;
    }
    await page.keyboard.up("Space");
    await page.keyboard.up("Shift");
    expect(reachedBoss).toBe(true);

    const tapBomb = async () => {
      await page.keyboard.down("b");
      await page.waitForTimeout(100);
      await page.keyboard.up("b");
      await page.waitForTimeout(140);
    };
    await tapBomb();
    await page.waitForFunction(() => (window as any).__SF.getTargets().filter((target: any) => target.kind === "boss-part").length === 0);
    for (let shot = 0; shot < 30; shot += 1) {
      if (await page.evaluate(() => (window as any).__SF_GAME.scene.isActive("Results"))) break;
      let state = await page.evaluate(() => ({
        combat: (window as any).__SF.getCombatState(),
        targets: (window as any).__SF.getTargets(),
      }));
      if (!state.combat.bossActive) {
        await page.keyboard.down("Shift");
        await page.keyboard.down("Space");
        for (let retry = 0; retry < 24 && !state.combat.bossActive; retry += 1) {
          const rollKey = retry % 2 ? "q" : "e";
          await page.keyboard.down(rollKey);
          await page.waitForTimeout(100);
          await page.keyboard.up(rollKey);
          await page.waitForTimeout(320);
          state = await page.evaluate(() => ({ combat: (window as any).__SF.getCombatState(), targets: (window as any).__SF.getTargets() }));
        }
        await page.keyboard.up("Space");
        await page.keyboard.up("Shift");
      }
      const target = state.targets.find((candidate: any) => candidate.kind === "boss-part")
        ?? state.targets.find((candidate: any) => candidate.kind === "boss");
      if (!target) continue;
      await page.mouse.move(box.x + (target.screen.x / 960) * box.width, box.y + (target.screen.y / 540) * box.height);
      await page.waitForTimeout(80);
      const rollKey = shot % 2 ? "q" : "e";
      await page.keyboard.down(rollKey);
      await page.waitForTimeout(100);
      await page.keyboard.up(rollKey);
      await page.mouse.down({ button: "right" });
      for (let step = 0; step < 6; step += 1) {
        const current = await page.evaluate((id) => (window as any).__SF.getTargets().find((candidate: any) => candidate.id === id), target.id);
        if (!current) break;
        await page.mouse.move(box.x + (current.screen.x / 960) * box.width, box.y + (current.screen.y / 540) * box.height);
        await page.waitForTimeout(180);
      }
      await page.mouse.up({ button: "right" });
      await page.waitForTimeout(120);
    }
    try {
      await page.waitForFunction(() => (window as any).__SF_GAME.scene.isActive("Results"), undefined, { timeout: 8_000 });
    } catch (error) {
      const receipt = await page.evaluate(() => ({
        combat: (window as any).__SF?.getCombatState?.(),
        progress: (window as any).__SF?.getProgress?.(),
        boss: (window as any).__SF?.getBossState?.(),
        targets: (window as any).__SF?.getTargets?.().filter((target: any) => target.kind === "boss" || target.kind === "boss-part"),
      }));
      throw new Error(`Natural boss defeat did not complete: ${JSON.stringify(receipt)}; ${String(error)}`);
    }
  });

  test("all fifteen campaign nodes launch and their boss encounters initialize", async ({ page }) => {
    test.setTimeout(120_000);
    for (const mission of RAIL_CAMPAIGN) {
      await page.goto(`/?test=${mission.id}`);
      await page.waitForFunction(
        (missionId) => (window as any).__SF?.getMission?.() === missionId && Boolean((window as any).__SF?.skipToBoss),
        mission.id,
        { timeout: 20_000 },
      );
      await page.evaluate(() => (window as any).__SF.skipToBoss());
      await page.waitForFunction(() => (window as any).__SF.getCombatState().bossActive === true, undefined, { timeout: 5_000 });
      const encounter = await page.evaluate(() => ({
        mode: (window as any).__SF.getMode(),
        player: (window as any).__SF.getPlayer(),
        targets: (window as any).__SF.getTargets(),
      }));
      expect(encounter.mode).toBe(mission.mode);
      expect(encounter.player.vehicle).toBe(mission.vehicle);
      expect(encounter.targets.some((target: any) => target.kind === "boss")).toBe(true);
      expect(encounter.targets.filter((target: any) => target.kind === "boss-part")).toHaveLength(getBossProfile(mission.bossProfile).armor.length);
      const bossState = await page.evaluate(() => (window as any).__SF.getBossState());
      expect(bossState.profile).toBe(mission.bossProfile);
      expect(bossState.geometry).toBe(getBossProfile(mission.bossProfile).geometry);
      expect(bossState.firePattern).toBe(getBossProfile(mission.bossProfile).firePattern);
    }
  });

  test("a complete standard campaign route advances through Results and persists every unlock", async ({ page }) => {
    test.setTimeout(120_000);
    const route = ["border_orbit", "shard_belt", "frost_relay", "titan_wastes", "broken_foundry", "crown_defense_grid", "regent_core"];
    await page.goto("/?test=border_orbit");
    const canvas = page.locator("canvas");
    await expect(canvas).toBeVisible({ timeout: 30_000 });
    const box = await canvas.boundingBox();
    if (!box) throw new Error("Game canvas has no layout box");

    for (let index = 0; index < route.length; index += 1) {
      const missionId = route[index];
      await page.waitForFunction((id) => (window as any).__SF?.getMission?.() === id, missionId, { timeout: 20_000 });
      await page.evaluate(() => (window as any).__SF.completeForRouteTest());
      await page.waitForFunction(() => (window as any).__SF_GAME.scene.isActive("Results"), undefined, { timeout: 8_000 });
      if (index === route.length - 1) break;
      await page.mouse.click(box.x + (700 / 960) * box.width, box.y + (410 / 540) * box.height);
      await page.waitForFunction(() => (window as any).__SF_GAME.scene.isActive("Briefing"));
      await page.keyboard.press("Enter");
    }

    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("starferret_save") ?? "{}"));
    expect(saved.completedMissions).toEqual(expect.arrayContaining(route));
    expect(saved.unlockedMissions).toEqual(expect.arrayContaining(route));
    expect(saved.campaignClears).toBe(1);
    await canvas.screenshot({ path: "test-results/campaign-cleared.png" });
    const endingBox = await canvas.boundingBox();
    if (!endingBox) throw new Error("Ending canvas has no layout box");
    await page.mouse.click(endingBox.x + (700 / 960) * endingBox.width, endingBox.y + (449 / 540) * endingBox.height);
    await page.waitForFunction(() => (window as any).__SF_GAME.scene.isActive("Credits") && (window as any).__SF_CREDITS?.ending === true);
    await canvas.screenshot({ path: "test-results/campaign-ending.png" });
  });

  test("four-player battle mode starts Point Match and accepts movement and fire", async ({ page }) => {
    await page.goto("/?battle=1");
    const canvas = page.locator("canvas");
    await expect(canvas).toBeVisible({ timeout: 30_000 });
    await page.waitForFunction(
      () => Boolean((window as any).__SF_GAME?.scene?.isActive?.("Battle")),
      undefined,
      { timeout: 30_000 },
    );
    await page.keyboard.press("1");
    await page.waitForFunction(() => (window as any).__SF_BATTLE?.getState?.().pilots.length === 4, undefined, { timeout: 10_000 });
    const before = await page.evaluate(() => (window as any).__SF_BATTLE.getState());
    expect(before.mode).toBe("point");
    await page.keyboard.down("w");
    await page.waitForTimeout(320);
    await page.keyboard.up("w");
    await page.keyboard.down("Space");
    await page.waitForTimeout(120);
    await page.keyboard.up("Space");
    await page.waitForTimeout(80);
    const after = await page.evaluate(() => (window as any).__SF_BATTLE.getState());
    expect(after.pilots[0].y).toBeLessThan(before.pilots[0].y);
    expect(after.shots).toBeGreaterThan(0);
    await canvas.screenshot({ path: "test-results/battle-mode.png" });

    await page.goto("/?battle=1");
    await page.waitForFunction(() => Boolean((window as any).__SF_GAME?.scene?.isActive?.("Battle")), undefined, { timeout: 30_000 });
    await page.keyboard.press("2");
    await page.waitForFunction(() => (window as any).__SF_BATTLE?.getState?.().mode === "royal");
    const royal = await page.evaluate(() => (window as any).__SF_BATTLE.getState());
    expect(royal.pilots.every((pilot: any) => pilot.lives === 3)).toBe(true);

    await page.goto("/?battle=1");
    await page.waitForFunction(() => Boolean((window as any).__SF_GAME?.scene?.isActive?.("Battle")), undefined, { timeout: 30_000 });
    await page.keyboard.press("3");
    await page.waitForFunction(() => (window as any).__SF_BATTLE?.getState?.().mode === "time");
    expect(await page.evaluate(() => (window as any).__SF_BATTLE.getState().mode)).toBe("time");
  });
});
