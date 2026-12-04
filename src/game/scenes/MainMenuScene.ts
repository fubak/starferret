import Phaser from "phaser";
import { AssetKeys } from "../config/assetKeys";
import { DEPTH, FONT_FAMILY_TITLE, FONT_SIZES, MISSION_DIFFICULTY, MISSION_ORDER, UI_COLORS } from "../config/constants";
import { menuDecorShipScale } from "../config/spriteScale";
import { MenuBackground } from "../ui/MenuBackground";
import { MenuKeyboard, MenuKeyboardItem } from "../ui/MenuKeyboard";
import { createPanelFrame } from "../ui/PanelFrame";
import { anchorTopLeft, anchorTopRight, attachResize, getSafeZone } from "../systems/LayoutService";
import { GameSession } from "../systems/GameSession";
import { SaveService } from "../systems/SaveService";
import { DifficultyLevel } from "../utils/types";

function titleCase(id: string): string {
  return id.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function hoverButton(item: Phaser.GameObjects.Text, baseColor: string) {
  item.setInteractive({ useHandCursor: true });
  item.on("pointerover", () => { item.setColor(UI_COLORS.TEAL_BRIGHT); item.setScale(1.04); });
  item.on("pointerout", () => { item.setColor(baseColor); item.setScale(1); });
}

export class MainMenuScene extends Phaser.Scene {
  private saveService = new SaveService();
  private dynamicObjects: Phaser.GameObjects.GameObject[] = [];
  private menuBackground?: MenuBackground;
  private menuKeyboard = new MenuKeyboard();
  private overlayCloseHandler?: () => void;

  constructor() {
    super("MainMenu");
  }

  create() {
    this.cameras.main.fadeIn(400, 0, 0, 0);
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
    this.tweens.killAll();
    this.time.removeAllEvents();

    const save = this.saveService.load();
    const w = this.scale.width;
    const h = this.scale.height;
    const safe = getSafeZone(this, 32);

    this.menuKeyboard.unbind(this);
    if (this.overlayCloseHandler) {
      this.input.keyboard?.off("keydown-ESC", this.overlayCloseHandler);
      this.overlayCloseHandler = undefined;
    }

    this.menuBackground?.destroy();
    this.menuBackground = new MenuBackground(this, this.saveService, {
      gradient: [0x020810, 0x020810, 0x0a1628, 0x0a1628],
      starCount: 80,
      nebula: true,
    });
    this.dynamicObjects.push(...this.menuBackground.build(w, h));

    // === Hero character — Sable, LARGE, left-center (StarFox style) ===
    const heroKey = this.textures.exists("branding_sable_hero") ? "branding_sable_hero" : "portrait_sable_voss";
    if (this.textures.exists(heroKey)) {
      const img = this.textures.get(heroKey).getSourceImage();
      // Scale hero to fill ~45% of screen height
      const targetHeight = h * 0.55;
      const heroScale = targetHeight / img.height;
      const heroX = w * 0.28;
      const heroY = h * 0.58;

      // Subtle shadow/glow behind character
      const heroGlow = this.add.graphics().setDepth(DEPTH.MENU - 2).setBlendMode(Phaser.BlendModes.ADD);
      this.dynamicObjects.push(heroGlow);
      this.time.addEvent({
        delay: 50,
        loop: true,
        callback: () => {
          heroGlow.clear();
          const pulse = 0.7 + 0.3 * Math.sin(this.time.now * 0.001);
          heroGlow.fillStyle(0x2266aa, 0.08 * pulse);
          heroGlow.fillCircle(heroX, heroY, targetHeight * 0.45);
          heroGlow.fillStyle(0x4488cc, 0.04 * pulse);
          heroGlow.fillCircle(heroX, heroY - targetHeight * 0.1, targetHeight * 0.55);
        },
      });

      const hero = this.add.image(heroX, heroY, heroKey)
        .setScale(heroScale)
        .setDepth(DEPTH.MENU - 1)
        .setAlpha(0);

      // Crop edges to hide fringe pixels from background removal
      const heroW = img.width * heroScale;
      const heroH = img.height * heroScale;
      const cropInset = 4 * heroScale; // trim a few px off each edge
      const heroMaskGfx = this.add.graphics().setVisible(false);
      heroMaskGfx.fillRoundedRect(
        heroX - heroW * 0.5 + cropInset,
        heroY - heroH * 0.5 + cropInset,
        heroW - cropInset * 2,
        heroH - cropInset * 2,
        6,
      );
      hero.setMask(heroMaskGfx.createGeometryMask());
      this.dynamicObjects.push(heroMaskGfx);

      // Fade in with slight upward slide
      this.tweens.add({
        targets: hero,
        alpha: 1,
        y: heroY,
        duration: 800,
        delay: 200,
        ease: "Power2",
      });
      hero.setY(heroY + 20); // start offset

      // Gentle idle breathing
      this.tweens.add({
        targets: hero,
        scaleX: heroScale * 1.008,
        scaleY: heroScale * 1.012,
        duration: 3200,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
        delay: 1000,
      });

      this.dynamicObjects.push(hero);
    }

    // === LAYER 4: Player ship — angled, flying in from right with engine trail ===
    if (this.textures.exists("ship_player")) {
      const shipScale = menuDecorShipScale(w);
      const shipX = w * 0.72;
      const shipY = h * 0.42;
      // Ship sprite faces UP (nose top, engines bottom).
      // Rotate so it looks like it's flying toward upper-left.
      // -0.4 rad ≈ -23° tilts nose toward upper-left.
      const shipRot = -0.4;

      const ship = this.add.image(shipX, shipY, "ship_player")
        .setScale(shipScale)
        .setDepth(DEPTH.MENU - 0.5)
        .setRotation(shipRot)
        .setAlpha(0);

      // Fly-in animation
      ship.setX(w + 100);
      this.tweens.add({
        targets: ship,
        x: shipX,
        alpha: 1,
        duration: 1200,
        delay: 400,
        ease: "Power3",
      });

      // Gentle bob after landing
      this.tweens.add({
        targets: ship,
        y: shipY - 6,
        duration: 2800,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
        delay: 1600,
      });

      // Engine trail particles — emit from two engine nozzles (bottom-left & bottom-right of sprite)
      const engineGfx = this.add.graphics().setDepth(DEPTH.MENU - 0.6).setBlendMode(Phaser.BlendModes.ADD);
      this.dynamicObjects.push(engineGfx);

      interface TrailParticle {
        x: number;
        y: number;
        vx: number;
        vy: number;
        life: number;
        maxLife: number;
        size: number;
      }
      const trailParticles: TrailParticle[] = [];

      // Two engines: local coords relative to ship center (sprite faces UP)
      // Each engine is at bottom of sprite, offset left/right by ~25% of width
      const engineLocalY = 0.38; // fraction of displayHeight from center (bottom)
      const engineLocalX = 0.16; // fraction of displayWidth from center (left/right)
      const cosR = Math.cos(shipRot);
      const sinR = Math.sin(shipRot);

      this.time.addEvent({
        delay: 40,
        loop: true,
        callback: () => {
          // Compute both engine nozzle positions in world coords
          const halfH = ship.displayHeight * engineLocalY;
          const halfW = ship.displayWidth * engineLocalX;

          // Rotate local offsets: left engine (-halfW, +halfH), right engine (+halfW, +halfH)
          const engines = [
            { lx: -halfW, ly: halfH },
            { lx: halfW, ly: halfH },
          ];

          // Exhaust direction (opposite of nose)
          const exhaustDirX = -sinR;
          const exhaustDirY = cosR;

          engineGfx.clear();

          for (const eng of engines) {
            // Rotate local pos by shipRot
            const wx = ship.x + (eng.lx * cosR - eng.ly * sinR);
            const wy = ship.y + (eng.lx * sinR + eng.ly * cosR);

            // Spawn trail particles from each nozzle
            if (ship.alpha > 0.5 && trailParticles.length < 40) {
              const speed = Phaser.Math.FloatBetween(30, 70);
              trailParticles.push({
                x: wx + Phaser.Math.FloatBetween(-2, 2),
                y: wy + Phaser.Math.FloatBetween(-2, 2),
                vx: exhaustDirX * speed + Phaser.Math.FloatBetween(-5, 5),
                vy: exhaustDirY * speed + Phaser.Math.FloatBetween(-5, 5),
                life: 550,
                maxLife: 550,
                size: 1.2 + Math.random() * 2.5,
              });
            }

            // Engine glow at each nozzle
            if (ship.alpha > 0.3) {
              const flicker = 0.7 + 0.3 * Math.sin(this.time.now * 0.006 + eng.lx);
              engineGfx.fillStyle(0x4499ff, 0.35 * flicker);
              engineGfx.fillCircle(wx, wy, 8 * flicker);
              engineGfx.fillStyle(0x88ccff, 0.2 * flicker);
              engineGfx.fillCircle(wx, wy, 13 * flicker);
            }
          }

          // Trail particles
          for (let i = trailParticles.length - 1; i >= 0; i--) {
            const p = trailParticles[i];
            p.life -= 40;
            p.x += p.vx * 0.04;
            p.y += p.vy * 0.04;
            if (p.life <= 0) {
              trailParticles.splice(i, 1);
              continue;
            }
            const alpha = (p.life / p.maxLife) * 0.5;
            const colorLerp = p.life / p.maxLife;
            const color = colorLerp > 0.5 ? 0x66bbff : 0x3366aa;
            engineGfx.fillStyle(color, alpha);
            engineGfx.fillCircle(p.x, p.y, p.size * (p.life / p.maxLife));
          }
        },
      });

      this.dynamicObjects.push(ship, engineGfx);
    }

    // === LAYER 5: Title — top center, large with glow ===
    const titleY = safe.top + 80;
    if (this.textures.exists(AssetKeys.Branding.Title)) {
      const titleScale = Math.min(2.8, w / 800);

      // Title glow behind
      const titleGlowGfx = this.add.graphics().setDepth(DEPTH.MENU - 0.1).setBlendMode(Phaser.BlendModes.ADD);
      this.dynamicObjects.push(titleGlowGfx);
      this.time.addEvent({
        delay: 60,
        loop: true,
        callback: () => {
          titleGlowGfx.clear();
          const pulse = 0.5 + 0.5 * Math.sin(this.time.now * 0.0012);
          titleGlowGfx.fillStyle(0xf3c969, 0.06 * pulse);
          titleGlowGfx.fillCircle(w * 0.5, titleY, 100 * titleScale);
        },
      });

      const title = this.add.image(w * 0.5, titleY, AssetKeys.Branding.Title)
        .setScale(titleScale)
        .setDepth(DEPTH.MENU);

      // Slam-in animation
      title.setScale(titleScale * 3).setAlpha(0);
      this.tweens.add({
        targets: title,
        scaleX: titleScale,
        scaleY: titleScale,
        alpha: 1,
        duration: 600,
        ease: "Back.easeOut",
      });

      this.dynamicObjects.push(title);
    } else {
      const title = this.add.text(w * 0.5, titleY, "STAR FERRET", {
        fontSize: FONT_SIZES.HERO,
        color: UI_COLORS.GOLD,
        fontStyle: "bold",
        fontFamily: FONT_FAMILY_TITLE,
      }).setOrigin(0.5).setDepth(DEPTH.MENU);

      title.setAlpha(0);
      this.tweens.add({
        targets: title,
        alpha: 1,
        duration: 600,
        ease: "Power2",
      });

      this.dynamicObjects.push(title);
    }

    // === LAYER 6: Menu items — right side, no box, floating with staggered fade-in ===
    const menuX = w * 0.68;
    const menuStartY = h * 0.55;
    const menuSpacing = 46;

    const keyboardItems: MenuKeyboardItem[] = [];
    const menuItems: Array<{ label: string; onClick: () => void }> = [
      {
        label: "Start Campaign",
        onClick: () => {
          GameSession.survivalMode = false;
          GameSession.selectedMissionId = save.campaign.unlockedMissionIds[0] ?? MISSION_ORDER[0];
          this.fadeToScene("ShipSelect");
        },
      },
      { label: "Mission Select", onClick: () => this.renderMissionSelect(save.campaign.unlockedMissionIds) },
      {
        label: "Survival Mode",
        onClick: () => {
          GameSession.survivalMode = true;
          this.fadeToScene("ShipSelect", { mode: "survival" });
        },
      },
      { label: "Upgrades", onClick: () => this.fadeToScene("UpgradeShop") },
      { label: "Options", onClick: () => this.renderOptions() },
      { label: "Credits", onClick: () => this.fadeToScene("Credits") },
    ];

    menuItems.forEach((entry, index) => {
      const itemY = menuStartY + index * menuSpacing;

      // Selection indicator bar (hidden until hover)
      const indicator = this.add.rectangle(menuX - 16, itemY + 10, 4, 24, 0xf3c969, 0)
        .setDepth(DEPTH.MENU);

      const item = this.add.text(menuX, itemY, entry.label, {
        fontSize: FONT_SIZES.XL,
        color: UI_COLORS.WHITE,
        fontStyle: "bold",
      }).setDepth(DEPTH.MENU).setAlpha(0);

      // Drop shadow for readability
      const shadow = this.add.text(menuX + 2, itemY + 2, entry.label, {
        fontSize: FONT_SIZES.XL,
        color: "#000000",
        fontStyle: "bold",
      }).setDepth(DEPTH.MENU - 0.01).setAlpha(0);

      // Staggered slide-in from right
      item.setX(menuX + 80);
      shadow.setX(menuX + 82);
      this.tweens.add({
        targets: item,
        x: menuX,
        alpha: 1,
        duration: 400,
        delay: 500 + index * 100,
        ease: "Power2",
      });
      this.tweens.add({
        targets: shadow,
        x: menuX + 2,
        alpha: 0.4,
        duration: 400,
        delay: 500 + index * 100,
        ease: "Power2",
      });

      // Enhanced hover with indicator bar
      item.setInteractive({ useHandCursor: true });
      item.on("pointerover", () => {
        item.setColor(UI_COLORS.TEAL_BRIGHT);
        item.setScale(1.06);
        shadow.setScale(1.06);
        indicator.setAlpha(1);
      });
      item.on("pointerout", () => {
        item.setColor(UI_COLORS.WHITE);
        item.setScale(1);
        shadow.setScale(1);
        indicator.setAlpha(0);
      });
      item.on("pointerup", entry.onClick);

      this.dynamicObjects.push(item, shadow, indicator);
      keyboardItems.push({ label: entry.label, onActivate: entry.onClick, text: item, indicator });
    });

    this.menuKeyboard.bind(this, { items: keyboardItems });

    // NG+ button
    const allCleared = MISSION_ORDER.every((id) => save.campaign.clearedMissionIds.includes(id));
    if (allCleared) {
      const ngIndex = menuItems.length;
      const ngY = menuStartY + ngIndex * menuSpacing;
      const ngLabel = save.campaign.ngPlusLevel > 0
        ? `NEW GAME+ ${save.campaign.ngPlusLevel + 1}`
        : "NEW GAME+";
      const ngBtn = this.add.text(menuX, ngY, ngLabel, {
        fontSize: FONT_SIZES.XL,
        color: UI_COLORS.GOLD,
        fontStyle: "bold",
      }).setDepth(DEPTH.MENU).setAlpha(0);

      ngBtn.setX(menuX + 80);
      this.tweens.add({
        targets: ngBtn,
        x: menuX,
        alpha: 1,
        duration: 400,
        delay: 500 + ngIndex * 100,
        ease: "Power2",
      });

      hoverButton(ngBtn, UI_COLORS.GOLD);
      ngBtn.on("pointerup", () => {
        this.saveService.startNewGamePlus();
        this.scene.start("MainMenu");
      });
      this.dynamicObjects.push(ngBtn);
    }

    // === LAYER 7: Currency display — bottom-right, subtle ===
    const currencyLines = [
      `Salvage: ${save.campaign.salvage}`,
      `Crystals: ${save.campaign.crystals ?? 0}`,
      `Dark Matter: ${save.campaign.darkMatter ?? 0}`,
    ];
    const currencyColors = [UI_COLORS.GOLD, "#aa88ff", "#bb44ff"];
    currencyLines.forEach((line, i) => {
      const ct = this.add.text(safe.right - 10, safe.bottom - 90 + i * 22, line, {
        fontSize: FONT_SIZES.SM_PLUS,
        color: currencyColors[i],
      }).setOrigin(1, 1).setDepth(DEPTH.MENU).setAlpha(0);
      this.tweens.add({ targets: ct, alpha: 0.8, duration: 600, delay: 1000 + i * 80 });
      this.dynamicObjects.push(ct);
    });

    // Version label
    const ver = this.add.text(safe.right, safe.bottom - 16, "v1.0", {
      fontSize: FONT_SIZES.XS,
      color: UI_COLORS.DARK_GREY,
    }).setOrigin(1, 1).setDepth(DEPTH.MENU);
    this.dynamicObjects.push(ver);

    // === LAYER 8: Ambient floating particles (gold/teal embers) ===
    const particleGfx = this.add.graphics().setDepth(DEPTH.MENU - 0.3).setBlendMode(Phaser.BlendModes.ADD);
    this.dynamicObjects.push(particleGfx);

    interface AmbientMote {
      x: number;
      y: number;
      vy: number;
      vx: number;
      life: number;
      maxLife: number;
      size: number;
      color: number;
    }
    const motes: AmbientMote[] = [];

    this.time.addEvent({
      delay: 400,
      loop: true,
      callback: () => {
        if (motes.length < 15) {
          motes.push({
            x: Math.random() * w,
            y: h + 10,
            vy: -(12 + Math.random() * 20),
            vx: Phaser.Math.FloatBetween(-4, 4),
            life: 4000,
            maxLife: 4000,
            size: 0.8 + Math.random() * 2,
            color: Math.random() > 0.6 ? 0xf3c969 : 0x4fe3d6,
          });
        }
      },
    });

    this.time.addEvent({
      delay: 33,
      loop: true,
      callback: () => {
        particleGfx.clear();
        for (let i = motes.length - 1; i >= 0; i--) {
          const p = motes[i];
          p.life -= 33;
          p.x += p.vx * 0.033;
          p.y += p.vy * 0.033;
          if (p.life <= 0) {
            motes.splice(i, 1);
            continue;
          }
          const alpha = (p.life / p.maxLife) * 0.45;
          particleGfx.fillStyle(p.color, alpha);
          particleGfx.fillCircle(p.x, p.y, p.size * (p.life / p.maxLife));
        }
      },
    });
  }

  private renderMissionSelect(unlocked: string[]) {
    const d = DEPTH.MENU + 2;
    const w = this.scale.width;
    const h = this.scale.height;
    const save = this.saveService.load();

    // Full-screen dark overlay
    const overlay = this.add.rectangle(w * 0.5, h * 0.5, w, h, 0x020810, 0.88).setDepth(d - 1);

    const list: Phaser.GameObjects.GameObject[] = [overlay];

    const closeOverlay = () => {
      list.forEach((obj) => obj.destroy());
      if (this.overlayCloseHandler) {
        this.input.keyboard?.off("keydown-ESC", this.overlayCloseHandler);
        this.overlayCloseHandler = undefined;
      }
    };
    this.overlayCloseHandler = closeOverlay;
    this.input.keyboard?.on("keydown-ESC", closeOverlay);

    // Title
    const title = this.add.text(w * 0.5, 32, "MISSION SELECT", {
      fontSize: FONT_SIZES.XL,
      color: UI_COLORS.GOLD,
      fontStyle: "bold",
      fontFamily: FONT_FAMILY_TITLE,
    }).setOrigin(0.5, 0).setDepth(d);
    list.push(title);

    // Accent separator
    const sep = this.add.rectangle(w * 0.5, 76, 280, 2, 0x6cd9ff, 0.5).setDepth(d);
    list.push(sep);

    // Mission metadata
    const MISSION_META: Record<string, { boss: string; subtitle: string; bgKey: string; accent: number }> = {
      border_orbit:      { boss: "Corsair Carrier",       subtitle: "Orbital patrol zone",        bgKey: "bg_border_orbit_far",      accent: 0x3388cc },
      glass_canyon:      { boss: "Razor Mole",            subtitle: "Crystal cavern run",         bgKey: "bg_glass_canyon_far",      accent: 0x44ccbb },
      verdant_monolith:  { boss: "Vine Sentinel",         subtitle: "Alien jungle ruins",         bgKey: "bg_verdant_monolith_far",  accent: 0x44aa66 },
      nebula_graveyard:  { boss: "Wraith Frigate",        subtitle: "Ghost fleet debris field",   bgKey: "bg_nebula_graveyard_far",  accent: 0x8855cc },
      magma_hive:        { boss: "Brood Furnace",         subtitle: "Volcanic hive core",         bgKey: "bg_magma_hive_far",        accent: 0xcc5533 },
      citadel_run:       { boss: "Regent Dreadnought",    subtitle: "Final assault",              bgKey: "bg_citadel_run_far",       accent: 0xcc3344 },
    };

    // Card layout — 3 columns x 2 rows
    const cols = 3;
    const cardW = Math.min(360, (w - 80) / cols - 20);
    const cardH = Math.min(180, (h - 140) / 2 - 20);
    const startX = (w - (cols * (cardW + 16) - 16)) * 0.5;
    const startY = 96;

    MISSION_ORDER.forEach((id, index) => {
      const available = unlocked.includes(id);
      const meta = MISSION_META[id];
      const col = index % cols;
      const row = Math.floor(index / cols);
      const cx = startX + col * (cardW + 16) + cardW * 0.5;
      const cy = startY + row * (cardH + 16) + cardH * 0.5;

      // Card background — dark panel
      const cardBg = this.add.rectangle(cx, cy, cardW, cardH, 0x0a1628, 0.92)
        .setStrokeStyle(1.5, available ? meta.accent : 0x333333, available ? 0.7 : 0.3)
        .setDepth(d);
      list.push(cardBg);

      // Preview image from parallax background texture
      if (meta.bgKey && this.textures.exists(meta.bgKey)) {
        const previewImg = this.add.image(cx, cy, meta.bgKey)
          .setDepth(d + 0.1);
        // Scale to fill card
        const tex = this.textures.get(meta.bgKey).getSourceImage();
        const scaleX = cardW / tex.width;
        const scaleY = cardH / tex.height;
        previewImg.setScale(Math.max(scaleX, scaleY));
        previewImg.setAlpha(available ? 0.35 : 0.1);
        // Crop to card bounds via mask
        const maskGfx = this.add.graphics().setVisible(false);
        maskGfx.fillRect(cx - cardW * 0.5, cy - cardH * 0.5, cardW, cardH);
        const mask = maskGfx.createGeometryMask();
        previewImg.setMask(mask);
        list.push(previewImg, maskGfx);
      }

      // Accent stripe at top of card
      const stripe = this.add.rectangle(cx, cy - cardH * 0.5 + 2, cardW - 4, 3,
        available ? meta.accent : 0x333333, available ? 0.8 : 0.3)
        .setDepth(d + 0.2);
      list.push(stripe);

      // Mission number badge
      const badge = this.add.text(cx - cardW * 0.5 + 10, cy - cardH * 0.5 + 10,
        `${index + 1}`, {
          fontSize: FONT_SIZES.XL,
          color: available ? "#ffffff" : UI_COLORS.DISABLED,
          fontStyle: "bold",
        }).setDepth(d + 0.3).setAlpha(available ? 0.25 : 0.12);
      list.push(badge);

      // Mission name
      const nameText = this.add.text(cx, cy - cardH * 0.5 + 20, titleCase(id), {
        fontSize: FONT_SIZES.LG,
        color: available ? "#ffffff" : UI_COLORS.DISABLED,
        fontStyle: "bold",
      }).setOrigin(0.5, 0).setDepth(d + 0.3);
      list.push(nameText);

      // Subtitle
      const subText = this.add.text(cx, cy - cardH * 0.5 + 46, meta.subtitle, {
        fontSize: FONT_SIZES.SM,
        color: available ? UI_COLORS.LIGHT_GREY : UI_COLORS.DISABLED,
      }).setOrigin(0.5, 0).setDepth(d + 0.3);
      list.push(subText);

      // Difficulty indicator
      const diff = MISSION_DIFFICULTY[id] ?? 1.0;
      const diffStars = diff <= 1.0 ? 1 : diff <= 1.15 ? 2 : diff <= 1.3 ? 3 : diff <= 1.45 ? 4 : 5;
      const starStr = "\u2605".repeat(diffStars) + "\u2606".repeat(5 - diffStars);
      const diffText = this.add.text(cx - cardW * 0.5 + 10, cy + cardH * 0.5 - 28, starStr, {
        fontSize: FONT_SIZES.SM_PLUS,
        color: available ? UI_COLORS.GOLD : UI_COLORS.DISABLED,
      }).setDepth(d + 0.3);
      list.push(diffText);

      // Boss name
      const bossText = this.add.text(cx + cardW * 0.5 - 10, cy + cardH * 0.5 - 28,
        `Boss: ${meta.boss}`, {
          fontSize: FONT_SIZES.XS,
          color: available ? UI_COLORS.TEAL : UI_COLORS.DISABLED,
        }).setOrigin(1, 0).setDepth(d + 0.3);
      list.push(bossText);

      // Best rank/score (if cleared)
      const bestRank = save.campaign.bestRanks[id];
      const bestScore = save.campaign.bestScores[id];
      if (bestRank || bestScore) {
        const rankColor = bestRank === "S" ? UI_COLORS.GOLD
          : bestRank === "A" ? UI_COLORS.TEAL_BRIGHT
            : bestRank === "B" ? UI_COLORS.WHITE
              : UI_COLORS.LIGHT_GREY;
        const rankLabel = bestRank ? `Rank ${bestRank}` : "";
        const scoreLabel = bestScore ? `${bestScore.toLocaleString()} pts` : "";
        const clearText = this.add.text(cx, cy + 10, [rankLabel, scoreLabel].filter(Boolean).join("  "), {
          fontSize: FONT_SIZES.SM_PLUS,
          color: rankColor,
          fontStyle: "bold",
        }).setOrigin(0.5, 0).setDepth(d + 0.3);
        list.push(clearText);
      }

      // Locked overlay
      if (!available) {
        const lockOverlay = this.add.rectangle(cx, cy, cardW, cardH, 0x000000, 0.5).setDepth(d + 0.4);
        const lockIcon = this.add.text(cx, cy, "LOCKED", {
          fontSize: FONT_SIZES.LG,
          color: UI_COLORS.DISABLED,
          fontStyle: "bold",
        }).setOrigin(0.5).setDepth(d + 0.5);
        const prevName = index > 0 ? titleCase(MISSION_ORDER[index - 1]) : "";
        const lockHint = this.add.text(cx, cy + 24, `Complete ${prevName}`, {
          fontSize: FONT_SIZES.XS,
          color: UI_COLORS.DISABLED,
        }).setOrigin(0.5).setDepth(d + 0.5);
        list.push(lockOverlay, lockIcon, lockHint);
      } else {
        // Make card interactive
        cardBg.setInteractive({ useHandCursor: true });
        cardBg.on("pointerover", () => {
          cardBg.setStrokeStyle(2, meta.accent, 1);
          nameText.setColor(UI_COLORS.TEAL_BRIGHT);
        });
        cardBg.on("pointerout", () => {
          cardBg.setStrokeStyle(1.5, meta.accent, 0.7);
          nameText.setColor("#ffffff");
        });
        cardBg.on("pointerup", () => {
          GameSession.survivalMode = false;
          GameSession.selectedMissionId = id;
          closeOverlay();
          this.fadeToScene("ShipSelect");
        });
      }
    });

    // Close button
    const close = this.add.text(w * 0.5, h - 36, "Close", {
      fontSize: FONT_SIZES.LG,
      color: UI_COLORS.TEAL,
    }).setOrigin(0.5).setDepth(d);
    hoverButton(close, UI_COLORS.TEAL);
    close.on("pointerup", closeOverlay);
    list.push(close);
  }

  private renderOptions() {
    const d = DEPTH.MENU + 2;
    const save = this.saveService.load();
    const panelW = this.scale.width * 0.72;
    const panelH = this.scale.height * 0.8;
    const cx = this.scale.width * 0.5;
    const cy = this.scale.height * 0.5;
    const bgParts = createPanelFrame(this, { x: cx, y: cy, width: panelW, height: panelH, variant: "options", depth: d, alpha: 0.92 });
    const startX = cx - panelW * 0.44;
    const startY = cy - panelH * 0.42;

    const list: Phaser.GameObjects.GameObject[] = [...bgParts];
    const closeOverlay = () => {
      list.forEach((obj) => obj.destroy());
      if (this.overlayCloseHandler) {
        this.input.keyboard?.off("keydown-ESC", this.overlayCloseHandler);
        this.overlayCloseHandler = undefined;
      }
    };
    this.overlayCloseHandler = closeOverlay;
    this.input.keyboard?.on("keydown-ESC", closeOverlay);

    list.push(
      this.add.text(startX, startY, "Options", {
        fontSize: FONT_SIZES.XL,
        color: UI_COLORS.GOLD,
        fontStyle: "bold",
        fontFamily: FONT_FAMILY_TITLE,
      }).setDepth(d),
    );

    const volumeOpts: Array<{ key: "masterVolume" | "musicVolume" | "sfxVolume"; label: string }> = [
      { key: "masterVolume", label: "Master" },
      { key: "musicVolume", label: "Music" },
      { key: "sfxVolume", label: "SFX" },
    ];

    volumeOpts.forEach((option, index) => {
      const y = startY + 60 + index * 44;
      const text = this.add.text(startX, y, `${option.label}: ${Math.round(save.options[option.key] * 100)}%`, { fontSize: FONT_SIZES.LG, color: UI_COLORS.WHITE }).setDepth(d);

      const dec = this.add.text(startX + 360, y, " - ", { fontSize: FONT_SIZES.LG, color: "#f36e3d", fontStyle: "bold" })
        .setInteractive({ useHandCursor: true }).setDepth(d);
      const inc = this.add.text(startX + 410, y, " + ", { fontSize: FONT_SIZES.LG, color: UI_COLORS.TEAL, fontStyle: "bold" })
        .setInteractive({ useHandCursor: true }).setDepth(d);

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

    const DIFFICULTY_HINTS: Record<string, string> = {
      easy: "Fewer enemies, more health, less damage",
      normal: "Balanced challenge for most players",
      hard: "More enemies, higher damage, greater rewards",
    };

    const DIFFICULTY_COLORS: Record<string, string> = {
      easy: UI_COLORS.SUCCESS_GREEN,
      normal: UI_COLORS.WHITE,
      hard: UI_COLORS.RED,
    };

    const enumRows: Array<{
      label: string;
      hint: string;
      values: string[];
      get: () => string;
      set: (value: string) => void;
      colorMap?: Record<string, string>;
    }> = [
      {
        label: "Difficulty",
        hint: DIFFICULTY_HINTS[save.options.difficulty ?? "normal"],
        values: ["easy", "normal", "hard"],
        get: () => this.saveService.load().options.difficulty ?? "normal",
        set: (value) => this.saveService.setOption("difficulty", value as DifficultyLevel),
        colorMap: DIFFICULTY_COLORS,
      },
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
        hint: "Reduces screen shake, camera motion, and menu background animation",
        values: ["off", "on"],
        get: () => (this.saveService.load().options.motionReduction ? "on" : "off"),
        set: (value) => {
          this.saveService.setOption("motionReduction", value === "on");
          this.render();
        },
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
      const currentValue = row.get();
      const labelColor = row.colorMap?.[currentValue] ?? UI_COLORS.WHITE;
      const text = this.add.text(startX, y, `${row.label}: ${currentValue}`, { fontSize: FONT_SIZES.LG, color: labelColor }).setDepth(d);
      let hint: Phaser.GameObjects.Text | null = null;
      if (row.hint) {
        hint = this.add.text(startX, y + 24, row.hint, { fontSize: FONT_SIZES.XS, color: UI_COLORS.DARK_GREY }).setDepth(d);
        list.push(hint);
      }
      const next = this.add.text(startX + 420, y, "cycle", { fontSize: FONT_SIZES.MD_PLUS, color: UI_COLORS.TEAL })
        .setInteractive({ useHandCursor: true }).setDepth(d);
      next.on("pointerup", () => {
        const current = row.get();
        const i = row.values.indexOf(current);
        const nextValue = row.values[(i + 1) % row.values.length];
        row.set(nextValue);
        const newValue = row.get();
        const newColor = row.colorMap?.[newValue] ?? UI_COLORS.WHITE;
        text.setText(`${row.label}: ${newValue}`);
        text.setColor(newColor);
        // Update hint text for difficulty changes
        if (row.label === "Difficulty" && hint) {
          hint.setText(DIFFICULTY_HINTS[newValue] ?? "");
        }
      });
      list.push(text, next);
    });

    const close = this.add.text(cx + panelW * 0.44 - 12, cy + panelH * 0.44 - 12, "Close", {
      fontSize: FONT_SIZES.LG,
      color: UI_COLORS.TEAL,
    }).setOrigin(1, 1).setDepth(d);
    hoverButton(close, UI_COLORS.TEAL);
    close.on("pointerup", closeOverlay);
    list.push(close);
  }

  shutdown() {
    this.menuKeyboard.unbind(this);
    this.menuBackground?.destroy();
    if (this.overlayCloseHandler) {
      this.input.keyboard?.off("keydown-ESC", this.overlayCloseHandler);
    }
  }
}
