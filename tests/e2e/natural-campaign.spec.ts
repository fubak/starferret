import { expect, test, type Page } from "@playwright/test";

const STANDARD_ROUTE = ["border_orbit", "shard_belt", "frost_relay", "titan_wastes", "broken_foundry", "crown_defense_grid", "regent_core"];

async function tapKey(page: Page, key: string, duration = 120): Promise<void> {
  await page.keyboard.down(key);
  await page.waitForTimeout(duration);
  await page.keyboard.up(key);
}

async function trackAndCharge(page: Page, canvasBox: { x: number; y: number; width: number; height: number }, targetId: number): Promise<void> {
  await tapKey(page, "q");
  const initial = await page.evaluate((id) => (window as any).__SF?.getTargets?.().find((candidate: any) => candidate.id === id), targetId);
  if (!initial) return;
  await page.mouse.move(canvasBox.x + (initial.screen.x / 960) * canvasBox.width, canvasBox.y + (initial.screen.y / 540) * canvasBox.height);
  await page.waitForTimeout(100);
  await page.mouse.down({ button: "right" });
  // Full charge needs ~900ms; track a bit longer so boss weak points accept charged hits.
  for (let step = 0; step < 8; step += 1) {
    const target = await page.evaluate((id) => (window as any).__SF?.getTargets?.().find((candidate: any) => candidate.id === id), targetId);
    if (!target) break;
    await page.mouse.move(canvasBox.x + (target.screen.x / 960) * canvasBox.width, canvasBox.y + (target.screen.y / 540) * canvasBox.height);
    await page.waitForTimeout(160);
  }
  await page.mouse.up({ button: "right" });
  await page.waitForTimeout(150);
}

async function flyToBoss(page: Page, canvasBox: { x: number; y: number; width: number; height: number }): Promise<boolean> {
  await page.mouse.move(canvasBox.x + canvasBox.width / 2, canvasBox.y + (245 / 540) * canvasBox.height);
  const allRange = await page.evaluate(() => (window as any).__SF?.getMode?.() === "all-range");
  await page.keyboard.down("Shift");
  await page.keyboard.down("Space");
  let routeBombsUsed = 0;
  for (let tick = 0; tick < 240; tick += 1) {
    // Prefer the nearest live threat so rapid fire and rolls track contacts instead of empty air.
    const aim = await page.evaluate(() => {
      const targets = ((window as any).__SF?.getTargets?.() ?? []) as Array<{ kind: string; screen: { x: number; y: number }; z: number }>;
      const threats = targets
        .filter((candidate) => ["fighter", "ace", "hazard", "boss", "boss-part"].includes(candidate.kind) && candidate.z > -40)
        .sort((a, b) => a.z - b.z);
      if (threats[0]) return { x: threats[0].screen.x, y: threats[0].screen.y, threatCount: threats.length };
      return { x: 480, y: 245, threatCount: 0 };
    });
    const weaveX = allRange ? Math.sin(tick * 0.55) * 40 : Math.sin(tick * 0.72) * 90;
    const weaveY = allRange ? Math.cos(tick * 0.41) * 28 : Math.cos(tick * 0.51) * 55;
    const aimX = PhaserLikeClamp(aim.x + weaveX, 80, 880);
    const aimY = PhaserLikeClamp(aim.y + weaveY, 80, 420);
    await page.mouse.move(canvasBox.x + (aimX / 960) * canvasBox.width, canvasBox.y + (aimY / 540) * canvasBox.height);
    // Roll on a cadence that keeps invulnerability available without starving fire aim.
    if (tick % 3 === 0) await tapKey(page, tick % 6 === 0 ? "q" : "e");
    if (allRange && tick > 0 && tick % 12 === 0) await tapKey(page, "x", 100);
    const combat = await page.evaluate(() => (window as any).__SF?.getCombatState?.());
    if (combat?.bossActive) break;
    // Bomb when the field is crowded or at fixed early beats; keep one bomb for the boss when possible.
    const shouldBomb =
      combat && combat.bombs > 0 &&
      ((tick === 12 || tick === 26 || tick === 48) || (allRange && aim.threatCount >= 5 && combat.bombs > 1 && tick % 18 === 0));
    if (shouldBomb && routeBombsUsed < 2) {
      await tapKey(page, "b", 100);
      routeBombsUsed += 1;
    }
    const gameplayActive = await page.evaluate(() => (window as any).__SF_GAME.scene.isActive("Gameplay"));
    if (!gameplayActive) {
      if (await page.evaluate(() => (window as any).__SF_GAME.scene.isActive("Results"))) return false;
      const receipt = await page.evaluate(() => ({
        mission: (window as any).__SF?.getMission?.(),
        combat: (window as any).__SF?.getCombatState?.(),
        progress: (window as any).__SF?.getProgress?.(),
        activeScenes: (window as any).__SF_GAME.scene.getScenes(true).map((scene: any) => scene.scene.key),
      }));
      throw new Error(`Gameplay ended before the boss: ${JSON.stringify(receipt)}`);
    }
    await page.waitForTimeout(allRange ? 620 : 670);
  }
  await page.keyboard.up("Space");
  await page.keyboard.up("Shift");
  if (await page.evaluate(() => (window as any).__SF_GAME.scene.isActive("Results"))) return false;
  try {
    await expect.poll(() => page.evaluate(() => (window as any).__SF?.getCombatState?.().bossActive === true), { timeout: 8_000 }).toBe(true);
  } catch (error) {
    const receipt = await page.evaluate(() => ({
      mission: (window as any).__SF?.getMission?.(),
      combat: (window as any).__SF?.getCombatState?.(),
      progress: (window as any).__SF?.getProgress?.(),
      activeScenes: (window as any).__SF_GAME.scene.getScenes(true).map((scene: any) => scene.scene.key),
    }));
    throw new Error(`Boss not reached within natural flight bound: ${JSON.stringify(receipt)}; ${String(error)}`);
  }
  return true;
}

function PhaserLikeClamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

async function defeatBoss(page: Page, canvasBox: { x: number; y: number; width: number; height: number }): Promise<void> {
  // Open with bombs for armor break, keep one for emergency clear.
  const startingBombs = await page.evaluate(() => (window as any).__SF.getCombatState().bombs);
  for (let used = 0; used < Math.max(0, startingBombs - 1); used += 1) {
    await tapKey(page, "b", 100);
    await page.waitForTimeout(200);
  }
  const allRange = await page.evaluate(() => (window as any).__SF?.getMode?.() === "all-range");
  await page.keyboard.down("Space");
  for (let attack = 0; attack < 70; attack += 1) {
    if (await page.evaluate(() => (window as any).__SF_GAME.scene.isActive("Results"))) {
      await page.keyboard.up("Space");
      return;
    }
    const state = await page.evaluate(() => ({
      combat: (window as any).__SF?.getCombatState?.(),
      targets: (window as any).__SF?.getTargets?.() ?? [],
      player: (window as any).__SF?.getPlayer?.(),
    }));
    if (!state.combat?.bossActive) {
      if (await page.evaluate(() => (window as any).__SF_GAME.scene.isActive("Results"))) {
        await page.keyboard.up("Space");
        return;
      }
      await page.keyboard.up("Space");
      if (!await flyToBoss(page, canvasBox)) return;
      await page.keyboard.down("Space");
      continue;
    }
    const parts = state.targets.filter((candidate: any) => candidate.kind === "boss-part");
    const target = parts.sort((a: any, b: any) => a.z - b.z)[0]
      ?? state.targets.find((candidate: any) => candidate.kind === "boss");
    if (!target) continue;
    // In all-range, face the boss with U-turn, then keep the reticle near center so the
    // arena does not yaw away from the target while lasers/charge work.
    if (allRange && target.z < 80) await tapKey(page, "x");
    if ((state.player?.shield ?? 0) < 55 && (state.combat?.bombs ?? 0) > 0) {
      await tapKey(page, "b", 100);
    }
    if (attack % 3 === 0) await tapKey(page, attack % 6 === 0 ? "q" : "e");
    if (allRange) {
      const aimX = 480 + (target.screen.x - 480) * 0.28;
      const aimY = 220 + (target.screen.y - 220) * 0.35;
      await page.mouse.move(
        canvasBox.x + (PhaserLikeClamp(aimX, 300, 660) / 960) * canvasBox.width,
        canvasBox.y + (PhaserLikeClamp(aimY, 140, 300) / 540) * canvasBox.height,
      );
      if (attack % 2 === 0) {
        await page.mouse.down({ button: "right" });
        await page.waitForTimeout(980);
        await page.mouse.up({ button: "right" });
      } else {
        await page.waitForTimeout(220);
      }
    } else {
      await trackAndCharge(page, canvasBox, target.id);
    }
  }
  await page.keyboard.up("Space");
  await page.waitForFunction(() => (window as any).__SF_GAME.scene.isActive("Results"), undefined, { timeout: 15_000 });
}

