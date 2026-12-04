import Phaser from "phaser";
import shipsData from "../../data/ships.json";
import { DEPTH, FONT_FAMILY_TITLE, FONT_SIZES, UI_COLORS } from "../config/constants";
import { getSafeZone, attachResize } from "../systems/LayoutService";
import { GameSession } from "../systems/GameSession";
import { MenuBackground } from "../ui/MenuBackground";
import { SaveService } from "../systems/SaveService";
import { CurrencyType, ShipDefinition } from "../utils/types";

const shipDefs: readonly ShipDefinition[] = (shipsData as { ships: ShipDefinition[] }).ships;

// ---------------------------------------------------------------------------
// Currency display config
// ---------------------------------------------------------------------------

const CURRENCY_DISPLAY: ReadonlyArray<{
  key: CurrencyType;
  label: string;
  color: string;
  saveKey: "salvage" | "crystals" | "darkMatter";
}> = [
  { key: "salvage", label: "Salvage", color: UI_COLORS.GOLD, saveKey: "salvage" },
  { key: "crystals", label: "Crystals", color: UI_COLORS.TEAL, saveKey: "crystals" },
  { key: "dark_matter", label: "Dark Matter", color: "#cc66ff", saveKey: "darkMatter" },
];

const CURRENCY_COLOR: Record<CurrencyType, string> = {
  salvage: UI_COLORS.GOLD,
  crystals: UI_COLORS.TEAL,
  dark_matter: "#cc66ff",
};

// ---------------------------------------------------------------------------
// Stat bar config
// ---------------------------------------------------------------------------

interface StatBarConfig {
  readonly label: string;
  readonly getValue: (ship: ShipDefinition) => number;
  readonly maxValue: number;
  readonly color: number;
}

