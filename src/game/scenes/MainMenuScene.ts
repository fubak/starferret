import Phaser from "phaser";
import { AssetKeys } from "../config/assetKeys";
import { DEPTH, FONT_SIZES, MISSION_ORDER, UI_COLORS } from "../config/constants";
import { anchorTopLeft, anchorTopRight, attachResize, getSafeZone } from "../systems/LayoutService";
import { GameSession } from "../systems/GameSession";
import { SaveService } from "../systems/SaveService";

function titleCase(id: string): string {
  return id.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function hoverButton(item: Phaser.GameObjects.Text, baseColor: string) {
  item.setInteractive({ useHandCursor: true });
  item.on("pointerover", () => { item.setColor(UI_COLORS.TEAL_BRIGHT); item.setScale(1.04); });
  item.on("pointerout", () => { item.setColor(baseColor); item.setScale(1); });
}

function buildPanel(scene: Phaser.Scene, x: number, y: number, width: number, height: number, alpha = 0.9) {
  const bg = scene.add.rectangle(x, y, width, height, 0x071018, alpha).setStrokeStyle(1, 0x35506b, 0.65);
  const top = scene.add.rectangle(x, y - height * 0.5 + 8, width - 24, 3, 0x6cd9ff, 0.55);
  const bottom = scene.add.rectangle(x, y + height * 0.5 - 8, width - 24, 2, 0xf3c969, 0.22);
  const glow = scene.add.rectangle(x, y, width + 10, height + 10, 0x15314a, 0.08);
  return [glow, bg, top, bottom];
}

export class MainMenuScene extends Phaser.Scene {
  private saveService = new SaveService();
  private dynamicObjects: Phaser.GameObjects.GameObject[] = [];

  constructor() {
    super("MainMenu");
  }

  create() {
    this.cameras.main.fadeIn(300, 0, 0, 0);
    this.render();
    attachResize(this, () => this.render());
  }

  private fadeToScene(sceneName: string, data?: Record<string, unknown>) {
    this.cameras.main.fadeOut(300, 0, 0, 0);
    this.cameras.main.once("camerafadeoutcomplete", () => {
      this.scene.start(sceneName, data);
    });
  }

  private render() {
    this.dynamicObjects.forEach((obj) => obj.destroy());
    this.dynamicObjects = [];

    const save = this.saveService.load();
    const safe = getSafeZone(this, 32);

    if (this.textures.exists(AssetKeys.Branding.MenuKeyArt)) {
      const img = this.textures.get(AssetKeys.Branding.MenuKeyArt).getSourceImage();
      const scaleX = this.scale.width / img.width;
      const scaleY = this.scale.height / img.height;
      const bgScale = Math.max(scaleX, scaleY);
      const bg = this.add
        .image(this.scale.width * 0.5, this.scale.height * 0.5, AssetKeys.Branding.MenuKeyArt)
        .setScale(bgScale)
        .setAlpha(0.35)
        .setDepth(0);
      this.dynamicObjects.push(bg);
    }

    const titlePos = { x: this.scale.width * 0.5, y: safe.top + 36 };
    const title = this.textures.exists(AssetKeys.Branding.Title)
      ? this.add.image(titlePos.x, titlePos.y, AssetKeys.Branding.Title).setScale(Math.min(2.2, this.scale.width / 1000))
      : this.add.text(titlePos.x, titlePos.y, "STAR FERRET", { fontSize: FONT_SIZES.HERO, color: UI_COLORS.GOLD, fontStyle: "bold" }).setOrigin(0.5);
    title.setDepth(DEPTH.MENU);
    this.dynamicObjects.push(title);

    const left = anchorTopLeft(this, 0, 130, 50);
    this.dynamicObjects.push(...buildPanel(this, left.x + 220, left.y + 150, 460, 380, 0.88).map((obj) => obj.setDepth(DEPTH.MENU - 1)));
    const menuItems: Array<{ label: string; onClick: () => void }> = [
      {
        label: "Start Campaign",
        onClick: () => {
          GameSession.selectedMissionId = save.campaign.unlockedMissionIds[0] ?? MISSION_ORDER[0];
          this.fadeToScene("Briefing");
        },
      },
      { label: "Mission Select", onClick: () => this.renderMissionSelect(save.campaign.unlockedMissionIds) },
      { label: "Upgrades", onClick: () => this.fadeToScene("UpgradeShop") },
      { label: "Options", onClick: () => this.renderOptions() },
      { label: "Credits", onClick: () => this.fadeToScene("Credits") },
    ];

    menuItems.forEach((entry, index) => {
      const item = this.add
        .text(left.x, left.y + index * 48, entry.label, { fontSize: FONT_SIZES.XL, color: UI_COLORS.WHITE, fontStyle: "bold" });
      hoverButton(item, UI_COLORS.WHITE);
      item.on("pointerup", entry.onClick);
      this.dynamicObjects.push(item);
    });

    // NG+ button when all missions cleared
    const allCleared = MISSION_ORDER.every((id) => save.campaign.clearedMissionIds.includes(id));
    if (allCleared) {
      const ngLabel = save.campaign.ngPlusLevel > 0
        ? `NEW GAME+ ${save.campaign.ngPlusLevel + 1}`
        : "NEW GAME+";
      const ngBtn = this.add
        .text(left.x, left.y + menuItems.length * 48, ngLabel, {
          fontSize: FONT_SIZES.XL,
          color: UI_COLORS.GOLD,
          fontStyle: "bold",
        });
      hoverButton(ngBtn, UI_COLORS.GOLD);
      ngBtn.on("pointerup", () => {
        this.saveService.startNewGamePlus();
        this.scene.start("MainMenu");
      });
      this.dynamicObjects.push(ngBtn);
    }

    const salvagePos = anchorTopLeft(this, 0, this.scale.height - 110, 50);
    const salvage = this.add.text(salvagePos.x, salvagePos.y, `Salvage: ${save.campaign.salvage}`, {
      fontSize: FONT_SIZES.LG,
      color: UI_COLORS.GOLD,
    });
    this.dynamicObjects.push(salvage);

    // Version label
    const ver = this.add.text(safe.right, safe.bottom - 16, "v1.0", {
      fontSize: FONT_SIZES.XS,
      color: UI_COLORS.DARK_GREY,
    }).setOrigin(1, 1);
    this.dynamicObjects.push(ver);
  }

  private renderMissionSelect(unlocked: string[]) {
    const panelW = this.scale.width * 0.6;
    const panelH = this.scale.height * 0.7;
    const bgParts = buildPanel(this, this.scale.width * 0.5, this.scale.height * 0.5, panelW, panelH, 0.95);
    const bg = bgParts[1];
    const title = this.add.text(bg.x - panelW * 0.44, bg.y - panelH * 0.43, "Mission Select", {
      fontSize: FONT_SIZES.XL,
      color: UI_COLORS.GOLD,
      fontStyle: "bold",
    });
    const list: Phaser.GameObjects.GameObject[] = [...bgParts, title];

    MISSION_ORDER.forEach((id, index) => {
      const available = unlocked.includes(id);
      const displayName = `${index + 1}. ${titleCase(id)}`;

      const item = this.add
        .text(title.x, title.y + 58 + index * 46, displayName, {
          fontSize: FONT_SIZES.LG_PLUS,
          color: available ? UI_COLORS.WHITE : UI_COLORS.DISABLED,
        });

      if (available) {
        hoverButton(item, UI_COLORS.WHITE);
        item.on("pointerup", () => {
          GameSession.selectedMissionId = id;
          list.forEach((obj) => obj.destroy());
          this.fadeToScene("Briefing");
        });
      } else {
        // Show lock reason
        const prevName = index > 0 ? titleCase(MISSION_ORDER[index - 1]) : "";
        const lockText = this.add.text(title.x + 320, title.y + 62 + index * 46, `Complete ${prevName} first`, {
          fontSize: FONT_SIZES.XS,
          color: UI_COLORS.DISABLED,
        });
        list.push(lockText);
      }
      list.push(item);
    });

    const close = this.add.text(bg.x + panelW * 0.44 - 12, bg.y + panelH * 0.44 - 12, "Close", {
      fontSize: FONT_SIZES.LG,
      color: UI_COLORS.TEAL,
    }).setOrigin(1, 1);
    hoverButton(close, UI_COLORS.TEAL);
    close.on("pointerup", () => list.forEach((obj) => obj.destroy()));
    list.push(close);
  }

  private renderOptions() {
    const save = this.saveService.load();
    const panelW = this.scale.width * 0.72;
    const panelH = this.scale.height * 0.8;
    const bgParts = buildPanel(this, this.scale.width * 0.5, this.scale.height * 0.5, panelW, panelH, 0.95);
    const bg = bgParts[1];
    const startX = bg.x - panelW * 0.44;
    const startY = bg.y - panelH * 0.42;

    const list: Phaser.GameObjects.GameObject[] = [...bgParts];
    list.push(this.add.text(startX, startY, "Options", { fontSize: FONT_SIZES.XL, color: UI_COLORS.GOLD, fontStyle: "bold" }));

    const volumeOpts: Array<{ key: "masterVolume" | "musicVolume" | "sfxVolume"; label: string }> = [
      { key: "masterVolume", label: "Master" },
      { key: "musicVolume", label: "Music" },
      { key: "sfxVolume", label: "SFX" },
    ];

    volumeOpts.forEach((option, index) => {
      const y = startY + 60 + index * 44;
      const text = this.add.text(startX, y, `${option.label}: ${Math.round(save.options[option.key] * 100)}%`, { fontSize: FONT_SIZES.LG, color: UI_COLORS.WHITE });

      const dec = this.add.text(startX + 360, y, " - ", { fontSize: FONT_SIZES.LG, color: "#f36e3d", fontStyle: "bold" })
        .setInteractive({ useHandCursor: true });
      const inc = this.add.text(startX + 410, y, " + ", { fontSize: FONT_SIZES.LG, color: UI_COLORS.TEAL, fontStyle: "bold" })
        .setInteractive({ useHandCursor: true });

      const update = (delta: number) => {
        const latest = this.saveService.load();
        const next = Phaser.Math.Clamp(latest.options[option.key] + delta, 0, 1);
        this.saveService.setOption(option.key, Number(next.toFixed(2)));
        text.setText(`${option.label}: ${Math.round(next * 100)}%`);
      };

      dec.on("pointerup", () => update(-0.1));
      inc.on("pointerup", () => update(0.1));
      list.push(text, dec, inc);
    });

    const enumRows: Array<{
      label: string;
      hint: string;
      values: string[];
      get: () => string;
      set: (value: string) => void;
    }> = [
      {
        label: "Display Quality",
        hint: "Controls particle detail and effects",
        values: ["high", "medium", "low"],
        get: () => this.saveService.load().options.displayQuality,
        set: (value) => this.saveService.setOption("displayQuality", value as "high" | "medium" | "low"),
      },
      {
        label: "UI Scale",
        hint: "HUD element sizing",
        values: ["auto", "compact", "comfortable"],
        get: () => this.saveService.load().options.uiScale,
        set: (value) => this.saveService.setOption("uiScale", value as "auto" | "compact" | "comfortable"),
      },
      {
        label: "Motion Reduction",
        hint: "Reduces screen shake and camera motion",
        values: ["off", "on"],
        get: () => (this.saveService.load().options.motionReduction ? "on" : "off"),
        set: (value) => this.saveService.setOption("motionReduction", value === "on"),
      },
      {
        label: "Fullscreen",
        hint: "",
        values: ["off", "on"],
        get: () => (this.saveService.load().options.fullscreenPreferred ? "on" : "off"),
        set: (value) => this.saveService.setOption("fullscreenPreferred", value === "on"),
      },
    ];

    enumRows.forEach((row, idx) => {
      const y = startY + 200 + idx * 46;
      const text = this.add.text(startX, y, `${row.label}: ${row.get()}`, { fontSize: FONT_SIZES.LG, color: UI_COLORS.WHITE });
      if (row.hint) {
        const hint = this.add.text(startX, y + 24, row.hint, { fontSize: FONT_SIZES.XS, color: UI_COLORS.DARK_GREY });
        list.push(hint);
      }
      const next = this.add.text(startX + 420, y, "cycle", { fontSize: FONT_SIZES.MD_PLUS, color: UI_COLORS.TEAL })
        .setInteractive({ useHandCursor: true });
      next.on("pointerup", () => {
        const current = row.get();
        const i = row.values.indexOf(current);
        const nextValue = row.values[(i + 1) % row.values.length];
        row.set(nextValue);
        text.setText(`${row.label}: ${row.get()}`);
      });
      list.push(text, next);
    });

    const close = this.add.text(bg.x + bg.width * 0.44 - 12, bg.y + bg.height * 0.44 - 12, "Close", {
      fontSize: FONT_SIZES.LG,
      color: UI_COLORS.TEAL,
    }).setOrigin(1, 1);
    hoverButton(close, UI_COLORS.TEAL);
    close.on("pointerup", () => list.forEach((obj) => obj.destroy()));
    list.push(close);
  }
}
