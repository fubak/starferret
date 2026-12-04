import Phaser from "phaser";
import dronesData from "../../data/drones.json";
import wingsData from "../../data/wings.json";
import expertItemsData from "../../data/expertItems.json";
import shipsData from "../../data/ships.json";
import { AssetKeys } from "../config/assetKeys";
import { DEPTH, FONT_FAMILY_TITLE, FONT_SIZES, UI_COLORS } from "../config/constants";
import { getSafeZone, attachResize } from "../systems/LayoutService";
import { MenuBackground } from "../ui/MenuBackground";
import { SaveService } from "../systems/SaveService";
import {
  CurrencyType,
  DroneDefinition,
  ExpertItemDefinition,
  ShipDefinition,
  WingDefinition,
} from "../utils/types";

const droneDefs: readonly DroneDefinition[] = (dronesData as { drones: DroneDefinition[] }).drones;
const wingDefs: readonly WingDefinition[] = (wingsData as { wings: WingDefinition[] }).wings;
const expertItemDefs: readonly ExpertItemDefinition[] = (expertItemsData as { expertItems: ExpertItemDefinition[] }).expertItems;
const shipDefs: readonly ShipDefinition[] = (shipsData as { ships: ShipDefinition[] }).ships;

// ---------------------------------------------------------------------------
// Tab definitions
// ---------------------------------------------------------------------------

type TabId = "drones" | "wings" | "items";

const TAB_CONFIG: ReadonlyArray<{ id: TabId; label: string }> = [
  { id: "drones", label: "DRONES" },
  { id: "wings", label: "WINGS" },
  { id: "items", label: "ITEMS" },
];

const CURRENCY_COLOR: Record<CurrencyType, string> = {
  salvage: UI_COLORS.GOLD,
  crystals: UI_COLORS.TEAL,
  dark_matter: "#cc66ff",
};

function currencyLabel(type: CurrencyType): string {
  switch (type) {
    case "salvage": return "Salvage";
    case "crystals": return "Crystals";
    case "dark_matter": return "Dark Matter";
    default: return "???";
  }
}

function hoverButton(item: Phaser.GameObjects.Text, baseColor: string) {
  item.setInteractive({ useHandCursor: true });
  item.on("pointerover", () => { item.setColor(UI_COLORS.TEAL_BRIGHT); item.setScale(1.04); });
  item.on("pointerout", () => { item.setColor(baseColor); item.setScale(1); });
}

// ---------------------------------------------------------------------------
// Scene
// ---------------------------------------------------------------------------

export class EquipmentScene extends Phaser.Scene {
  private readonly saveService = new SaveService();
  private dynamicObjects: Phaser.GameObjects.GameObject[] = [];
  private menuBackground?: MenuBackground;
  private activeTab: TabId = "drones";
  private keyboardBound = false;

  constructor() {
    super("Equipment");
  }

  create() {
    this.cameras.main.fadeIn(400, 0, 0, 0);
    this.render();
    attachResize(this, () => this.render());
    this.bindKeyboard();
    this.events.once("shutdown", () => {
      this.input.keyboard?.off("keydown-ESC", this.onEsc);
      this.input.keyboard?.off("keydown-ENTER", this.onEnter);
    });
  }

  private readonly onEsc = () => this.fadeToScene("ShipSelect");

  private readonly onEnter = () => this.fadeToScene("ShipSelect");

  private bindKeyboard() {
    if (this.keyboardBound) return;
    this.keyboardBound = true;
    this.input.keyboard?.on("keydown-ESC", this.onEsc);
    this.input.keyboard?.on("keydown-ENTER", this.onEnter);
  }

