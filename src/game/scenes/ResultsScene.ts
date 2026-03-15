import Phaser from "phaser";
import { AssetKeys } from "../config/assetKeys";
import { FONT_SIZES, MISSION_ORDER, UI_COLORS } from "../config/constants";
import { GameSession } from "../systems/GameSession";
import { getSafeZone } from "../systems/LayoutService";
import { SaveService } from "../systems/SaveService";
import { ResultsPanel } from "../ui/ResultsPanel";

function makeButton(scene: Phaser.Scene, x: number, y: number, label: string, color: string, onClick: () => void) {
  const btn = scene.add.text(x, y, label, { fontSize: FONT_SIZES.LG, color, fontStyle: "bold" })
    .setOrigin(0, 1).setInteractive({ useHandCursor: true });
  btn.on("pointerover", () => { btn.setColor(UI_COLORS.WHITE); btn.setScale(1.04); });
  btn.on("pointerout", () => { btn.setColor(color); btn.setScale(1); });
  btn.on("pointerup", onClick);
  return btn;
}

export class ResultsScene extends Phaser.Scene {
  private saveService = new SaveService();

  constructor() {
    super("Results");
  }

  create() {
    this.cameras.main.fadeIn(400, 0, 0, 0);
    const safe = getSafeZone(this, 36);
    const result = GameSession.lastResult;
    if (this.textures.exists(AssetKeys.Branding.MenuKeyArt)) {
      const img = this.textures.get(AssetKeys.Branding.MenuKeyArt).getSourceImage();
      const bgScale = Math.max(this.scale.width / img.width, this.scale.height / img.height);
      this.add.image(this.scale.width * 0.5, this.scale.height * 0.5, AssetKeys.Branding.MenuKeyArt)
        .setScale(bgScale)
        .setAlpha(0.14);
    }
    const panel = new ResultsPanel(this);
    if (result) {
      panel.show(result);
    } else {
      this.add.text(safe.left, safe.top, "No mission results available.", { color: UI_COLORS.WHITE, fontSize: "30px" });
    }

    const latestSave = this.saveService.load();
    this.add.text(safe.left, safe.bottom - 100, `Total Salvage: ${latestSave.campaign.salvage}`, { fontSize: FONT_SIZES.LG, color: UI_COLORS.GOLD });

    // Button row — evenly spaced
    const btnY = safe.bottom - 32;
    let btnX = safe.left;
    const gap = 200;

    makeButton(this, btnX, btnY, "Main Menu", UI_COLORS.TEAL, () => {
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once("camerafadeoutcomplete", () => this.scene.start("MainMenu"));
    });
    btnX += gap;

    makeButton(this, btnX, btnY, "Upgrades", UI_COLORS.GOLD, () => {
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once("camerafadeoutcomplete", () => this.scene.start("UpgradeShop"));
    });

    if (result) {
      const idx = MISSION_ORDER.indexOf(result.missionId as (typeof MISSION_ORDER)[number]);
      if (idx >= 0 && idx + 1 < MISSION_ORDER.length && latestSave.campaign.unlockedMissionIds.includes(MISSION_ORDER[idx + 1])) {
        btnX += gap;
        makeButton(this, btnX, btnY, "Next Mission", UI_COLORS.WHITE, () => {
          GameSession.selectedMissionId = MISSION_ORDER[idx + 1];
          this.cameras.main.fadeOut(300, 0, 0, 0);
          this.cameras.main.once("camerafadeoutcomplete", () => this.scene.start("Briefing"));
        });
      }
    }
  }
}
