import Phaser from "phaser";
import { RAIL_CAMPAIGN } from "../rail/RailCampaign";
import { SaveService } from "../systems/SaveService";

export class MainMenuScene extends Phaser.Scene {
  constructor() {
    super("MainMenu");
  }

  create(): void {
    const save = new SaveService();
    this.game.registry.set("saveService", save);
    const progress = save.getCampaignProgress();
    const queryDifficulty = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("difficulty") : null;
    if (queryDifficulty === "expert") this.game.registry.set("difficulty", "expert");
    if (!this.game.registry.get("difficulty")) this.game.registry.set("difficulty", "normal");

    this.add.image(480, 270, "bg_border_orbit_far").setDisplaySize(960, 540).setTint(0x6d7f92);
    this.add.rectangle(480, 270, 960, 540, 0x02050a, 0.55);
    const grid = this.add.graphics();
    grid.lineStyle(1, 0xffffff, 0.12);
    for (let x = 0; x <= 960; x += 48) grid.lineBetween(x, 0, x, 540);
    for (let y = 0; y <= 540; y += 48) grid.lineBetween(0, y, 960, y);

    this.add.text(52, 40, "STAR", {
      fontFamily: "monospace", fontSize: "28px", color: "#ffffff", letterSpacing: 10,
    });
    this.add.text(48, 70, "FERRET", {
      fontFamily: "monospace", fontSize: "72px", color: "#f3c969", fontStyle: "bold", letterSpacing: 3,
    });
    this.add.text(54, 150, "TACTICAL RAIL COMBAT // CAMPAIGN 01", {
      fontFamily: "monospace", fontSize: "12px", color: "#55e8ff", letterSpacing: 2,
    });

    const startMission = progress.unlocked[progress.unlocked.length - 1] ?? "border_orbit";
    this.makeButton(54, 206, progress.completed.length ? "CONTINUE CAMPAIGN" : "START CAMPAIGN", true, () => {
      this.scene.start("Briefing", { missionId: startMission });
    });
    this.makeButton(54, 260, "TRAINING FLIGHT", false, () => {
      this.scene.start("Briefing", { missionId: "border_orbit", training: true });
    });
    this.makeButton(54, 314, "BATTLE MODE // 1–4 PILOTS", false, () => this.scene.start("Battle"));
    this.makeButton(54, 366, "CREDITS", false, () => this.scene.start("Credits"));

    this.add.text(54, 422, "FLIGHT CONTROLS", {
      fontFamily: "monospace", fontSize: "11px", color: "#f3c969", letterSpacing: 2,
    });
    this.add.text(54, 444,
      "MOUSE / WASD   FLY + AIM\nLMB / SPACE     LASER\nRMB / C         CHARGE LOCK\nB               SMART BOMB\nSHIFT / CTRL    BOOST / BRAKE\nQ / E           BARREL ROLL\nX               U-TURN (ALL-RANGE)",
      { fontFamily: "monospace", fontSize: "9px", color: "#c8d0d7", lineSpacing: 2 },
    );

    this.add.text(566, 42, "CAMPAIGN ROUTE", {
      fontFamily: "monospace", fontSize: "12px", color: "#ffffff", letterSpacing: 3,
    });
    const difficulty = this.add.text(906, 42, `DIFFICULTY // ${String(this.game.registry.get("difficulty")).toUpperCase()}`, {
      fontFamily: "monospace", fontSize: "9px", color: progress.expertUnlocked || queryDifficulty === "expert" ? "#f3c969" : "#6f7c86", letterSpacing: 1,
    }).setOrigin(1, 0);
    if (progress.expertUnlocked) {
      difficulty.setInteractive({ useHandCursor: true }).on("pointerup", () => {
        const next = this.game.registry.get("difficulty") === "expert" ? "normal" : "expert";
        this.game.registry.set("difficulty", next);
        difficulty.setText(`DIFFICULTY // ${next.toUpperCase()}`);
      });
    }
    this.drawCampaignMap(progress.unlocked, progress.completed, progress.medals);
    this.add.text(906, 506, `${progress.medals.length}/15 MEDALS${progress.expertUnlocked ? " // EXPERT READY" : ""}${progress.clears ? ` // CLEARS ${progress.clears}` : ""}`, {
      fontFamily: "monospace", fontSize: "10px", color: progress.expertUnlocked ? "#f3c969" : "#8c969f",
    }).setOrigin(1, 0);

