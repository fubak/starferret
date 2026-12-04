import Phaser from "phaser";
import { HealthBar } from "./HealthBar";
import { ObjectiveStatus } from "../utils/types";
import { DEPTH, FONT_SIZES, MAX_CHARGE_MS, UI_COLORS } from "../config/constants";
import { anchorBottomCenter, anchorTopLeft, anchorTopRight, attachResize } from "../systems/LayoutService";
import { SaveService } from "../systems/SaveService";
import { uiScaleFor } from "../systems/GraphicsService";
import { AssetKeys } from "../config/assetKeys";

export interface HudSnapshot {
  hull: number;
  maxHull: number;
  shield: number;
  maxShield: number;
  boost: number;
  maxBoost: number;
  supportMode: string;
  supportCooldownRemainingMs: number;
  chargeMs: number;
  score: number;
  comboKills: number;
  missionTitle: string;
  objectives: ObjectiveStatus[];
  bossHpRatio?: number;
  bossPhase?: number;
  salvage: number;
  weaponName?: string;
  weaponLevel?: number;
}

export class HudSceneGraph {
  private hullBar: HealthBar;
  private shieldBar: HealthBar;
  private boostBar: HealthBar;
  private scoreText: Phaser.GameObjects.Text;
  private comboText: Phaser.GameObjects.Text;
  private objectiveText: Phaser.GameObjects.Text;
  private objectivePanel: Phaser.GameObjects.Rectangle;
  private supportText: Phaser.GameObjects.Text;
  private supportIcon: Phaser.GameObjects.Image;
  private chargeBar: Phaser.GameObjects.Rectangle;
  private chargeBg: Phaser.GameObjects.Rectangle;
  private chargeLabel: Phaser.GameObjects.Text;
  private bossBarBg: Phaser.GameObjects.Rectangle;
  private bossBarFill: Phaser.GameObjects.Rectangle;
  private bossLabel: Phaser.GameObjects.Text;
  private salvageText: Phaser.GameObjects.Text;
  private warningText: Phaser.GameObjects.Text;
  private weaponText: Phaser.GameObjects.Text;
  private uiScale = 1;
  private saveService = new SaveService();
  private barWidth = 180;

  constructor(private scene: Phaser.Scene) {
    this.barWidth = Math.max(160, Math.min(280, scene.scale.width * 0.14));
    const bh = 14;

    this.hullBar = new HealthBar(scene, 24, 24, this.barWidth, bh, UI_COLORS.HEALTH_RED, "HULL", 13, AssetKeys.UI.IconHull);
    this.shieldBar = new HealthBar(scene, 24, 44, this.barWidth, bh, UI_COLORS.SHIELD_BLUE, "SHIELD", 13, AssetKeys.UI.IconShield);
    this.boostBar = new HealthBar(scene, 24, 64, this.barWidth, bh, UI_COLORS.BOOST_GREEN, "BOOST", 13, AssetKeys.UI.IconBoost);

    this.scoreText = scene.add.text(0, 0, "0", { fontSize: FONT_SIZES.MD, color: UI_COLORS.GOLD, fontStyle: "bold" }).setScrollFactor(0).setDepth(DEPTH.HUD);
    this.comboText = scene.add.text(0, 0, "x1", { fontSize: FONT_SIZES.SM, color: UI_COLORS.TEAL }).setScrollFactor(0).setDepth(DEPTH.HUD);
    this.salvageText = scene.add.text(0, 0, "0", { fontSize: FONT_SIZES.SM, color: UI_COLORS.GOLD }).setScrollFactor(0).setDepth(DEPTH.HUD);
    this.supportText = scene.add.text(0, 0, "", { fontSize: FONT_SIZES.SM, color: UI_COLORS.WHITE }).setScrollFactor(0).setDepth(DEPTH.HUD);
    this.supportIcon = scene.add.image(0, 0, AssetKeys.UI.IconMissile).setScrollFactor(0).setDepth(DEPTH.HUD).setDisplaySize(20, 20);

    // Charge bar (visual bar instead of text)
    this.chargeBg = scene.add.rectangle(0, 0, this.barWidth, 8, 0x222222, 0.7).setOrigin(0, 0).setScrollFactor(0).setDepth(DEPTH.HUD).setVisible(false);
    this.chargeBar = scene.add.rectangle(0, 0, 1, 6, 0x44ccff, 0.9).setOrigin(0, 0).setScrollFactor(0).setDepth(DEPTH.HUD_OVERLAY).setVisible(false);
    this.chargeLabel = scene.add.text(0, 0, "CHG", { fontSize: FONT_SIZES.XS, color: UI_COLORS.TEAL_BRIGHT, fontStyle: "bold" }).setScrollFactor(0).setDepth(DEPTH.HUD).setVisible(false);

    this.objectivePanel = scene.add.rectangle(0, 0, Math.max(320, scene.scale.width * 0.26), 110, 0x061018, 0.65).setOrigin(0, 0).setScrollFactor(0).setDepth(DEPTH.HUD);
    this.objectiveText = scene.add.text(0, 0, "", { fontSize: FONT_SIZES.SM, color: UI_COLORS.WHITE }).setScrollFactor(0).setDepth(DEPTH.HUD).setAlpha(0.75);

    // Boss bar with label
    this.bossBarBg = scene.add.rectangle(0, 0, 400, 14, 0x111111, 0.85).setOrigin(0.5).setScrollFactor(0).setDepth(DEPTH.HUD).setVisible(false);
    this.bossBarFill = scene.add.rectangle(0, 0, 394, 10, UI_COLORS.BOSS_ORANGE, 1).setOrigin(0.5).setScrollFactor(0).setDepth(DEPTH.HUD_OVERLAY).setVisible(false);
    this.bossLabel = scene.add.text(0, 0, "BOSS", { fontSize: FONT_SIZES.XS, color: UI_COLORS.RED, fontStyle: "bold" }).setOrigin(0.5).setScrollFactor(0).setDepth(DEPTH.HUD).setVisible(false);
    this.warningText = scene.add.text(0, 0, "", { fontSize: FONT_SIZES.SM_PLUS, color: UI_COLORS.YELLOW_BRIGHT, fontStyle: "bold", stroke: "#000000", strokeThickness: 4 }).setOrigin(0.5).setScrollFactor(0).setDepth(DEPTH.WARNING);
    this.weaponText = scene.add.text(0, 0, "", { fontSize: FONT_SIZES.XS, color: "#ff88cc", fontStyle: "bold", stroke: "#000000", strokeThickness: 2 }).setOrigin(0.5).setScrollFactor(0).setDepth(DEPTH.HUD);

    attachResize(scene, () => this.layout());
    this.layout();
  }