const STAT_BARS: readonly StatBarConfig[] = [
  { label: "Hull", getValue: (s) => s.baseHull, maxValue: 200, color: UI_COLORS.HEALTH_RED },
  { label: "Shield", getValue: (s) => s.baseShield, maxValue: 150, color: UI_COLORS.SHIELD_BLUE },
  { label: "Speed", getValue: (s) => s.maxSpeed, maxValue: 250, color: UI_COLORS.BOOST_GREEN },
  { label: "Damage", getValue: (s) => (s.modifiers?.damageMultiplier ?? 1) * 100, maxValue: 150, color: UI_COLORS.BOSS_ORANGE },
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function hoverButton(item: Phaser.GameObjects.Text, baseColor: string) {
  item.setInteractive({ useHandCursor: true });
  item.on("pointerover", () => { item.setColor(UI_COLORS.TEAL_BRIGHT); item.setScale(1.04); });
  item.on("pointerout", () => { item.setColor(baseColor); item.setScale(1); });
}

function currencyLabel(type: CurrencyType): string {
  switch (type) {
    case "salvage": return "Salvage";
    case "crystals": return "Crystals";
    case "dark_matter": return "Dark Matter";
    default: return "???";
  }
}

// ---------------------------------------------------------------------------
// Scene
// ---------------------------------------------------------------------------

export class ShipSelectScene extends Phaser.Scene {
  private readonly saveService = new SaveService();
  private dynamicObjects: Phaser.GameObjects.GameObject[] = [];
  private menuBackground?: MenuBackground;

  constructor() {
    super("ShipSelect");
  }

  init(data?: { mode?: string }) {
    GameSession.survivalMode = data?.mode === "survival";
  }

  create() {
    this.cameras.main.fadeIn(400, 0, 0, 0);
    this.render();
    attachResize(this, () => this.render());
    this.input.keyboard?.on("keydown-ESC", this.onEsc);
    this.input.keyboard?.on("keydown-ENTER", this.onLaunch);
    this.events.once("shutdown", () => {
      this.input.keyboard?.off("keydown-ESC", this.onEsc);
      this.input.keyboard?.off("keydown-ENTER", this.onLaunch);
    });
  }

  private readonly onEsc = () => this.fadeToScene("MainMenu");

  private readonly onLaunch = () => {
    const save = this.saveService.load();
    if (!save.campaign.unlockedShipIds.includes(save.campaign.selectedShipId)) {
      return;
    }
    this.launchSelectedShip();
  };

  // -----------------------------------------------------------------------
  // Fade helper
  // -----------------------------------------------------------------------

  private fadeToScene(sceneName: string, data?: Record<string, unknown>) {
    this.cameras.main.fadeOut(300, 0, 0, 0);
    this.cameras.main.once("camerafadeoutcomplete", () => {
      this.scene.start(sceneName, data);
    });
  }

  // -----------------------------------------------------------------------
  // Full render
  // -----------------------------------------------------------------------

  private render() {
    this.dynamicObjects.forEach((obj) => obj.destroy());
    this.dynamicObjects = [];
    this.tweens.killAll();
    this.time.removeAllEvents();

    const save = this.saveService.load();
    const w = this.scale.width;
    const h = this.scale.height;
    const safe = getSafeZone(this, 32);

    // === Background ===
    this.renderBackground(w, h);

    const survival = GameSession.survivalMode;
    const titleStr = survival ? "SURVIVAL — SELECT YOUR SHIP" : "SELECT YOUR SHIP";

    const title = this.add.text(w * 0.5, safe.top + 10, titleStr, {
      fontSize: FONT_SIZES.XL,
      color: UI_COLORS.GOLD,
      fontStyle: "bold",
      letterSpacing: 4,
      fontFamily: FONT_FAMILY_TITLE,
    }).setOrigin(0.5, 0).setDepth(DEPTH.MENU).setAlpha(0);

    this.tweens.add({ targets: title, alpha: 1, duration: 400, delay: 100 });
    this.dynamicObjects.push(title);

    const subtitle = this.add.text(
      w * 0.5,
      safe.top + 52,
      survival ? "Endless waves — no briefing, fight until you fall" : "Choose hull for the next mission",
      {
        fontSize: FONT_SIZES.SM,
        color: UI_COLORS.TEAL,
        fontStyle: "bold",
      },
    ).setOrigin(0.5, 0).setDepth(DEPTH.MENU).setAlpha(0);

    this.tweens.add({ targets: subtitle, alpha: 0.85, duration: 400, delay: 180 });
    this.dynamicObjects.push(subtitle);

    // Decorative line under title
    const lineGfx = this.add.graphics().setDepth(DEPTH.MENU);
    const lineW = Math.min(500, w * 0.6);
    lineGfx.fillStyle(0xf3c969, 0.4);
    lineGfx.fillRect(w * 0.5 - lineW * 0.5, safe.top + 76, lineW, 2);
    lineGfx.fillStyle(0x4fe3d6, 0.25);
    lineGfx.fillRect(w * 0.5 - lineW * 0.35, safe.top + 80, lineW * 0.7, 1);
    this.dynamicObjects.push(lineGfx);

    // === Currency display — top right ===
    this.renderCurrencyDisplay(safe, save);

    // === Ship cards ===
    const cardAreaY = safe.top + 100;
    const cardAreaH = h - 180 - cardAreaY;
    const cardW = Math.min(280, (w - 120) / shipDefs.length);
    const cardH = Math.min(500, cardAreaH);
    const totalCardsW = shipDefs.length * cardW + (shipDefs.length - 1) * 20;
    const startX = (w - totalCardsW) * 0.5 + cardW * 0.5;

    shipDefs.forEach((ship, index) => {
      const cx = startX + index * (cardW + 20);
      const cy = cardAreaY + cardH * 0.5 + 10;
      this.renderShipCard(ship, cx, cy, cardW, cardH, save, index);
    });

    // === Bottom buttons ===
    this.renderBottomButtons(w, h, safe);

    // === Ambient particles ===
    this.renderAmbientParticles(w, h);
  }

  // -----------------------------------------------------------------------
  // Background
  // -----------------------------------------------------------------------

  private renderBackground(w: number, h: number) {
    this.menuBackground?.destroy();
    this.menuBackground = new MenuBackground(this, this.saveService);
    this.dynamicObjects.push(...this.menuBackground.build(w, h));
  }

  private launchSelectedShip() {
    const save = this.saveService.load();
    if (GameSession.survivalMode) {
      this.fadeToScene("Survival");
      return;
    }
    if (!GameSession.selectedMissionId || !save.campaign.unlockedMissionIds.includes(GameSession.selectedMissionId)) {
      GameSession.selectedMissionId = save.campaign.unlockedMissionIds[0] ?? "border_orbit";
    }
    this.fadeToScene("Briefing");
  }

  // -----------------------------------------------------------------------
  // Currency display
  // -----------------------------------------------------------------------

  private renderCurrencyDisplay(
    safe: { left: number; top: number; right: number; bottom: number },
    save: ReturnType<SaveService["load"]>,
  ) {
    let cx = safe.right - 10;
    const cy = safe.top + 6;
    const d = DEPTH.MENU;

    for (let i = CURRENCY_DISPLAY.length - 1; i >= 0; i--) {
      const cur = CURRENCY_DISPLAY[i];
      const amount = save.campaign[cur.saveKey] as number;
      const txt = this.add.text(cx, cy, `${cur.label}: ${amount}`, {
        fontSize: FONT_SIZES.SM,
        color: cur.color,
      }).setOrigin(1, 0).setDepth(d).setAlpha(0);

      this.tweens.add({ targets: txt, alpha: 0.85, duration: 300, delay: 150 + i * 80 });
      this.dynamicObjects.push(txt);
      cx -= txt.width + 24;
    }
  }

  // -----------------------------------------------------------------------
  // Ship card
  // -----------------------------------------------------------------------

  private renderShipCard(
    ship: ShipDefinition,
    cx: number,
    cy: number,
    cardW: number,
    cardH: number,
    save: ReturnType<SaveService["load"]>,
    index: number,
  ) {
    const d = DEPTH.MENU;
    const isUnlocked = save.campaign.unlockedShipIds.includes(ship.id);
    const isSelected = save.campaign.selectedShipId === ship.id;

    const borderColor = isSelected ? 0x4fe3d6 : 0x35506b;
    const borderAlpha = isSelected ? 0.9 : 0.5;

    // Card background
    const cardBg = this.add.rectangle(cx, cy, cardW, cardH, 0x071018, 0.88)
      .setStrokeStyle(2, borderColor, borderAlpha)
      .setDepth(d);

    // Selected glow
    if (isSelected) {
      const glow = this.add.rectangle(cx, cy, cardW + 8, cardH + 8, 0x4fe3d6, 0.06)
        .setDepth(d - 0.1);
      this.dynamicObjects.push(glow);
    }

    // Top accent line
    const topLine = this.add.rectangle(cx, cy - cardH * 0.5 + 4, cardW - 16, 2, 0x6cd9ff, 0.45)
      .setDepth(d + 0.1);

    this.dynamicObjects.push(cardBg, topLine);

    // --- Card content ---
    let y = cy - cardH * 0.5 + 18;

    // Ship sprite
    const textureKey = this.textures.exists(ship.textureKey) ? ship.textureKey : "ship_player";
    if (this.textures.exists(textureKey)) {
      const img = this.textures.get(textureKey).getSourceImage();
      const maxSpriteH = cardH * 0.22;
      const maxSpriteW = cardW * 0.6;
      const spriteScale = Math.min(maxSpriteW / img.width, maxSpriteH / img.height, 3);
      const shipSprite = this.add.image(cx, y + maxSpriteH * 0.5, textureKey)
        .setScale(spriteScale)
        .setDepth(d + 0.2);

      if (!isUnlocked) {
        shipSprite.setTint(0x333333);
      }
      this.dynamicObjects.push(shipSprite);
      y += maxSpriteH + 8;
    } else {
      y += 40;
    }

    // Ship name
    const nameText = this.add.text(cx, y, ship.displayName, {
      fontSize: FONT_SIZES.LG,
      color: UI_COLORS.GOLD,
      fontStyle: "bold",
    }).setOrigin(0.5, 0).setDepth(d + 0.2);
    this.dynamicObjects.push(nameText);
    y += 30;

    // Description
    const descText = this.add.text(cx, y, ship.description, {
      fontSize: FONT_SIZES.XS,
      color: UI_COLORS.WHITE,
      wordWrap: { width: cardW - 28 },
      align: "center",
    }).setOrigin(0.5, 0).setDepth(d + 0.2).setAlpha(0.75);
    this.dynamicObjects.push(descText);
    y += descText.height + 14;

    // Stat bars
    const barW = cardW - 40;
    const barH = 8;
    for (const stat of STAT_BARS) {
      const value = stat.getValue(ship);
      const ratio = Phaser.Math.Clamp(value / stat.maxValue, 0, 1);

      const label = this.add.text(cx - barW * 0.5, y, stat.label, {
        fontSize: FONT_SIZES.XS,
        color: UI_COLORS.GREY,
      }).setOrigin(0, 0).setDepth(d + 0.2);

      const barBg = this.add.rectangle(cx - barW * 0.5 + barW, y + 8, barW * 0.55, barH, 0x1a2030, 0.8)
        .setOrigin(1, 0.5).setDepth(d + 0.2);

      const barFill = this.add.rectangle(
        cx - barW * 0.5 + barW - barW * 0.55,
        y + 8,
        barW * 0.55 * ratio,
        barH,
        stat.color,
        0.85,
      ).setOrigin(0, 0.5).setDepth(d + 0.3);

      this.dynamicObjects.push(label, barBg, barFill);
      y += 22;
    }

    y += 6;

    // Evolution tier (stars)
    const currentTier = save.campaign.shipEvolutionTiers[ship.id] ?? 1;
    const maxTier = (ship.evolutions?.length ?? 0) + 1;
    const starStr = Array.from({ length: maxTier }, (_, i) => i < currentTier ? "\u2605" : "\u2606").join("");
    const starsText = this.add.text(cx, y, starStr, {
      fontSize: FONT_SIZES.MD,
      color: UI_COLORS.GOLD,
    }).setOrigin(0.5, 0).setDepth(d + 0.2);
    this.dynamicObjects.push(starsText);
    y += 28;

    // Lock / Select badge
    if (!isUnlocked) {
      const lockLabel = this.add.text(cx, y, `\uD83D\uDD12 ${ship.unlockCost} ${currencyLabel(ship.unlockCurrency)}`, {
        fontSize: FONT_SIZES.SM,
        color: CURRENCY_COLOR[ship.unlockCurrency],
      }).setOrigin(0.5, 0).setDepth(d + 0.2);
      this.dynamicObjects.push(lockLabel);

      // Click to unlock
      cardBg.setInteractive({ useHandCursor: true });
      cardBg.on("pointerover", () => { cardBg.setStrokeStyle(2, 0xf3c969, 0.8); });
      cardBg.on("pointerout", () => { cardBg.setStrokeStyle(2, borderColor, borderAlpha); });
      cardBg.on("pointerup", () => {
        const success = this.saveService.unlockShip(ship.id, ship.unlockCost, ship.unlockCurrency);
        if (success) {
          this.saveService.selectShip(ship.id);
          this.render();
        } else {
          this.showFlashMessage(`Not enough ${currencyLabel(ship.unlockCurrency)}!`, UI_COLORS.RED);
        }
      });
    } else if (isSelected) {
      const badge = this.add.text(cx, y, "SELECTED", {
        fontSize: FONT_SIZES.SM,
        color: UI_COLORS.TEAL,
        fontStyle: "bold",
      }).setOrigin(0.5, 0).setDepth(d + 0.2);
      this.dynamicObjects.push(badge);
    } else {
      const selectBtn = this.add.text(cx, y, "SELECT", {
        fontSize: FONT_SIZES.SM,
        color: UI_COLORS.WHITE,
        fontStyle: "bold",
      }).setOrigin(0.5, 0).setDepth(d + 0.2);

      cardBg.setInteractive({ useHandCursor: true });
      cardBg.on("pointerover", () => {
        cardBg.setStrokeStyle(2, 0x4fe3d6, 0.8);
        selectBtn.setColor(UI_COLORS.TEAL_BRIGHT);
      });
      cardBg.on("pointerout", () => {
        cardBg.setStrokeStyle(2, borderColor, borderAlpha);
        selectBtn.setColor(UI_COLORS.WHITE);
      });
      cardBg.on("pointerup", () => {
        this.saveService.selectShip(ship.id);
        this.render();
      });
      this.dynamicObjects.push(selectBtn);
    }

    // Fade-in animation for the card
    const cardObjects = this.dynamicObjects;
    cardBg.setAlpha(0);
    this.tweens.add({
      targets: cardBg,
      alpha: 0.88,
      duration: 350,
      delay: 200 + index * 120,
    });
  }

  // -----------------------------------------------------------------------
  // Bottom buttons
  // -----------------------------------------------------------------------

  private renderBottomButtons(
    w: number,
    h: number,
    safe: { left: number; top: number; right: number; bottom: number },
  ) {
    const btnY = h - 40;
    const d = DEPTH.MENU;

    // LAUNCH button — center
    const launch = this.add.text(w * 0.5, btnY, "LAUNCH", {
      fontSize: FONT_SIZES.XL,
      color: UI_COLORS.TEAL,
      fontStyle: "bold",
    }).setOrigin(0.5, 1).setDepth(d).setAlpha(0);

    hoverButton(launch, UI_COLORS.TEAL);
    launch.on("pointerup", () => this.onLaunch());
    this.tweens.add({ targets: launch, alpha: 1, duration: 400, delay: 500 });
    this.dynamicObjects.push(launch);

    // Launch glow
    const launchGlow = this.add.graphics().setDepth(d - 0.5).setBlendMode(Phaser.BlendModes.ADD);
    this.time.addEvent({
      delay: 50,
      loop: true,
      callback: () => {
        launchGlow.clear();
        if (launch.alpha > 0.5) {
          const pulse = 0.3 + 0.7 * Math.abs(Math.sin(this.time.now * 0.002));
          launchGlow.fillStyle(0x4fe3d6, 0.04 * pulse);
          launchGlow.fillCircle(w * 0.5, btnY - 16, 70);
        }
      },
    });
    this.dynamicObjects.push(launchGlow);

    // EQUIPMENT button — left of launch
    const equip = this.add.text(safe.left + 20, btnY, "EQUIPMENT", {
      fontSize: FONT_SIZES.LG,
      color: UI_COLORS.GOLD,
      fontStyle: "bold",
    }).setOrigin(0, 1).setDepth(d).setAlpha(0);

    hoverButton(equip, UI_COLORS.GOLD);
    equip.on("pointerup", () => this.fadeToScene("Equipment"));
    this.tweens.add({ targets: equip, alpha: 0.9, duration: 400, delay: 550 });
    this.dynamicObjects.push(equip);

    // BACK button — right side
    const back = this.add.text(safe.right - 20, btnY, "BACK", {
      fontSize: FONT_SIZES.LG,
      color: UI_COLORS.GREY,
    }).setOrigin(1, 1).setDepth(d).setAlpha(0);

    hoverButton(back, UI_COLORS.GREY);
    back.on("pointerup", () => this.fadeToScene("MainMenu"));
    this.tweens.add({ targets: back, alpha: 0.7, duration: 400, delay: 600 });
    this.dynamicObjects.push(back);

    // Separator line above buttons
    const sepGfx = this.add.graphics().setDepth(d - 0.5);
    sepGfx.fillStyle(0x35506b, 0.3);
    sepGfx.fillRect(safe.left, btnY - 54, w - safe.left * 2, 1);
    this.dynamicObjects.push(sepGfx);
  }

  // -----------------------------------------------------------------------
  // Ambient particles
  // -----------------------------------------------------------------------

  private renderAmbientParticles(w: number, h: number) {
    const particleGfx = this.add.graphics().setDepth(DEPTH.MENU - 0.3).setBlendMode(Phaser.BlendModes.ADD);
    this.dynamicObjects.push(particleGfx);

    interface Mote { x: number; y: number; vy: number; vx: number; life: number; maxLife: number; size: number; color: number }
    const motes: Mote[] = [];

    this.time.addEvent({
      delay: 500,
      loop: true,
      callback: () => {
        if (motes.length < 12) {
          motes.push({
            x: Math.random() * w,
            y: h + 10,
            vy: -(10 + Math.random() * 18),
            vx: Phaser.Math.FloatBetween(-3, 3),
            life: 4500,
            maxLife: 4500,
            size: 0.6 + Math.random() * 1.8,
            color: Math.random() > 0.5 ? 0xf3c969 : 0x4fe3d6,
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
          const alpha = (p.life / p.maxLife) * 0.4;
          particleGfx.fillStyle(p.color, alpha);
          particleGfx.fillCircle(p.x, p.y, p.size * (p.life / p.maxLife));
        }
      },
    });
  }

  // -----------------------------------------------------------------------
  // Flash message
  // -----------------------------------------------------------------------

  private showFlashMessage(message: string, color: string) {
    const w = this.scale.width;
    const h = this.scale.height;
    const flash = this.add.text(w * 0.5, h * 0.5, message, {
      fontSize: FONT_SIZES.LG_PLUS,
      color,
      fontStyle: "bold",
    }).setOrigin(0.5).setDepth(DEPTH.MENU + 5).setAlpha(0);

    this.tweens.add({
      targets: flash,
      alpha: 1,
      y: h * 0.5 - 30,
      duration: 300,
      ease: "Power2",
      onComplete: () => {
        this.tweens.add({
          targets: flash,
          alpha: 0,
          y: h * 0.5 - 60,
          duration: 500,
          delay: 800,
          ease: "Power2",
          onComplete: () => flash.destroy(),
        });
      },
    });
  }
}
