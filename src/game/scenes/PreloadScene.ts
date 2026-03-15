import Phaser from "phaser";
import { ASSET_ENTRIES, REQUIRED_GROUPS } from "../config/assetRegistry";
import { FONT_SIZES, UI_COLORS } from "../config/constants";

export class PreloadScene extends Phaser.Scene {
  private failedKeys = new Set<string>();

  constructor() {
    super("Preload");
  }

  preload() {
    this.add.text(24, 24, "Loading Retro Diffusion assets...", {
      color: UI_COLORS.GOLD,
      fontSize: "22px",
    });
    const progressText = this.add.text(24, 56, "0%", { color: UI_COLORS.WHITE, fontSize: FONT_SIZES.MD });

    this.load.on("progress", (value: number) => {
      progressText.setText(`${Math.floor(value * 100)}%`);
    });

    this.load.on("loaderror", (file: Phaser.Loader.File) => {
      this.failedKeys.add(file.key);
    });

    for (const entry of ASSET_ENTRIES) {
      if (entry.spritesheet) {
        this.load.spritesheet(entry.key, entry.path, {
          frameWidth: entry.spritesheet.frameWidth,
          frameHeight: entry.spritesheet.frameHeight,
        });
      } else {
        this.load.image(entry.key, entry.path);
      }
    }
  }

  create() {
    const missingGroups = REQUIRED_GROUPS.filter((group) =>
      ASSET_ENTRIES.some((entry) => entry.category === group && entry.required && !this.textures.exists(entry.key))
    );

    if (this.failedKeys.size || missingGroups.length) {
      this.showAssetError(missingGroups);
      return;
    }

    this.createAnimations();
    this.scene.start("MainMenu");
  }

  private createAnimations() {
    if (this.textures.exists("fx_explosion") && !this.anims.exists("anim_explosion")) {
      this.anims.create({
        key: "anim_explosion",
        frames: this.anims.generateFrameNumbers("fx_explosion", { start: 0, end: 5 }),
        frameRate: 18,
        repeat: 0,
      });
    }
    if (this.textures.exists("fx_hit_spark") && !this.anims.exists("anim_hit_spark")) {
      this.anims.create({
        key: "anim_hit_spark",
        frames: this.anims.generateFrameNumbers("fx_hit_spark", { start: 0, end: 3 }),
        frameRate: 24,
        repeat: 0,
      });
    }
    if (this.textures.exists("fx_muzzle_flash") && !this.anims.exists("anim_muzzle_flash")) {
      this.anims.create({
        key: "anim_muzzle_flash",
        frames: this.anims.generateFrameNumbers("fx_muzzle_flash", { start: 0, end: 3 }),
        frameRate: 30,
        repeat: 0,
      });
    }
  }

  private showAssetError(missingGroups: string[]) {
    const failed = Array.from(this.failedKeys).slice(0, 16);
    const lines = [
      "Asset preload failed",
      "",
      "Missing required Retro Diffusion assets.",
      `Failed files: ${this.failedKeys.size}`,
      `Missing groups: ${missingGroups.join(", ") || "unknown"}`,
      "",
      ...failed.map((key) => `- ${key}`),
      "",
      "Run: python scripts/rd_generate.py --pass pass1",
      "Then: python scripts/rd_validate.py --strict",
    ];

    this.add.text(24, 96, lines.join("\n"), {
      fontSize: FONT_SIZES.SM_PLUS,
      color: UI_COLORS.ERROR_RED,
      wordWrap: { width: Math.max(400, this.scale.width - 48) },
    });
  }
}
