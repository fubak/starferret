import Phaser from "phaser";
import { FONT_SIZES, UI_COLORS } from "../config/constants";
import { attachResize, getSafeZone } from "../systems/LayoutService";
import { SaveService } from "../systems/SaveService";
import { UpgradeService } from "../systems/UpgradeService";

export class UpgradeShopScene extends Phaser.Scene {
  private saveService = new SaveService();
  private dynamicObjects: Phaser.GameObjects.GameObject[] = [];

  constructor() {
    super("UpgradeShop");
  }

  create() {
    this.cameras.main.fadeIn(300, 0, 0, 0);
    this.renderShop();
    attachResize(this, () => this.renderShop());
  }

  private renderShop() {
    this.dynamicObjects.forEach((obj) => obj.destroy());
    this.dynamicObjects = [];

    const safe = getSafeZone(this, 36);
    const save = this.saveService.load();
    const catalog = UpgradeService.getCatalog();
    const purchased = save.campaign.purchasedUpgrades;

    // Background
    const bg = this.add.rectangle(this.scale.width * 0.5, this.scale.height * 0.5, this.scale.width, this.scale.height, 0x080c18);
    this.dynamicObjects.push(bg);

    // Title
    const title = this.add.text(safe.left, safe.top, "UPGRADE SHOP", { fontSize: FONT_SIZES.XL_PLUS, color: UI_COLORS.GOLD, fontStyle: "bold" });
    this.dynamicObjects.push(title);

    // Salvage display
    const salvageText = this.add.text(safe.right, safe.top + 8, `Salvage: $${save.campaign.salvage}`, { fontSize: FONT_SIZES.LG_PLUS, color: UI_COLORS.GOLD }).setOrigin(1, 0);
    this.dynamicObjects.push(salvageText);

    // Grid layout: 2 columns
    const colWidth = (safe.right - safe.left - 40) / 2;
    const startY = safe.top + 80;
    const rowHeight = 80;

    catalog.forEach((upgrade, index) => {
      const col = index % 2;
      const row = Math.floor(index / 2);
      const x = safe.left + col * (colWidth + 40);
      const y = startY + row * rowHeight;

      const owned = purchased.includes(upgrade.id);
      const reqEntry = catalog.find((u) => u.id === upgrade.requires);
      const reqMet = !upgrade.requires || purchased.includes(upgrade.requires);
      const locked = !owned && !reqMet;
      const canAfford = !locked && !owned && save.campaign.salvage >= upgrade.cost;

      // Background panel with distinct states
      const panelColor = owned ? 0x122218 : locked ? 0x0e0e12 : canAfford ? 0x111830 : 0x121216;
      const borderColor = owned ? 0x44aa66 : locked ? 0x2a2a2a : canAfford ? 0x4488cc : 0x333340;
      const panel = this.add.rectangle(x + colWidth * 0.5, y + 30, colWidth, 68, panelColor, 0.85);
      panel.setStrokeStyle(1, borderColor);
      this.dynamicObjects.push(panel);

      // Name
      const nameColor = owned ? UI_COLORS.SUCCESS_GREEN : locked ? UI_COLORS.DISABLED : UI_COLORS.WHITE;
      const nameText = this.add.text(x + 14, y + 8, upgrade.displayName, {
        fontSize: FONT_SIZES.MD_PLUS,
        color: nameColor,
        fontStyle: "bold",
      });
      this.dynamicObjects.push(nameText);

      // Description or requirement
      if (locked && reqEntry) {
        const reqText = this.add.text(x + 14, y + 34, `Requires: ${reqEntry.displayName}`, {
          fontSize: FONT_SIZES.SM,
          color: UI_COLORS.DISABLED,
        });
        this.dynamicObjects.push(reqText);
      } else {
        const descText = this.add.text(x + 14, y + 34, upgrade.description, {
          fontSize: FONT_SIZES.SM_PLUS,
          color: owned ? UI_COLORS.DARK_GREY : UI_COLORS.LIGHT_GREY,
          wordWrap: { width: colWidth - 100 },
        });
        this.dynamicObjects.push(descText);
      }

      // Cost / status
      if (owned) {
        const ownedLabel = this.add.text(x + colWidth - 14, y + 22, "OWNED", {
          fontSize: FONT_SIZES.MD, color: UI_COLORS.SUCCESS_GREEN, fontStyle: "bold",
        }).setOrigin(1, 0);
        this.dynamicObjects.push(ownedLabel);
      } else {
        const costColor = locked ? UI_COLORS.DISABLED : canAfford ? UI_COLORS.GOLD : UI_COLORS.DARK_GREY;
        const costLabel = this.add.text(x + colWidth - 14, y + 14, `$${upgrade.cost}`, {
          fontSize: FONT_SIZES.MD_PLUS, color: costColor, fontStyle: "bold",
        }).setOrigin(1, 0);
        this.dynamicObjects.push(costLabel);

        if (canAfford) {
          panel.setInteractive({ useHandCursor: true });
          panel.on("pointerover", () => { panel.setFillStyle(0x1a2a44, 0.95); panel.setStrokeStyle(2, 0x66aadd); });
          panel.on("pointerout", () => { panel.setFillStyle(0x111830, 0.85); panel.setStrokeStyle(1, 0x4488cc); });
          panel.on("pointerup", () => {
            if (UpgradeService.purchase(this.saveService, upgrade.id)) {
              this.renderShop();
            }
          });
        }
      }
    });

    // Back button
    const back = this.add.text(safe.left, safe.bottom - 32, "Back", {
      fontSize: FONT_SIZES.LG, color: UI_COLORS.TEAL, fontStyle: "bold",
    }).setInteractive({ useHandCursor: true });
    back.on("pointerover", () => { back.setColor(UI_COLORS.TEAL_BRIGHT); back.setScale(1.04); });
    back.on("pointerout", () => { back.setColor(UI_COLORS.TEAL); back.setScale(1); });
    back.on("pointerup", () => {
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once("camerafadeoutcomplete", () => this.scene.start("Results"));
    });
    this.dynamicObjects.push(back);
  }
}