  private layout() {
    const save = this.saveService.load();
    this.uiScale = uiScaleFor(this.scene.scale.width, save.options.uiScale);
    this.barWidth = Math.max(160, Math.min(280, this.scene.scale.width * 0.14));

    const tl = anchorTopLeft(this.scene, 0, 0, Math.round(12 * this.uiScale));
    this.hullBar.setPosition(tl.x, tl.y + 12);
    this.hullBar.setWidth(this.barWidth);
    this.shieldBar.setPosition(tl.x, tl.y + 34);
    this.shieldBar.setWidth(this.barWidth);
    this.boostBar.setPosition(tl.x, tl.y + 56);
    this.boostBar.setWidth(this.barWidth);

    this.supportIcon.setPosition(tl.x + 10, tl.y + 90);
    this.supportText.setPosition(tl.x + 24, tl.y + 80);
    this.chargeLabel.setPosition(tl.x, tl.y + 100);
    this.chargeBg.setPosition(tl.x + 36, tl.y + 101);
    this.chargeBg.width = this.barWidth - 36;
    this.chargeBar.setPosition(tl.x + 37, tl.y + 102);
    this.objectivePanel.setPosition(tl.x, tl.y + 124).setSize(Math.max(320, this.scene.scale.width * 0.26), 108 * this.uiScale);
    this.objectiveText.setPosition(tl.x + 10, tl.y + 132).setWordWrapWidth(Math.max(280, this.scene.scale.width * 0.23));

    const tr = anchorTopRight(this.scene, 0, 0, Math.round(12 * this.uiScale));
    this.scoreText.setPosition(tr.x, tr.y + 8).setOrigin(1, 0);
    this.comboText.setPosition(tr.x, tr.y + 30).setOrigin(1, 0);
    this.salvageText.setPosition(tr.x, tr.y + 50).setOrigin(1, 0);

    const bc = anchorBottomCenter(this.scene, -20, Math.round(12 * this.uiScale));
    const bossW = Math.min(400, this.scene.scale.width * 0.35);
    this.bossBarBg.setPosition(bc.x, bc.y).setSize(bossW, 14);
    this.bossBarFill.setPosition(bc.x, bc.y);
    this.bossLabel.setPosition(bc.x, bc.y - 16);
    this.warningText.setPosition(bc.x, Math.max(80, this.scene.scale.height * 0.18));

    // Weapon label below the player (bottom center)
    const weaponPos = anchorBottomCenter(this.scene, -46, Math.round(12 * this.uiScale));
    this.weaponText.setPosition(weaponPos.x, weaponPos.y);

    const textScale = this.uiScale * 0.85;
    [this.scoreText, this.comboText, this.salvageText, this.supportText, this.objectiveText, this.chargeLabel, this.warningText, this.weaponText].forEach((text) => {
      text.setScale(textScale);
    });
    this.supportIcon.setScale(this.uiScale);
  }

