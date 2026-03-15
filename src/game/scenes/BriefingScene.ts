import Phaser from "phaser";
import borderOrbitDialogue from "../../data/dialogue/border_orbit.json";
import glassCanyonDialogue from "../../data/dialogue/glass_canyon.json";
import verdantDialogue from "../../data/dialogue/verdant_monolith.json";
import nebulaDialogue from "../../data/dialogue/nebula_graveyard.json";
import magmaDialogue from "../../data/dialogue/magma_hive.json";
import citadelDialogue from "../../data/dialogue/citadel_run.json";
import { AssetKeys } from "../config/assetKeys";
import { FONT_SIZES, UI_COLORS } from "../config/constants";
import { getSafeZone } from "../systems/LayoutService";
import { GameSession } from "../systems/GameSession";

const dialogueMap: Record<string, { lines: Array<{ speakerId: string; text: string }> }> = {
  border_orbit: borderOrbitDialogue,
  glass_canyon: glassCanyonDialogue,
  verdant_monolith: verdantDialogue,
  nebula_graveyard: nebulaDialogue,
  magma_hive: magmaDialogue,
  citadel_run: citadelDialogue,
};

const portraitKeyBySpeaker: Record<string, string> = {
  sable: AssetKeys.Portraits.Sable,
  rook: AssetKeys.Portraits.Rook,
  bram: AssetKeys.Portraits.Bram,
  nova: AssetKeys.Portraits.Nova,
  ops: AssetKeys.Portraits.Ops,
  regent: AssetKeys.Portraits.Regent,
};

const SPEAKER_COLORS: Record<string, string> = {
  sable: "#f3c969",
  rook: "#4fe3d6",
  bram: "#f36e3d",
  nova: "#88ccff",
  ops: "#aaaaaa",
  regent: "#ff4444",
};

function titleCase(id: string): string {
  return id.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function buildPanel(scene: Phaser.Scene, x: number, y: number, width: number, height: number, alpha = 0.92) {
  const bg = scene.add.rectangle(x, y, width, height, 0x08111a, alpha).setStrokeStyle(1, 0x36516c, 0.7);
  const top = scene.add.rectangle(x, y - height * 0.5 + 10, width - 28, 3, 0x6cd9ff, 0.5);
  const bottom = scene.add.rectangle(x, y + height * 0.5 - 10, width - 28, 2, 0xf3c969, 0.2);
  return [bg, top, bottom];
}

export class BriefingScene extends Phaser.Scene {
  constructor() {
    super("Briefing");
  }

  create() {
    this.cameras.main.fadeIn(300, 0, 0, 0);
    const missionId = GameSession.selectedMissionId;
    const dialogue = dialogueMap[missionId]?.lines ?? [];
    const safe = getSafeZone(this, 36);

    if (this.textures.exists(AssetKeys.Branding.MenuKeyArt)) {
      const img = this.textures.get(AssetKeys.Branding.MenuKeyArt).getSourceImage();
      const bgScale = Math.max(this.scale.width / img.width, this.scale.height / img.height);
      this.add.image(this.scale.width * 0.5, this.scale.height * 0.5, AssetKeys.Branding.MenuKeyArt)
        .setScale(bgScale)
        .setAlpha(0.18);
    }

    const leftPanelParts = buildPanel(this, safe.left + 170, this.scale.height * 0.5, 300, Math.min(520, this.scale.height * 0.76), 0.9);
    const leftPanel = leftPanelParts[0];
    const rightPanelW = this.scale.width - safe.left - 260;
    const rightPanelParts = buildPanel(this, safe.left + 300 + rightPanelW * 0.5, this.scale.height * 0.5, rightPanelW, Math.min(620, this.scale.height * 0.82), 0.9);
    const rightPanel = rightPanelParts[0];

    const displayName = titleCase(missionId);
    this.add.text(safe.left, safe.top, `Mission Briefing: ${displayName}`, { fontSize: FONT_SIZES.XL_PLUS, color: UI_COLORS.GOLD, fontStyle: "bold" });
    this.add.text(safe.left, safe.top + 56, "Intel Feed", { fontSize: FONT_SIZES.LG, color: UI_COLORS.TEAL });

    const firstSpeaker = dialogue[0]?.speakerId ?? "ops";
    const portraitKey = portraitKeyBySpeaker[firstSpeaker];
    if (portraitKey && this.textures.exists(portraitKey)) {
      const pScale = Math.min(1.65, this.scale.width / 1180);
      this.add.image(leftPanel.x, safe.top + 220, portraitKey).setScale(pScale);
    }

    // Render dialogue with speaker-colored names
    const textX = safe.left + 250;
    const wrapW = rightPanel.displayWidth - 48;
    let dy = safe.top + 120;
    for (const line of dialogue) {
      const name = titleCase(line.speakerId);
      const color = SPEAKER_COLORS[line.speakerId] ?? UI_COLORS.WHITE;
      this.add.text(textX, dy, `${name}:`, { fontSize: FONT_SIZES.MD, color, fontStyle: "bold" });
      const body = this.add.text(textX + 80, dy, line.text, {
        fontSize: FONT_SIZES.MD,
        color: UI_COLORS.WHITE,
        wordWrap: { width: wrapW - 80 },
      });
      dy += Math.max(32, body.height + 12);
    }

    // Control hints — 2-column grid
    const hintsY = Math.min(safe.bottom - 140, this.scale.height * 0.7);
    const controls = [
      ["Movement", "A/D or Mouse"],
      ["Fire", "Click"],
      ["Charge", "Hold Click"],
      ["Dodge", "SHIFT"],
      ["Boost", "SPACE"],
      ["Cycle Support", "Q"],
      ["Use Support", "E"],
      ["Pause", "ESC"],
    ];

    const colW = Math.min(280, (this.scale.width - safe.left * 2) / 2);
    controls.forEach(([action, key], i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const cx = safe.left + col * colW;
      const cy = hintsY + row * 24;
      this.add.text(cx, cy, action, { fontSize: FONT_SIZES.XS, color: UI_COLORS.GREY });
      this.add.text(cx + 120, cy, key, { fontSize: FONT_SIZES.XS, color: UI_COLORS.LIGHT_GREY });
    });

    // Buttons
    const btnY = Math.min(safe.bottom - 16, this.scale.height - 48);
    const launch = this.add
      .text(safe.left, btnY, "Launch Mission", { fontSize: "32px", color: UI_COLORS.TEAL, fontStyle: "bold" })
      .setOrigin(0, 1).setInteractive({ useHandCursor: true });
    launch.on("pointerover", () => { launch.setColor(UI_COLORS.TEAL_BRIGHT); launch.setScale(1.04); });
    launch.on("pointerout", () => { launch.setColor(UI_COLORS.TEAL); launch.setScale(1); });
    launch.on("pointerup", () => {
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once("camerafadeoutcomplete", () => {
        this.scene.start("Gameplay", { missionId });
      });
    });

    const back = this.add
      .text(safe.left + 320, btnY, "Back to Menu", { fontSize: FONT_SIZES.LG, color: UI_COLORS.GREY })
      .setOrigin(0, 1).setInteractive({ useHandCursor: true });
    back.on("pointerover", () => { back.setColor(UI_COLORS.WHITE); back.setScale(1.04); });
    back.on("pointerout", () => { back.setColor(UI_COLORS.GREY); back.setScale(1); });
    back.on("pointerup", () => {
      this.cameras.main.fadeOut(200, 0, 0, 0);
      this.cameras.main.once("camerafadeoutcomplete", () => {
        this.scene.start("MainMenu");
      });
    });
  }
}