    if (typeof window !== "undefined" && new URLSearchParams(window.location.search).has("test")) {
      const requested = new URLSearchParams(window.location.search).get("test");
      this.time.delayedCall(120, () => this.scene.start("Briefing", { missionId: requested === "1" ? "border_orbit" : requested ?? "border_orbit" }));
    }
    if (typeof window !== "undefined" && new URLSearchParams(window.location.search).has("battle")) {
      this.time.delayedCall(120, () => this.scene.start("Battle"));
    }
    if (typeof window !== "undefined" && new URLSearchParams(window.location.search).has("training")) {
      this.time.delayedCall(120, () => this.scene.start("Briefing", { missionId: "border_orbit", training: true }));
    }
  }

  private makeButton(x: number, y: number, label: string, primary: boolean, onClick: () => void): void {
    const width = 330;
    const bg = this.add.rectangle(x, y, width, 40, primary ? 0xf3c969 : 0x05090f, primary ? 1 : 0.78)
      .setOrigin(0).setStrokeStyle(1, primary ? 0xf3c969 : 0x8c969f).setInteractive({ useHandCursor: true });
    const text = this.add.text(x + 18, y + 12, label, {
      fontFamily: "monospace", fontSize: "13px", color: primary ? "#000000" : "#ffffff", letterSpacing: 2,
    });
    bg.on("pointerover", () => { bg.setStrokeStyle(2, 0xffffff); text.setColor(primary ? "#000000" : "#f3c969"); });
    bg.on("pointerout", () => { bg.setStrokeStyle(1, primary ? 0xf3c969 : 0x8c969f); text.setColor(primary ? "#000000" : "#ffffff"); });
    bg.on("pointerup", () => { this.sound.play("sfx_menu_click"); onClick(); });
  }

  private drawCampaignMap(unlocked: string[], completed: string[], medals: string[]): void {
    const positions = [
      { x: 574, y: 270 },
      { x: 634, y: 132 }, { x: 640, y: 262 }, { x: 640, y: 398 },
      { x: 704, y: 454 }, { x: 706, y: 230 }, { x: 710, y: 90 },
      { x: 770, y: 186 }, { x: 772, y: 330 }, { x: 772, y: 448 },
      { x: 832, y: 392 }, { x: 830, y: 254 }, { x: 834, y: 118 },
      { x: 882, y: 202 }, { x: 892, y: 332 },
    ];
    const lines = this.add.graphics();
    lines.lineStyle(2, 0x82919b, 0.48);
    RAIL_CAMPAIGN.forEach((mission, index) => {
      mission.next.forEach((nextId, routeIndex) => {
        const nextIndex = RAIL_CAMPAIGN.findIndex((candidate) => candidate.id === nextId);
        if (nextIndex < 0) return;
        lines.lineStyle(routeIndex === 0 ? 2 : 1, routeIndex === 0 ? 0x82919b : 0xf3c969, routeIndex === 0 ? 0.48 : 0.52);
        lines.lineBetween(positions[index].x, positions[index].y, positions[nextIndex].x, positions[nextIndex].y);
      });
    });

    RAIL_CAMPAIGN.forEach((mission, index) => {
      const position = positions[index];
      const isUnlocked = unlocked.includes(mission.id) || index === 0;
      const isComplete = completed.includes(mission.id);
      const hasMedal = medals.includes(mission.id);
      const color = hasMedal ? 0xf3c969 : isComplete ? 0x55e8ff : isUnlocked ? 0xffffff : 0x48515a;
      const node = this.add.circle(position.x, position.y, 18, 0x03060c, 0.94).setStrokeStyle(2, color, 1);
      if (isUnlocked) {
        node.setInteractive({ useHandCursor: true });
        node.on("pointerup", () => this.scene.start("Briefing", { missionId: mission.id }));
        node.on("pointerover", () => node.setScale(1.18));
        node.on("pointerout", () => node.setScale(1));
      }
      this.add.text(position.x, position.y + 24,
        `${String(index + 1).padStart(2, "0")}${hasMedal ? "★" : ""}`,
        { fontFamily: "monospace", fontSize: "8px", color: `#${color.toString(16).padStart(6, "0")}`, align: "center" },
      ).setOrigin(0.5, 0);
    });
  }
}