test.describe("natural full campaign audit", () => {
  test.skip(process.env.FULL_CAMPAIGN !== "1", "Set FULL_CAMPAIGN=1 for the long-form natural-input audit.");

  test("flies the complete standard route and reaches the ending without progression hooks", async ({ page }) => {
    test.setTimeout(12 * 60_000);
    await page.goto("/?test=border_orbit");
    const canvas = page.locator("canvas");
    await expect(canvas).toBeVisible({ timeout: 30_000 });
    const box = await canvas.boundingBox();
    if (!box) throw new Error("Game canvas has no layout box");

    for (let index = 0; index < STANDARD_ROUTE.length; index += 1) {
      const missionId = STANDARD_ROUTE[index];
      await page.waitForFunction((id) => (window as any).__SF?.getMission?.() === id, missionId, { timeout: 30_000 });
      // Re-read layout each mission; scale-fit canvas can shift between scenes.
      const flightBox = await canvas.boundingBox();
      if (!flightBox) throw new Error(`Game canvas has no layout box for ${missionId}`);
      expect(await flyToBoss(page, flightBox), `mission ${missionId} ended before its boss`).toBe(true);
      await defeatBoss(page, flightBox);
      await page.waitForFunction(() => (window as any).__SF_GAME.scene.isActive("Results"), undefined, { timeout: 12_000 });
      const resultsCopy = await page.evaluate(() => {
        const scene = (window as any).__SF_GAME.scene.getScene("Results");
        const data = scene?.scene?.settings?.data ?? {};
        return { missionId: data.missionId, failed: data.failed === true, hardRoute: data.hardRoute === true };
      });
      expect(resultsCopy.failed, `mission ${missionId} failed before route advance: ${JSON.stringify(resultsCopy)}`).toBe(false);
      if (index === STANDARD_ROUTE.length - 1) break;
      const currentBox = await canvas.boundingBox();
      if (!currentBox) throw new Error("Results canvas has no layout box");
      // Primary NEXT button is origin-top-left at (590,390).
      await page.mouse.click(currentBox.x + (700 / 960) * currentBox.width, currentBox.y + (410 / 540) * currentBox.height);
      await page.waitForFunction(() => (window as any).__SF_GAME.scene.isActive("Briefing"), undefined, { timeout: 10_000 });
      // Enter launches; test-mode also auto-launches after 180ms.
      await page.keyboard.press("Enter");
      await page.waitForFunction(
        (id) => (window as any).__SF_GAME.scene.isActive("Gameplay") && (window as any).__SF?.getMission?.() === id,
        STANDARD_ROUTE[index + 1],
        { timeout: 20_000 },
      );
    }

    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("starferret_save") ?? "{}"));
    expect(saved.completedMissions).toEqual(expect.arrayContaining(STANDARD_ROUTE));
    expect(saved.campaignClears).toBe(1);
    const endingBox = await canvas.boundingBox();
    if (!endingBox) throw new Error("Ending canvas has no layout box");
    await page.mouse.click(endingBox.x + (700 / 960) * endingBox.width, endingBox.y + (449 / 540) * endingBox.height);
    await page.waitForFunction(() => (window as any).__SF_GAME.scene.isActive("Credits") && (window as any).__SF_CREDITS?.ending === true);
    await canvas.screenshot({ path: "test-results/natural-campaign-ending.png" });
  });
});