  refresh(snapshot: HudSnapshot) {
    this.hullBar.update(snapshot.hull, snapshot.maxHull);
    this.shieldBar.update(snapshot.shield, snapshot.maxShield);
    this.boostBar.update(snapshot.boost, snapshot.maxBoost);

    this.scoreText.setText(`${Math.floor(snapshot.score).toLocaleString()}`);
    const tier = snapshot.comboKills >= 20 ? 4 : snapshot.comboKills >= 12 ? 3 : snapshot.comboKills >= 5 ? 2 : 1;
    this.comboText.setText(`x${tier}`);
    if (tier >= 3) {
      // Pulse effect for high combo tiers
      const pulse = 0.7 + 0.3 * Math.sin(this.scene.time.now * 0.008);
      this.comboText.setColor(tier >= 4 ? "#ff4444" : UI_COLORS.GOLD);
      this.comboText.setAlpha(pulse);
    } else {
      this.comboText.setColor(tier > 1 ? UI_COLORS.GOLD : UI_COLORS.GREY);
      this.comboText.setAlpha(1);
    }
    this.salvageText.setText(`Salvage $${snapshot.salvage}`);

    const cd = Math.ceil(snapshot.supportCooldownRemainingMs / 1000);
    const modeName = snapshot.supportMode.replace(/_/g, " ");
    this.supportText.setText(cd > 0 ? `${modeName} ${cd}s` : modeName);
    const supportIconKey =
      snapshot.supportMode === "emp_pulse"
        ? AssetKeys.UI.IconEmp
        : snapshot.supportMode === "drone_turret"
        ? AssetKeys.UI.IconDrone
        : AssetKeys.UI.IconMissile;
    if (this.scene.textures.exists(supportIconKey)) {
      this.supportIcon.setTexture(supportIconKey);
    }

    // Charge bar
    const chargePct = snapshot.chargeMs / MAX_CHARGE_MS;
    const showCharge = chargePct > 0;
    this.chargeBg.setVisible(showCharge);
    this.chargeBar.setVisible(showCharge);
    this.chargeLabel.setVisible(showCharge);
    if (showCharge) {
      this.chargeBar.width = Math.max(1, (this.barWidth - 38) * chargePct);
    }

    const formatTitle = (name: string) =>
      name.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    const objectives = snapshot.objectives
      .filter((obj) => !obj.completed)
      .map((obj) => {
        const progress = obj.target ? ` ${Math.floor(obj.progress)}/${obj.target}` : "";
        return `- ${obj.name}${progress}`;
      })
      .join("\n");
    this.objectiveText.setText(objectives ? `${formatTitle(snapshot.missionTitle)}\n${objectives}` : "");
    this.objectivePanel.setVisible(Boolean(objectives));
    this.objectiveText.setVisible(Boolean(objectives));

    const showBoss = typeof snapshot.bossHpRatio === "number";
    this.bossBarBg.setVisible(showBoss);
    this.bossBarFill.setVisible(showBoss);
    this.bossLabel.setVisible(showBoss);
    if (showBoss) {
      const bossW = this.bossBarBg.width - 6;
      this.bossBarFill.width = Math.max(1, bossW * Phaser.Math.Clamp(snapshot.bossHpRatio ?? 0, 0, 1));
      const phase = snapshot.bossPhase ?? 1;
      this.bossLabel.setText(phase > 1 ? `BOSS  Phase ${phase}` : "BOSS");
    }

    const warning =
      snapshot.hull <= snapshot.maxHull * 0.2
        ? "CRITICAL HULL"
        : snapshot.shield <= 0 && snapshot.maxShield > 0
        ? "SHIELD OFFLINE"
        : showBoss && (snapshot.bossPhase ?? 1) >= 3
        ? "BOSS ENRAGED"
        : "";
    this.warningText.setText(warning);
    this.warningText.setVisible(Boolean(warning));

    // Weapon indicator — shift up when boss bar is visible to avoid overlap
    const weaponYOffset = showBoss ? -66 : -46;
    const weaponOffset = anchorBottomCenter(this.scene, weaponYOffset, Math.round(12 * this.uiScale));
    this.weaponText.setPosition(weaponOffset.x, weaponOffset.y);
    if (snapshot.weaponName) {
      const lvl = snapshot.weaponLevel ?? 1;
      const stars = "\u2605".repeat(lvl);
      this.weaponText.setText(`${snapshot.weaponName} ${stars}`);
      this.weaponText.setColor(lvl >= 4 ? "#ffdd44" : lvl >= 3 ? "#88ffcc" : "#ff88cc");
      this.weaponText.setVisible(true);
    } else {
      this.weaponText.setVisible(false);
    }
  }
}
