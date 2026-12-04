import Phaser from "phaser";
import { DEPTH, FONT_FAMILY_TITLE, FONT_SIZES, UI_COLORS } from "../config/constants";
import { attachResize, getSafeZone } from "../systems/LayoutService";
import { SaveService } from "../systems/SaveService";
import { UpgradeService, UpgradeEntry } from "../systems/UpgradeService";
import { MenuBackground } from "../ui/MenuBackground";
import { createPanelFrame } from "../ui/PanelFrame";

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

interface TreeNode {
  readonly upgrade: UpgradeEntry;
  readonly col: number; // 0-3 for tiers 1-4
  readonly row: number; // vertical slot within column
  x: number;
  y: number;
  readonly owned: boolean;
  readonly locked: boolean;
  readonly canAfford: boolean;
}

/**
 * Build a mapping from tier column to ordered upgrade IDs, grouping children
 * near their parents vertically. The 6 T1 roots define the "family" vertical
 * order. Children are placed adjacent to their ancestor root.
 */
function buildTreeLayout(catalog: ReadonlyArray<UpgradeEntry>): TreeNode[] {
  // Define the root order (T1) which sets the vertical lanes
  const rootOrder = [
    "blaster_rate_1",
    "charge_size_1",
    "boost_tank_1",
    "max_shield_1",
    "pickup_magnet_1",
    "emergency_drop_1",
  ];

  // For each upgrade, find its root ancestor
  const byId = new Map<string, UpgradeEntry>();
  for (const u of catalog) byId.set(u.id, u);

  const getRootAncestor = (id: string): string => {
    const entry = byId.get(id);
    if (!entry || !entry.requires) return id;
    return getRootAncestor(entry.requires);
  };

  // Group upgrades by tier
  const tierBuckets: Map<number, UpgradeEntry[]> = new Map();
  for (const u of catalog) {
    const bucket = tierBuckets.get(u.tier) ?? [];
    bucket.push(u);
    tierBuckets.set(u.tier, bucket);
  }

  // For each tier, sort upgrades by their root ancestor's position in rootOrder,
  // then by their parent's position within the same tier (to keep siblings together)
  const sortByAncestry = (entries: UpgradeEntry[]): UpgradeEntry[] => {
    return [...entries].sort((a, b) => {
      const rootA = getRootAncestor(a.id);
      const rootB = getRootAncestor(b.id);
      const rootIdxA = rootOrder.indexOf(rootA);
      const rootIdxB = rootOrder.indexOf(rootB);
      if (rootIdxA !== rootIdxB) return rootIdxA - rootIdxB;
      // Same root family: sort by requires (parent) id alphabetically for stability
      return (a.requires ?? "").localeCompare(b.requires ?? "");
    });
  };

  const nodes: TreeNode[] = [];

  for (let tier = 1; tier <= 4; tier++) {
    const entries = sortByAncestry(tierBuckets.get(tier) ?? []);
    entries.forEach((upgrade, row) => {
      nodes.push({
        upgrade,
        col: tier - 1,
        row,
        x: 0,
        y: 0,
        owned: false,
        locked: false,
        canAfford: false,
      });
    });
  }

  return nodes;
}

export class UpgradeShopScene extends Phaser.Scene {
  private saveService = new SaveService();
  private menuBackground?: MenuBackground;
  private dynamicObjects: Phaser.GameObjects.GameObject[] = [];
  private treeContainer: Phaser.GameObjects.Container | null = null;
  private tooltipContainer: Phaser.GameObjects.Container | null = null;
  private scrollY = 0;
  private maxScroll = 0;
  private isDragging = false;
  private dragStartY = 0;
  private dragStartScroll = 0;

  constructor() {
    super("UpgradeShop");
  }

  create() {
    this.scrollY = 0;
    this.cameras.main.fadeIn(400, 0, 0, 0);
    this.renderShop();
    attachResize(this, () => this.renderShop());
  }