  private fadeToScene(sceneName: string) {
    this.cameras.main.fadeOut(300, 0, 0, 0);
    this.cameras.main.once("camerafadeoutcomplete", () => {
      this.scene.start(sceneName);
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

    // === Title ===
    const title = this.add.text(w * 0.5, safe.top + 10, "EQUIPMENT", {
      fontSize: FONT_SIZES.XL,
      color: UI_COLORS.GOLD,
      fontStyle: "bold",
      letterSpacing: 4,
      fontFamily: FONT_FAMILY_TITLE,
    }).setOrigin(0.5, 0).setDepth(DEPTH.MENU).setAlpha(0);

    this.tweens.add({ targets: title, alpha: 1, duration: 400, delay: 100 });
    this.dynamicObjects.push(title);

    // Decorative line
    const lineGfx = this.add.graphics().setDepth(DEPTH.MENU);
    const lineW = Math.min(400, w * 0.5);
    lineGfx.fillStyle(0xf3c969, 0.4);
    lineGfx.fillRect(w * 0.5 - lineW * 0.5, safe.top + 56, lineW, 2);
    this.dynamicObjects.push(lineGfx);

    // Layout columns
    const contentY = safe.top + 72;
    const contentH = h - 120 - contentY;
    const leftW = w * 0.22;
    const rightW = w * 0.22;
    const centerW = w - leftW - rightW - 60;

    // === Left panel: Current ship ===
    this.renderShipPanel(safe.left + 10, contentY, leftW, contentH, save);

    // === Center panel: Tabs + grid ===
    const centerX = safe.left + leftW + 30;
    this.renderTabs(centerX, contentY, centerW, save);
    this.renderTabContent(centerX, contentY + 50, centerW, contentH - 50, save);

    // === Right panel: Equipped summary ===
    this.renderEquippedSummary(w - safe.left - rightW - 10, contentY, rightW, contentH, save);

    // === Bottom: Back + Done ===
    this.renderBackButton(safe);
    this.renderDoneButton(w, h, safe);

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

  private renderBackButton(safe: { left: number; top: number; right: number; bottom: number }) {
    const back = this.add.text(safe.left + 8, safe.top + 8, "BACK", {
      fontSize: FONT_SIZES.LG,
      color: UI_COLORS.GREY,
      fontStyle: "bold",
    }).setOrigin(0, 0).setDepth(DEPTH.MENU).setInteractive({ useHandCursor: true });

    hoverButton(back, UI_COLORS.GREY);
    back.on("pointerup", () => this.fadeToScene("ShipSelect"));
    this.dynamicObjects.push(back);
  }

  // -----------------------------------------------------------------------
  // Left panel: ship display
  // -----------------------------------------------------------------------

  private renderShipPanel(
    x: number,
    y: number,
    panelW: number,
    panelH: number,
    save: ReturnType<SaveService["load"]>,
  ) {
    const d = DEPTH.MENU;
    const selectedShip = shipDefs.find((s) => s.id === save.campaign.selectedShipId) ?? shipDefs[0];

    // Panel background
    const bg = this.add.rectangle(x + panelW * 0.5, y + panelH * 0.5, panelW, panelH, 0x071018, 0.85)
      .setStrokeStyle(1, 0x35506b, 0.5)
      .setDepth(d - 0.5);
    this.dynamicObjects.push(bg);

    // Panel label
    const label = this.add.text(x + panelW * 0.5, y + 12, "YOUR SHIP", {
      fontSize: FONT_SIZES.XS,
      color: UI_COLORS.TEAL,
      fontStyle: "bold",
      letterSpacing: 2,
    }).setOrigin(0.5, 0).setDepth(d);
    this.dynamicObjects.push(label);

    // Ship sprite
    let spriteY = y + 50;
    const textureKey = this.textures.exists(selectedShip.textureKey) ? selectedShip.textureKey : "ship_player";
    if (this.textures.exists(textureKey)) {
      const img = this.textures.get(textureKey).getSourceImage();
      const maxH = panelH * 0.2;
      const maxW = panelW * 0.7;
      const spriteScale = Math.min(maxW / img.width, maxH / img.height, 3);
      const sprite = this.add.image(x + panelW * 0.5, spriteY + maxH * 0.5, textureKey)
        .setScale(spriteScale)
        .setDepth(d);
      this.dynamicObjects.push(sprite);
      spriteY += maxH + 12;
    } else {
      spriteY += 50;
    }

    // Ship name
    const name = this.add.text(x + panelW * 0.5, spriteY, selectedShip.displayName, {
      fontSize: FONT_SIZES.LG,
      color: UI_COLORS.GOLD,
      fontStyle: "bold",
    }).setOrigin(0.5, 0).setDepth(d);
    this.dynamicObjects.push(name);
    spriteY += 30;

    // Base stats
    const stats: Array<{ label: string; value: string }> = [
      { label: "Hull", value: `${selectedShip.baseHull}` },
      { label: "Shield", value: `${selectedShip.baseShield}` },
      { label: "Armor", value: `${selectedShip.baseArmor}` },
      { label: "Speed", value: `${selectedShip.maxSpeed}` },
    ];

    // Apply wing modifier labels
    const equippedWing = wingDefs.find((w) => w.id === save.campaign.equippedWingId);

    for (const stat of stats) {
      const statLine = this.add.text(x + 12, spriteY, `${stat.label}: ${stat.value}`, {
        fontSize: FONT_SIZES.XS,
        color: UI_COLORS.LIGHT_GREY,
      }).setDepth(d);
      this.dynamicObjects.push(statLine);
      spriteY += 20;
    }

    // Wing bonus label
    if (equippedWing) {
      spriteY += 8;
      const wingLabel = this.add.text(x + 12, spriteY, `Wing: ${equippedWing.displayName}`, {
        fontSize: FONT_SIZES.XS,
        color: UI_COLORS.TEAL,
      }).setDepth(d);
      this.dynamicObjects.push(wingLabel);
      spriteY += 18;

      const mods = equippedWing.modifiers;
      for (const [key, val] of Object.entries(mods)) {
        if (val === undefined) continue;
        const percent = Math.round(((val as number) - 1) * 100);
        const sign = percent >= 0 ? "+" : "";
        const modLabel = this.add.text(x + 20, spriteY, `${sign}${percent}% ${key.replace("Multiplier", "")}`, {
          fontSize: FONT_SIZES.XS,
          color: percent >= 0 ? UI_COLORS.SUCCESS_GREEN : UI_COLORS.RED,
        }).setDepth(d);
        this.dynamicObjects.push(modLabel);
        spriteY += 16;
      }
    }
  }

  // -----------------------------------------------------------------------
  // Tab bar
  // -----------------------------------------------------------------------

  private renderTabs(x: number, y: number, panelW: number, save: ReturnType<SaveService["load"]>) {
    const d = DEPTH.MENU;
    const tabW = panelW / TAB_CONFIG.length;

    TAB_CONFIG.forEach((tab, i) => {
      const tx = x + i * tabW + tabW * 0.5;
      const isActive = this.activeTab === tab.id;

      const tabBg = this.add.rectangle(tx, y + 18, tabW - 4, 34, isActive ? 0x15314a : 0x071018, isActive ? 0.9 : 0.6)
        .setStrokeStyle(1, isActive ? 0x4fe3d6 : 0x35506b, isActive ? 0.8 : 0.3)
        .setDepth(d);

      const tabLabel = this.add.text(tx, y + 18, tab.label, {
        fontSize: FONT_SIZES.SM,
        color: isActive ? UI_COLORS.TEAL_BRIGHT : UI_COLORS.GREY,
        fontStyle: isActive ? "bold" : "normal",
      }).setOrigin(0.5).setDepth(d + 0.1);

      if (!isActive) {
        tabBg.setInteractive({ useHandCursor: true });
        tabBg.on("pointerover", () => {
          tabBg.setFillStyle(0x15314a, 0.7);
          tabLabel.setColor(UI_COLORS.WHITE);
        });
        tabBg.on("pointerout", () => {
          tabBg.setFillStyle(0x071018, 0.6);
          tabLabel.setColor(UI_COLORS.GREY);
        });
        tabBg.on("pointerup", () => {
          this.activeTab = tab.id;
          this.render();
        });
      }

      this.dynamicObjects.push(tabBg, tabLabel);
    });
  }

  // -----------------------------------------------------------------------
  // Tab content
  // -----------------------------------------------------------------------

  private renderTabContent(
    x: number,
    y: number,
    panelW: number,
    panelH: number,
    save: ReturnType<SaveService["load"]>,
  ) {
    // Panel background
    const bg = this.add.rectangle(x + panelW * 0.5, y + panelH * 0.5, panelW, panelH, 0x071018, 0.75)
      .setStrokeStyle(1, 0x35506b, 0.35)
      .setDepth(DEPTH.MENU - 0.5);
    this.dynamicObjects.push(bg);

    switch (this.activeTab) {
      case "drones":
        this.renderDroneGrid(x, y, panelW, panelH, save);
        break;
      case "wings":
        this.renderWingGrid(x, y, panelW, panelH, save);
        break;
      case "items":
        this.renderItemGrid(x, y, panelW, panelH, save);
        break;
    }
  }

  // -----------------------------------------------------------------------
  // Drone grid
  // -----------------------------------------------------------------------

  private renderDroneGrid(
    x: number,
    y: number,
    panelW: number,
    panelH: number,
    save: ReturnType<SaveService["load"]>,
  ) {
    const d = DEPTH.MENU;
    const maxEquipped = 2;
    const equipped = save.campaign.equippedDroneIds;

    const slotLabel = this.add.text(x + 12, y + 10, `Equipped: ${equipped.length}/${maxEquipped}`, {
      fontSize: FONT_SIZES.SM,
      color: UI_COLORS.TEAL,
    }).setDepth(d);
    this.dynamicObjects.push(slotLabel);

    const cardW = Math.min(200, (panelW - 48) / Math.min(droneDefs.length, 3));
    const cardH = 160;
    const cols = Math.max(1, Math.floor((panelW - 24) / (cardW + 12)));
    const startY = y + 40;

    droneDefs.forEach((drone, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const cx = x + 18 + col * (cardW + 12) + cardW * 0.5;
      const cy = startY + row * (cardH + 12) + cardH * 0.5;

      const isUnlocked = save.campaign.unlockedDroneIds.includes(drone.id);
      const isEquipped = equipped.includes(drone.id);

      this.renderEquipmentCard({
        cx, cy, cardW, cardH, d,
        name: drone.displayName,
        description: drone.description,
        textureKey: drone.textureKey,
        fallbackTextureKey: AssetKeys.Projectiles.SupportDrone,
        isUnlocked,
        isEquipped,
        cost: drone.unlockCost,
        currency: drone.unlockCurrency,
        statLines: [
          `DMG: ${drone.damage}`,
          `Fire rate: ${drone.fireIntervalMs}ms`,
        ],
        onUnlock: () => {
          const ok = this.saveService.unlockDrone(drone.id, drone.unlockCost, drone.unlockCurrency);
          if (ok) { this.render(); } else { this.showFlashMessage(`Not enough ${currencyLabel(drone.unlockCurrency)}!`, UI_COLORS.RED); }
        },
        onEquip: () => {
          if (isEquipped) {
            this.saveService.unequipDrone(drone.id);
          } else if (equipped.length < maxEquipped) {
            this.saveService.equipDrone(drone.id);
          } else {
            this.showFlashMessage("Max 2 drones equipped!", UI_COLORS.RED);
            return;
          }
          this.render();
        },
        index: i,
      });
    });
  }

  // -----------------------------------------------------------------------
  // Wing grid
  // -----------------------------------------------------------------------

  private renderWingGrid(
    x: number,
    y: number,
    panelW: number,
    panelH: number,
    save: ReturnType<SaveService["load"]>,
  ) {
    const d = DEPTH.MENU;
    const equippedId = save.campaign.equippedWingId;

    const slotLabel = this.add.text(x + 12, y + 10, `Equipped: ${equippedId ? "1" : "0"}/1`, {
      fontSize: FONT_SIZES.SM,
      color: UI_COLORS.TEAL,
    }).setDepth(d);
    this.dynamicObjects.push(slotLabel);

    const cardW = Math.min(200, (panelW - 48) / Math.min(wingDefs.length, 3));
    const cardH = 170;
    const cols = Math.max(1, Math.floor((panelW - 24) / (cardW + 12)));
    const startY = y + 40;

    wingDefs.forEach((wing, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const cx = x + 18 + col * (cardW + 12) + cardW * 0.5;
      const cy = startY + row * (cardH + 12) + cardH * 0.5;

      const isUnlocked = save.campaign.unlockedWingIds.includes(wing.id);
      const isEquipped = equippedId === wing.id;

      const modLines: string[] = [];
      for (const [key, val] of Object.entries(wing.modifiers)) {
        if (val === undefined) continue;
        const percent = Math.round(((val as number) - 1) * 100);
        const sign = percent >= 0 ? "+" : "";
        modLines.push(`${sign}${percent}% ${key.replace("Multiplier", "")}`);
      }

      this.renderEquipmentCard({
        cx, cy, cardW, cardH, d,
        name: wing.displayName,
        description: wing.description,
        textureKey: wing.textureKey,
        fallbackTextureKey: AssetKeys.UI.IconBoost,
        isUnlocked,
        isEquipped,
        cost: wing.cost,
        currency: wing.currency,
        statLines: modLines,
        onUnlock: () => {
          const ok = this.saveService.unlockWing(wing.id, wing.cost, wing.currency);
          if (ok) { this.render(); } else { this.showFlashMessage(`Not enough ${currencyLabel(wing.currency)}!`, UI_COLORS.RED); }
        },
        onEquip: () => {
          if (isEquipped) {
            this.saveService.equipWing("");
          } else {
            this.saveService.equipWing(wing.id);
          }
          this.render();
        },
        index: i,
      });
    });
  }

  // -----------------------------------------------------------------------
  // Expert item grid
  // -----------------------------------------------------------------------

  private renderItemGrid(
    x: number,
    y: number,
    panelW: number,
    panelH: number,
    save: ReturnType<SaveService["load"]>,
  ) {
    const d = DEPTH.MENU;
    const equippedId = save.campaign.equippedExpertItemId;

    const slotLabel = this.add.text(x + 12, y + 10, `Equipped: ${equippedId ? "1" : "0"}/1`, {
      fontSize: FONT_SIZES.SM,
      color: UI_COLORS.TEAL,
    }).setDepth(d);
    this.dynamicObjects.push(slotLabel);

    const cardW = Math.min(200, (panelW - 48) / Math.min(expertItemDefs.length, 4));
    const cardH = 180;
    const cols = Math.max(1, Math.floor((panelW - 24) / (cardW + 12)));
    const startY = y + 40;

    expertItemDefs.forEach((item, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const cx = x + 18 + col * (cardW + 12) + cardW * 0.5;
      const cy = startY + row * (cardH + 12) + cardH * 0.5;

      const isUnlocked = save.campaign.unlockedExpertItemIds.includes(item.id);
      const isEquipped = equippedId === item.id;

      this.renderEquipmentCard({
        cx, cy, cardW, cardH, d,
        name: item.displayName,
        description: item.description,
        textureKey: item.textureKey,
        fallbackTextureKey: AssetKeys.UI.IconEmp,
        isUnlocked,
        isEquipped,
        cost: item.cost,
        currency: item.currency,
        statLines: [
          `CD: ${(item.cooldownMs / 1000).toFixed(0)}s`,
          `Effect: ${item.effectType.replace(/_/g, " ")}`,
        ],
        onUnlock: () => {
          const ok = this.saveService.unlockExpertItem(item.id, item.cost, item.currency);
          if (ok) { this.render(); } else { this.showFlashMessage(`Not enough ${currencyLabel(item.currency)}!`, UI_COLORS.RED); }
        },
        onEquip: () => {
          if (isEquipped) {
            this.saveService.equipExpertItem("");
          } else {
            this.saveService.equipExpertItem(item.id);
          }
          this.render();
        },
        index: i,
      });
    });
  }

  // -----------------------------------------------------------------------
  // Generic equipment card renderer
  // -----------------------------------------------------------------------

  private renderEquipmentCard(opts: {
    cx: number;
    cy: number;
    cardW: number;
    cardH: number;
    d: number;
    name: string;
    description: string;
    textureKey?: string;
    fallbackTextureKey?: string;
    isUnlocked: boolean;
    isEquipped: boolean;
    cost: number;
    currency: CurrencyType;
    statLines: string[];
    onUnlock: () => void;
    onEquip: () => void;
    index: number;
  }) {
    const {
      cx, cy, cardW, cardH, d, name, description, textureKey, fallbackTextureKey,
      isUnlocked, isEquipped, cost, currency, statLines, onUnlock, onEquip, index,
    } = opts;

    const borderColor = isEquipped ? 0x4fe3d6 : 0x35506b;
    const borderAlpha = isEquipped ? 0.9 : 0.45;

    // Card background
    const cardBg = this.add.rectangle(cx, cy, cardW, cardH, 0x0a1420, 0.85)
      .setStrokeStyle(1.5, borderColor, borderAlpha)
      .setDepth(d);

    if (isEquipped) {
      const glow = this.add.rectangle(cx, cy, cardW + 6, cardH + 6, 0x4fe3d6, 0.05)
        .setDepth(d - 0.1);
      this.dynamicObjects.push(glow);
    }

    this.dynamicObjects.push(cardBg);

    let textY = cy - cardH * 0.5 + 12;

    const thumbKey =
      textureKey && this.textures.exists(textureKey)
        ? textureKey
        : fallbackTextureKey && this.textures.exists(fallbackTextureKey)
          ? fallbackTextureKey
          : undefined;

    if (thumbKey) {
      const img = this.textures.get(thumbKey).getSourceImage();
      const maxThumb = 48;
      const thumbScale = Math.min(maxThumb / img.width, maxThumb / img.height, 2);
      const thumb = this.add
        .image(cx, textY + maxThumb * 0.5, thumbKey)
        .setScale(thumbScale)
        .setDepth(d + 0.2);
      if (!isUnlocked) {
        thumb.setTint(0x333333);
      }
      this.dynamicObjects.push(thumb);
      textY += maxThumb + 8;
    }

    // Name
    const nameText = this.add.text(cx, textY, name, {
      fontSize: FONT_SIZES.SM_PLUS,
      color: UI_COLORS.GOLD,
      fontStyle: "bold",
    }).setOrigin(0.5, 0).setDepth(d + 0.1);
    this.dynamicObjects.push(nameText);
    textY += 22;

    // Description
    const descText = this.add.text(cx, textY, description, {
      fontSize: FONT_SIZES.XS,
      color: UI_COLORS.WHITE,
      wordWrap: { width: cardW - 16 },
      align: "center",
    }).setOrigin(0.5, 0).setDepth(d + 0.1).setAlpha(0.7);
    this.dynamicObjects.push(descText);
    textY += descText.height + 8;

    // Stat lines
    for (const line of statLines) {
      const statText = this.add.text(cx, textY, line, {
        fontSize: FONT_SIZES.XS,
        color: UI_COLORS.LIGHT_GREY,
      }).setOrigin(0.5, 0).setDepth(d + 0.1);
      this.dynamicObjects.push(statText);
      textY += 16;
    }

    textY += 6;

    // Lock / Equip badge
    if (!isUnlocked) {
      const lockText = this.add.text(cx, textY, `${cost} ${currencyLabel(currency)}`, {
        fontSize: FONT_SIZES.XS,
        color: CURRENCY_COLOR[currency],
      }).setOrigin(0.5, 0).setDepth(d + 0.1);

      const lockIcon = this.add.text(cx, textY - 16, "\uD83D\uDD12", {
        fontSize: FONT_SIZES.SM,
        color: UI_COLORS.DISABLED,
      }).setOrigin(0.5, 0).setDepth(d + 0.1);

      this.dynamicObjects.push(lockText, lockIcon);

      cardBg.setInteractive({ useHandCursor: true });
      cardBg.on("pointerover", () => { cardBg.setStrokeStyle(1.5, 0xf3c969, 0.7); });
      cardBg.on("pointerout", () => { cardBg.setStrokeStyle(1.5, borderColor, borderAlpha); });
      cardBg.on("pointerup", onUnlock);
    } else if (isEquipped) {
      const badge = this.add.text(cx, textY, "EQUIPPED", {
        fontSize: FONT_SIZES.XS,
        color: UI_COLORS.TEAL,
        fontStyle: "bold",
      }).setOrigin(0.5, 0).setDepth(d + 0.1);
      this.dynamicObjects.push(badge);

      // Click to unequip
      cardBg.setInteractive({ useHandCursor: true });
      cardBg.on("pointerover", () => {
        cardBg.setStrokeStyle(1.5, 0xf35f5f, 0.7);
        badge.setText("UNEQUIP");
        badge.setColor(UI_COLORS.RED);
      });
      cardBg.on("pointerout", () => {
        cardBg.setStrokeStyle(1.5, borderColor, borderAlpha);
        badge.setText("EQUIPPED");
        badge.setColor(UI_COLORS.TEAL);
      });
      cardBg.on("pointerup", onEquip);
    } else {
      const equipBtn = this.add.text(cx, textY, "EQUIP", {
        fontSize: FONT_SIZES.XS,
        color: UI_COLORS.WHITE,
        fontStyle: "bold",
      }).setOrigin(0.5, 0).setDepth(d + 0.1);
      this.dynamicObjects.push(equipBtn);

      cardBg.setInteractive({ useHandCursor: true });
      cardBg.on("pointerover", () => {
        cardBg.setStrokeStyle(1.5, 0x4fe3d6, 0.7);
        equipBtn.setColor(UI_COLORS.TEAL_BRIGHT);
      });
      cardBg.on("pointerout", () => {
        cardBg.setStrokeStyle(1.5, borderColor, borderAlpha);
        equipBtn.setColor(UI_COLORS.WHITE);
      });
      cardBg.on("pointerup", onEquip);
    }
  }

  // -----------------------------------------------------------------------
  // Right panel: equipped summary
  // -----------------------------------------------------------------------

  private renderEquippedSummary(
    x: number,
    y: number,
    panelW: number,
    panelH: number,
    save: ReturnType<SaveService["load"]>,
  ) {
    const d = DEPTH.MENU;

    // Panel background
    const bg = this.add.rectangle(x + panelW * 0.5, y + panelH * 0.5, panelW, panelH, 0x071018, 0.85)
      .setStrokeStyle(1, 0x35506b, 0.5)
      .setDepth(d - 0.5);
    this.dynamicObjects.push(bg);

    // Panel label
    const label = this.add.text(x + panelW * 0.5, y + 12, "LOADOUT", {
      fontSize: FONT_SIZES.XS,
      color: UI_COLORS.TEAL,
      fontStyle: "bold",
      letterSpacing: 2,
    }).setOrigin(0.5, 0).setDepth(d);
    this.dynamicObjects.push(label);

    let ly = y + 40;

    // Drones
    const droneHeader = this.add.text(x + 10, ly, "Drones:", {
      fontSize: FONT_SIZES.SM,
      color: UI_COLORS.GOLD,
      fontStyle: "bold",
    }).setDepth(d);
    this.dynamicObjects.push(droneHeader);
    ly += 22;

    if (save.campaign.equippedDroneIds.length === 0) {
      const none = this.add.text(x + 16, ly, "None", {
        fontSize: FONT_SIZES.XS,
        color: UI_COLORS.DISABLED,
      }).setDepth(d);
      this.dynamicObjects.push(none);
      ly += 18;
    } else {
      for (const droneId of save.campaign.equippedDroneIds) {
        const drone = droneDefs.find((dd) => dd.id === droneId);
        const dName = this.add.text(x + 16, ly, drone?.displayName ?? droneId, {
          fontSize: FONT_SIZES.XS,
          color: UI_COLORS.WHITE,
        }).setDepth(d);
        this.dynamicObjects.push(dName);
        ly += 18;
      }
    }

    ly += 12;

    // Wing
    const wingHeader = this.add.text(x + 10, ly, "Wing:", {
      fontSize: FONT_SIZES.SM,
      color: UI_COLORS.GOLD,
      fontStyle: "bold",
    }).setDepth(d);
    this.dynamicObjects.push(wingHeader);
    ly += 22;

    const equippedWing = wingDefs.find((w) => w.id === save.campaign.equippedWingId);
    const wingName = this.add.text(x + 16, ly, equippedWing?.displayName ?? "None", {
      fontSize: FONT_SIZES.XS,
      color: equippedWing ? UI_COLORS.WHITE : UI_COLORS.DISABLED,
    }).setDepth(d);
    this.dynamicObjects.push(wingName);
    ly += 22;

    ly += 12;

    // Expert item
    const itemHeader = this.add.text(x + 10, ly, "Expert Item:", {
      fontSize: FONT_SIZES.SM,
      color: UI_COLORS.GOLD,
      fontStyle: "bold",
    }).setDepth(d);
    this.dynamicObjects.push(itemHeader);
    ly += 22;

    const equippedItem = expertItemDefs.find((ei) => ei.id === save.campaign.equippedExpertItemId);
    const itemName = this.add.text(x + 16, ly, equippedItem?.displayName ?? "None", {
      fontSize: FONT_SIZES.XS,
      color: equippedItem ? UI_COLORS.WHITE : UI_COLORS.DISABLED,
    }).setDepth(d);
    this.dynamicObjects.push(itemName);
    ly += 22;

    ly += 20;

    // Currency summary
    const currHeader = this.add.text(x + 10, ly, "Currency:", {
      fontSize: FONT_SIZES.SM,
      color: UI_COLORS.GOLD,
      fontStyle: "bold",
    }).setDepth(d);
    this.dynamicObjects.push(currHeader);
    ly += 22;

    const currencies: Array<{ label: string; value: number; color: string }> = [
      { label: "Salvage", value: save.campaign.salvage, color: UI_COLORS.GOLD },
      { label: "Crystals", value: save.campaign.crystals, color: UI_COLORS.TEAL },
      { label: "Dark Matter", value: save.campaign.darkMatter, color: "#cc66ff" },
    ];

    for (const cur of currencies) {
      const curText = this.add.text(x + 16, ly, `${cur.label}: ${cur.value}`, {
        fontSize: FONT_SIZES.XS,
        color: cur.color,
      }).setDepth(d);
      this.dynamicObjects.push(curText);
      ly += 18;
    }
  }

  // -----------------------------------------------------------------------
  // Done button
  // -----------------------------------------------------------------------

  private renderDoneButton(
    w: number,
    h: number,
    safe: { left: number; top: number; right: number; bottom: number },
  ) {
    const d = DEPTH.MENU;
    const btnY = h - 40;

    const done = this.add.text(w * 0.5, btnY, "DONE", {
      fontSize: FONT_SIZES.XL,
      color: UI_COLORS.TEAL,
      fontStyle: "bold",
    }).setOrigin(0.5, 1).setDepth(d).setAlpha(0);

    hoverButton(done, UI_COLORS.TEAL);
    done.on("pointerup", () => this.fadeToScene("ShipSelect"));
    this.tweens.add({ targets: done, alpha: 1, duration: 400, delay: 300 });
    this.dynamicObjects.push(done);

    // Separator line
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
      delay: 600,
      loop: true,
      callback: () => {
        if (motes.length < 10) {
          motes.push({
            x: Math.random() * w,
            y: h + 10,
            vy: -(8 + Math.random() * 15),
            vx: Phaser.Math.FloatBetween(-3, 3),
            life: 4500,
            maxLife: 4500,
            size: 0.5 + Math.random() * 1.5,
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
          const alpha = (p.life / p.maxLife) * 0.35;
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