  private renderShop() {
    this.dynamicObjects.forEach((obj) => obj.destroy());
    this.dynamicObjects = [];
    if (this.treeContainer) {
      this.treeContainer.destroy();
      this.treeContainer = null;
    }
    if (this.tooltipContainer) {
      this.tooltipContainer.destroy();
      this.tooltipContainer = null;
    }
    this.tweens.killAll();
    this.time.removeAllEvents();

    const safe = getSafeZone(this, 36);
    const save = this.saveService.load();
    const catalog = UpgradeService.getCatalog();
    const purchased = save.campaign.purchasedUpgrades;
    const w = this.scale.width;
    const h = this.scale.height;

    this.menuBackground?.destroy();
    this.menuBackground = new MenuBackground(this, this.saveService, {
      gradient: [0x020810, 0x020810, 0x0a1628, 0x0a1628],
      starCount: 70,
      nebula: true,
    });
    this.dynamicObjects.push(...this.menuBackground.build(w, h));

    // === Title ===
    const titleY = safe.top + 14;
    const titlePanelW = Math.min(520, w * 0.55);
    const titlePanelH = 72;
    const titlePanelParts = createPanelFrame(this, {
      x: w * 0.5 - titlePanelW * 0.5,
      y: titleY - 8,
      width: titlePanelW,
      height: titlePanelH,
      variant: "main",
      depth: DEPTH.MENU - 0.05,
    });
    titlePanelParts.forEach((obj) => {
      this.dynamicObjects.push(obj);
    });

    const titleShadow = this.add.text(w * 0.5 + 2, titleY + 2, "UPGRADE TREE", {
      fontSize: FONT_SIZES.XL_PLUS,
      color: "#000000",
      fontStyle: "bold",
    }).setOrigin(0.5, 0).setDepth(DEPTH.MENU - 0.01).setAlpha(0);
    this.dynamicObjects.push(titleShadow);

    const title = this.add.text(w * 0.5, titleY, "UPGRADE TREE", {
      fontSize: FONT_SIZES.XL_PLUS,
      color: UI_COLORS.GOLD,
      fontStyle: "bold",
      fontFamily: FONT_FAMILY_TITLE,
    }).setOrigin(0.5, 0).setDepth(DEPTH.MENU).setAlpha(0);
    this.dynamicObjects.push(title);

    const lineGfx = this.add.graphics().setDepth(DEPTH.MENU);
    const lineW = Math.min(360, w * 0.45);
    lineGfx.fillStyle(0xf3c969, 0.4);
    lineGfx.fillRect(w * 0.5 - lineW * 0.5, titleY + 52, lineW, 2);
    lineGfx.fillStyle(0x4fe3d6, 0.25);
    lineGfx.fillRect(w * 0.5 - lineW * 0.35, titleY + 56, lineW * 0.7, 1);
    lineGfx.setAlpha(0);
    this.dynamicObjects.push(lineGfx);

    this.tweens.add({ targets: titleShadow, alpha: 0.35, duration: 500, delay: 100 });
    this.tweens.add({ targets: title, alpha: 1, duration: 500, delay: 100 });
    this.tweens.add({ targets: lineGfx, alpha: 1, duration: 400, delay: 250 });

    // === LAYER 4: Currency display ===
    const crystalText = this.add.text(safe.right, safe.top + 12, `\u2666 ${save.campaign.crystals}`, {
      fontSize: FONT_SIZES.LG,
      color: UI_COLORS.TEAL,
      fontStyle: "bold",
    }).setOrigin(1, 0).setDepth(DEPTH.MENU).setAlpha(0);
    this.dynamicObjects.push(crystalText);

    const salvageText = this.add.text(safe.right, safe.top + 40, `$ ${save.campaign.salvage}`, {
      fontSize: FONT_SIZES.LG,
      color: UI_COLORS.GOLD,
      fontStyle: "bold",
    }).setOrigin(1, 0).setDepth(DEPTH.MENU).setAlpha(0);
    this.dynamicObjects.push(salvageText);

    this.tweens.add({ targets: crystalText, alpha: 0.9, duration: 500, delay: 300 });
    this.tweens.add({ targets: salvageText, alpha: 0.9, duration: 500, delay: 350 });

    // === LAYER 5: Skill Tree ===
    const treeTop = safe.top + 80;
    const treeBottom = safe.bottom - 50;
    const treeLeft = safe.left + 10;
    const treeRight = safe.right - 10;
    const treeAreaW = treeRight - treeLeft;
    const treeAreaH = treeBottom - treeTop;

    // Build node layout
    const layoutNodes = buildTreeLayout(catalog);

    // Compute positions: 4 columns, variable rows per column
    const colCount = 4;
    const nodeW = Math.min(200, Math.max(140, (treeAreaW - (colCount - 1) * 20) / colCount));
    const nodeH = 54;
    const colGap = (treeAreaW - colCount * nodeW) / (colCount - 1);

    // Count rows per column
    const rowsPerCol: number[] = [0, 0, 0, 0];
    for (const node of layoutNodes) {
      rowsPerCol[node.col] = Math.max(rowsPerCol[node.col], node.row + 1);
    }
    const maxRows = Math.max(...rowsPerCol);
    const rowGap = 12;
    const totalTreeHeight = maxRows * nodeH + (maxRows - 1) * rowGap;

    // If content fits, center vertically; otherwise allow scrolling
    const contentFits = totalTreeHeight <= treeAreaH;
    const contentOffsetY = contentFits ? (treeAreaH - totalTreeHeight) / 2 : 0;

    this.maxScroll = contentFits ? 0 : totalTreeHeight - treeAreaH + 20;
    this.scrollY = Math.min(this.scrollY, this.maxScroll);

    // Assign pixel positions (relative to container origin)
    const byId = new Map<string, UpgradeEntry>();
    for (const u of catalog) byId.set(u.id, u);

    const nodeMap = new Map<string, TreeNode>();
    for (const node of layoutNodes) {
      const owned = purchased.includes(node.upgrade.id);
      const reqMet = !node.upgrade.requires || purchased.includes(node.upgrade.requires);
      const locked = !owned && !reqMet;
      const currBal = node.upgrade.costCurrency === "crystals"
        ? save.campaign.crystals
        : save.campaign.salvage;
      const canAfford = !locked && !owned && currBal >= node.upgrade.cost;

      // Center each column's nodes vertically within total height
      const colRows = rowsPerCol[node.col];
      const colHeight = colRows * nodeH + (colRows - 1) * rowGap;
      const colOffsetY = (totalTreeHeight - colHeight) / 2;

      const finalNode: TreeNode = {
        ...node,
        x: node.col * (nodeW + colGap),
        y: contentOffsetY + colOffsetY + node.row * (nodeH + rowGap),
        owned,
        locked,
        canAfford,
      };
      nodeMap.set(node.upgrade.id, finalNode);
      layoutNodes[layoutNodes.indexOf(node)] = finalNode;
    }

    // Create scrollable container
    const container = this.add.container(treeLeft, treeTop).setDepth(DEPTH.MENU - 1);
    this.treeContainer = container;
    this.dynamicObjects.push(container);

    // Tier labels above columns
    const tierLabels = ["TIER 1", "TIER 2", "TIER 3", "TIER 4"];
    for (let c = 0; c < colCount; c++) {
      const lx = c * (nodeW + colGap) + nodeW / 2;
      const label = this.add.text(lx, -20, tierLabels[c], {
        fontSize: FONT_SIZES.XS,
        color: UI_COLORS.DARK_GREY,
        fontStyle: "bold",
      }).setOrigin(0.5, 1);
      container.add(label);
    }

    // Draw connection lines with staggered routing to avoid overlaps
    const linesGfx = this.add.graphics();
    container.add(linesGfx);

    // Group connections by parent to assign staggered routing lanes
    const connectionsByParent = new Map<string, TreeNode[]>();
    for (const node of layoutNodes) {
      if (!node.upgrade.requires) continue;
      const siblings = connectionsByParent.get(node.upgrade.requires) ?? [];
      siblings.push(node);
      connectionsByParent.set(node.upgrade.requires, siblings);
    }

    // Assign each connection a unique lane index within the gap between columns
    // to prevent overlapping vertical segments
    const connectionLanes = new Map<string, number>(); // childId -> lane offset
    for (const [parentId, children] of connectionsByParent) {
      const parent = nodeMap.get(parentId);
      if (!parent) continue;
      // Sort children by their Y position so lanes are ordered visually
      const sorted = [...children].sort((a, b) => a.y - b.y);
      const laneCount = sorted.length;
      sorted.forEach((child, i) => {
        // Spread lanes evenly: -1, 0, +1 for 3 children; 0 for 1 child
        const laneOffset = laneCount === 1 ? 0 : (i / (laneCount - 1)) * 2 - 1;
        connectionLanes.set(child.upgrade.id, laneOffset);
      });
    }

    for (const node of layoutNodes) {
      if (!node.upgrade.requires) continue;
      const parent = nodeMap.get(node.upgrade.requires);
      if (!parent) continue;

      const px = parent.x + nodeW;
      const py = parent.y + nodeH / 2;
      const cx = node.x;
      const cy = node.y + nodeH / 2;

      // Line color based on state
      let lineColor = 0x2a2a2a; // locked
      let lineAlpha = 0.4;
      if (node.owned && parent.owned) {
        lineColor = 0x44aa66;
        lineAlpha = 0.8;
      } else if (!node.locked) {
        lineColor = 0x4fe3d6;
        lineAlpha = 0.6;
      }

      // Calculate routing: stagger vertical segment within the gap
      const laneOffset = connectionLanes.get(node.upgrade.id) ?? 0;
      const gapWidth = cx - px;
      const laneSpread = Math.min(gapWidth * 0.3, 12); // max 12px spread
      const routeX = px + gapWidth * 0.5 + laneOffset * laneSpread;

      // For connections spanning multiple columns, offset the route further
      // to make them clearly distinct from same-column connections
      const colSpan = node.col - parent.col;
      const spanAdjust = colSpan > 1 ? (colSpan - 1) * 8 : 0;

      linesGfx.lineStyle(2, lineColor, lineAlpha);
      linesGfx.beginPath();
      linesGfx.moveTo(px, py);

      if (Math.abs(py - cy) < 2) {
        // Same Y — straight horizontal line
        linesGfx.lineTo(cx, cy);
      } else {
        // L-shaped routing with staggered vertical segment
        const finalRouteX = routeX + spanAdjust * Math.sign(laneOffset || 0.1);
        linesGfx.lineTo(finalRouteX, py);
        linesGfx.lineTo(finalRouteX, cy);
        linesGfx.lineTo(cx, cy);
      }
      linesGfx.strokePath();

      // Dots at endpoints — parent dot smaller, child dot with arrowhead feel
      linesGfx.fillStyle(lineColor, lineAlpha);
      linesGfx.fillCircle(px, py, 2.5);

      // Small arrow triangle pointing right at child end
      linesGfx.beginPath();
      linesGfx.moveTo(cx, cy - 4);
      linesGfx.lineTo(cx + 5, cy);
      linesGfx.lineTo(cx, cy + 4);
      linesGfx.closePath();
      linesGfx.fillPath();
    }

    // Draw nodes
    const nodeObjects: {
      node: TreeNode;
      gfx: Phaser.GameObjects.Graphics;
      hitZone: Phaser.GameObjects.Rectangle;
    }[] = [];

    for (const node of layoutNodes) {
      const { upgrade, x, y, owned, locked, canAfford } = node;

      // Background colors
      const panelColor = owned ? 0x122218 : locked ? 0x0e0e12 : canAfford ? 0x111830 : 0x121216;
      const borderColor = owned ? 0x44aa66 : locked ? 0x2a2a2a : canAfford ? 0xf3c969 : 0x333340;
      const borderAlpha = owned ? 0.9 : locked ? 0.5 : canAfford ? 0.9 : 0.6;

      const cardGfx = this.add.graphics();
      cardGfx.fillStyle(panelColor, 0.85);
      cardGfx.fillRoundedRect(x, y, nodeW, nodeH, 8);
      cardGfx.lineStyle(1.5, borderColor, borderAlpha);
      cardGfx.strokeRoundedRect(x, y, nodeW, nodeH, 8);
      container.add(cardGfx);

      // Name text
      const nameColor = owned ? UI_COLORS.SUCCESS_GREEN : locked ? UI_COLORS.DISABLED : UI_COLORS.WHITE;
      const nameFontSize = nodeW < 160 ? FONT_SIZES.SM : FONT_SIZES.SM_PLUS;
      const nameText = this.add.text(x + 8, y + 6, upgrade.displayName, {
        fontSize: nameFontSize,
        color: nameColor,
        fontStyle: "bold",
        wordWrap: { width: nodeW - 50 },
      });
      container.add(nameText);

      // Subtitle: cost or OWNED or Requires
      if (owned) {
        const ownedText = this.add.text(x + 8, y + nodeH - 18, "OWNED", {
          fontSize: FONT_SIZES.XS,
          color: UI_COLORS.SUCCESS_GREEN,
        });
        container.add(ownedText);
      } else if (locked) {
        const reqEntry = byId.get(upgrade.requires ?? "");
        const reqName = reqEntry ? reqEntry.displayName : "???";
        const lockText = this.add.text(x + 8, y + nodeH - 18, `Req: ${reqName}`, {
          fontSize: FONT_SIZES.XS,
          color: UI_COLORS.DISABLED,
          wordWrap: { width: nodeW - 16 },
        });
        container.add(lockText);
      } else {
        const costColor = canAfford ? UI_COLORS.GOLD : UI_COLORS.DARK_GREY;
        const sym = upgrade.costCurrency === "crystals" ? "\u2666" : "$";
        const costText = this.add.text(x + 8, y + nodeH - 18, `${sym}${upgrade.cost}`, {
          fontSize: FONT_SIZES.XS,
          color: costColor,
          fontStyle: "bold",
        });
        container.add(costText);
      }

      // Cost badge in top-right corner (for non-owned)
      if (!owned) {
        const sym = upgrade.costCurrency === "crystals" ? "\u2666" : "$";
        const badgeColor = locked ? UI_COLORS.DISABLED : canAfford ? UI_COLORS.GOLD : UI_COLORS.DARK_GREY;
        const badge = this.add.text(x + nodeW - 6, y + 6, `${sym}${upgrade.cost}`, {
          fontSize: FONT_SIZES.XS,
          color: badgeColor,
          fontStyle: "bold",
        }).setOrigin(1, 0);
        container.add(badge);
      }

      // Hit zone for interaction
      const hitZone = this.add.rectangle(x + nodeW / 2, y + nodeH / 2, nodeW, nodeH, 0x000000, 0);
      hitZone.setInteractive({ useHandCursor: canAfford });
      container.add(hitZone);

      nodeObjects.push({ node, gfx: cardGfx, hitZone });
    }

    // Tooltip container (drawn above tree)
    const tooltipCtr = this.add.container(0, 0).setDepth(DEPTH.MENU + 1).setAlpha(0);
    this.tooltipContainer = tooltipCtr;
    this.dynamicObjects.push(tooltipCtr);

    const tooltipBg = this.add.graphics();
    tooltipCtr.add(tooltipBg);
    const tooltipName = this.add.text(12, 10, "", {
      fontSize: FONT_SIZES.MD,
      color: UI_COLORS.WHITE,
      fontStyle: "bold",
      wordWrap: { width: 220 },
    });
    tooltipCtr.add(tooltipName);
    const tooltipDesc = this.add.text(12, 32, "", {
      fontSize: FONT_SIZES.SM,
      color: UI_COLORS.LIGHT_GREY,
      wordWrap: { width: 220 },
    });
    tooltipCtr.add(tooltipDesc);
    const tooltipCost = this.add.text(12, 0, "", {
      fontSize: FONT_SIZES.SM,
      color: UI_COLORS.GOLD,
      fontStyle: "bold",
    });
    tooltipCtr.add(tooltipCost);
    const tooltipReq = this.add.text(12, 0, "", {
      fontSize: FONT_SIZES.XS,
      color: UI_COLORS.TEAL,
    });
    tooltipCtr.add(tooltipReq);

    const showTooltip = (node: TreeNode, pointerX: number, pointerY: number) => {
      const { upgrade, owned, locked } = node;
      tooltipName.setText(upgrade.displayName);
      tooltipDesc.setText(upgrade.description);

      const sym = upgrade.costCurrency === "crystals" ? "\u2666 Crystals" : "$ Salvage";
      tooltipCost.setText(owned ? "OWNED" : `Cost: ${upgrade.cost} ${sym}`);
      tooltipCost.setColor(owned ? UI_COLORS.SUCCESS_GREEN : UI_COLORS.GOLD);
      tooltipCost.setY(tooltipDesc.y + tooltipDesc.height + 6);

      if (locked && upgrade.requires) {
        const reqEntry = byId.get(upgrade.requires);
        tooltipReq.setText(`Requires: ${reqEntry?.displayName ?? upgrade.requires}`);
        tooltipReq.setY(tooltipCost.y + 20);
        tooltipReq.setVisible(true);
      } else {
        tooltipReq.setVisible(false);
        tooltipReq.setY(tooltipCost.y);
      }

      const tooltipH = (tooltipReq.visible ? tooltipReq.y + 20 : tooltipCost.y + 20) + 10;
      const tooltipW = 244;

      tooltipBg.clear();
      tooltipBg.fillStyle(0x0a0e1a, 0.95);
      tooltipBg.fillRoundedRect(0, 0, tooltipW, tooltipH, 8);
      tooltipBg.lineStyle(1, 0x4488cc, 0.7);
      tooltipBg.strokeRoundedRect(0, 0, tooltipW, tooltipH, 8);

      // Position tooltip near pointer, clamped to screen
      let tx = pointerX + 16;
      let ty = pointerY - tooltipH / 2;
      if (tx + tooltipW > w - 10) tx = pointerX - tooltipW - 16;
      if (ty < 10) ty = 10;
      if (ty + tooltipH > h - 10) ty = h - tooltipH - 10;

      tooltipCtr.setPosition(tx, ty);
      tooltipCtr.setAlpha(1);
    };

    const hideTooltip = () => {
      tooltipCtr.setAlpha(0);
    };

    // Wire up node interactions
    for (const { node, gfx, hitZone } of nodeObjects) {
      const { upgrade, x, y, owned, locked, canAfford } = node;

      hitZone.on("pointerover", (pointer: Phaser.Input.Pointer) => {
        if (!owned && !locked) {
          gfx.clear();
          gfx.fillStyle(canAfford ? 0x1a2a44 : 0x181820, 0.95);
          gfx.fillRoundedRect(x, y, nodeW, nodeH, 8);
          gfx.lineStyle(2, canAfford ? 0x66aadd : 0x555566, 1);
          gfx.strokeRoundedRect(x, y, nodeW, nodeH, 8);
        }
        showTooltip(node, pointer.x, pointer.y);
      });

      hitZone.on("pointermove", (pointer: Phaser.Input.Pointer) => {
        showTooltip(node, pointer.x, pointer.y);
      });

      hitZone.on("pointerout", () => {
        if (!owned && !locked) {
          const panelColor = canAfford ? 0x111830 : 0x121216;
          const borderColor = canAfford ? 0xf3c969 : 0x333340;
          const borderAlpha = canAfford ? 0.9 : 0.6;
          gfx.clear();
          gfx.fillStyle(panelColor, 0.85);
          gfx.fillRoundedRect(x, y, nodeW, nodeH, 8);
          gfx.lineStyle(1.5, borderColor, borderAlpha);
          gfx.strokeRoundedRect(x, y, nodeW, nodeH, 8);
        }
        hideTooltip();
      });

      if (canAfford) {
        hitZone.on("pointerup", () => {
          if (UpgradeService.purchase(this.saveService, upgrade.id)) {
            this.renderShop();
          }
        });
      }
    }

    // === Scrolling ===
    // Mask the tree area
    const maskShape = this.add.graphics().setVisible(false);
    maskShape.fillStyle(0xffffff);
    maskShape.fillRect(treeLeft, treeTop - 24, treeAreaW, treeAreaH + 24);
    const mask = maskShape.createGeometryMask();
    container.setMask(mask);

    // Apply current scroll
    container.setY(treeTop - this.scrollY);

    // Mouse wheel scrolling
    this.input.on("wheel", (_pointer: Phaser.Input.Pointer, _gos: unknown[], _dx: number, dy: number) => {
      if (this.maxScroll <= 0) return;
      this.scrollY = Phaser.Math.Clamp(this.scrollY + dy * 0.5, 0, this.maxScroll);
      container.setY(treeTop - this.scrollY);
    });

    // Drag scrolling
    this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
      if (pointer.y >= treeTop && pointer.y <= treeBottom && this.maxScroll > 0) {
        this.isDragging = true;
        this.dragStartY = pointer.y;
        this.dragStartScroll = this.scrollY;
      }
    });

    this.input.on("pointermove", (pointer: Phaser.Input.Pointer) => {
      if (this.isDragging && pointer.isDown) {
        const dy = this.dragStartY - pointer.y;
        this.scrollY = Phaser.Math.Clamp(this.dragStartScroll + dy, 0, this.maxScroll);
        container.setY(treeTop - this.scrollY);
      }
    });

    this.input.on("pointerup", () => {
      this.isDragging = false;
    });

    // === LAYER 6: Back button ===
    const btnY = safe.bottom - 32;

    const backShadow = this.add.text(safe.left + 2, btnY + 2, "Back", {
      fontSize: FONT_SIZES.LG, color: "#000000", fontStyle: "bold",
    }).setDepth(DEPTH.MENU - 0.01).setAlpha(0);
    this.dynamicObjects.push(backShadow);

    const back = this.add.text(safe.left, btnY, "Back", {
      fontSize: FONT_SIZES.LG, color: UI_COLORS.TEAL, fontStyle: "bold",
    }).setDepth(DEPTH.MENU).setAlpha(0).setInteractive({ useHandCursor: true });
    this.dynamicObjects.push(back);

    back.setX(safe.left - 80);
    backShadow.setX(safe.left - 78);
    this.tweens.add({
      targets: back,
      x: safe.left,
      alpha: 1,
      duration: 450,
      delay: 500,
      ease: "Power2",
    });
    this.tweens.add({
      targets: backShadow,
      x: safe.left + 2,
      alpha: 0.35,
      duration: 450,
      delay: 500,
      ease: "Power2",
    });

    back.on("pointerover", () => { back.setColor(UI_COLORS.TEAL_BRIGHT); back.setScale(1.04); backShadow.setScale(1.04); });
    back.on("pointerout", () => { back.setColor(UI_COLORS.TEAL); back.setScale(1); backShadow.setScale(1); });
    back.on("pointerup", () => {
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once("camerafadeoutcomplete", () => this.scene.start("MainMenu"));
    });

    // === LAYER 7: Ambient floating particles ===
    const particleGfx = this.add.graphics().setDepth(DEPTH.MENU - 0.3).setBlendMode(Phaser.BlendModes.ADD);
    this.dynamicObjects.push(particleGfx);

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
}
