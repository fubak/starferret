import Phaser from "phaser";
import { EnemyShip } from "../entities/enemies/EnemyShip";
import { SPEED_REF_WIDTH } from "../config/constants";

/**
 * Space Invaders-style grid formation manager.
 * Enemies are assigned grid slots (row, col) and move as a single block.
 * The block drifts left/right, shifting down when hitting screen edges.
 */
export class GridFormation {
  /** All enemies currently in this grid. */
  private members: { enemy: EnemyShip; row: number; col: number }[] = [];

  /** Grid movement direction: 1 = right, -1 = left. */
  private direction = 1;

  /** Current grid origin (top-left corner of the grid block). */
  private originX: number;
  private originY: number;

  /** Horizontal movement speed (px/s). */
  private moveSpeed: number;

  /** How far to shift down when reversing. */
  private readonly dropStep = 14;

  /** Cell spacing — scales with screen width for consistent density. */
  private cellW: number;
  private cellH: number;

  /** Margins from screen edge before reversing. */
  private readonly edgeMargin = 20;

  /** Has the formation settled into position? */
  private settled = false;
  private settleTime = 0;
  /** Initial member count for speed scaling. */
  private initialCount = 0;

  constructor(private scene: Phaser.Scene) {
    const screenW = scene.scale.width;
    // Scale cell sizes based on screen width (base: 42x36 at 480px)
    const cellScale = Math.max(0.8, Math.min(1.5, screenW / 480));
    this.cellW = Math.round(42 * cellScale);
    this.cellH = Math.round(36 * cellScale);
    this.originX = screenW * 0.25;
    this.originY = -100; // start above screen
    const speedScale = Math.max(1, screenW / SPEED_REF_WIDTH);
    this.moveSpeed = 50 * speedScale;
  }

  /**
   * Add an enemy to the grid at the given row/col position.
   * Typically called during wave spawn.
   */
  addMember(enemy: EnemyShip, row: number, col: number): void {
    enemy.gridControlled = true;
    this.members.push({ enemy, row, col });
    this.initialCount = this.members.length;
  }

  /**
   * Assign enemies to grid positions automatically based on formation index.
   * Uses the total count to determine grid dimensions.
   */
  static assignGrid(enemies: EnemyShip[], cols: number): { row: number; col: number }[] {
    return enemies.map((_, i) => ({
      row: Math.floor(i / cols),
      col: i % cols,
    }));
  }

  /** Number of living members. */
  get aliveCount(): number {
    return this.members.filter((m) => m.enemy.active).length;
  }

  /**
   * Update grid position. Call once per frame.
   * Moves the grid block left/right and shifts down at edges.
   */
  update(deltaMs: number): void {
    // Remove dead members
    this.members = this.members.filter((m) => m.enemy.active);
    if (this.members.length === 0) {
      return;
    }

    const dt = deltaMs / 1000;
    const screenW = this.scene.scale.width;
    const cam = this.scene.cameras.main;

    // Settle phase: tween grid into view
    if (!this.settled) {
      const targetY = cam.scrollY + cam.height * 0.08;
      this.originY += (targetY - this.originY) * 0.08;
      this.originX = (screenW - this.getGridWidth()) * 0.5;
      if (Math.abs(this.originY - targetY) < 3) {
        this.settled = true;
        this.settleTime = this.scene.time.now;
      }
    } else {
      // Normal grid movement — speed increases as enemies die (Space Invaders style)
      const aliveRatio = this.members.length / Math.max(1, this.initialCount);
      const speedMult = 1 + (1 - aliveRatio) * 1.5; // up to 2.5x speed when nearly empty
      this.originX += this.direction * this.moveSpeed * speedMult * dt;

      // Check if any living member would go off-screen
      const gridRight = this.originX + this.getGridWidth();
      if (gridRight >= screenW - this.edgeMargin) {
        this.direction = -1;
        this.originY += this.dropStep;
        this.originX = screenW - this.edgeMargin - this.getGridWidth();
      } else if (this.originX <= this.edgeMargin) {
        this.direction = 1;
        this.originY += this.dropStep;
        this.originX = this.edgeMargin;
      }

      // Clamp Y so enemies don't go below 55% of screen
      const maxY = cam.scrollY + cam.height * 0.45;
      if (this.originY > maxY) {
        this.originY = maxY;
      }
    }

    // Position each living member at its grid slot
    for (const m of this.members) {
      if (!m.enemy.active) continue;
      const targetX = this.originX + m.col * this.cellW + this.cellW * 0.5;
      const targetY = this.originY + m.row * this.cellH + this.cellH * 0.5;

      // Smooth pursuit to grid position
      const dx = targetX - m.enemy.x;
      const dy = targetY - m.enemy.y;
      const body = m.enemy.body as Phaser.Physics.Arcade.Body;
      body.setVelocity(dx * 4, dy * 4);
    }
  }

  /** Get the total width of the grid. */
  private getGridWidth(): number {
    if (this.members.length === 0) return 0;
    const maxCol = Math.max(...this.members.filter((m) => m.enemy.active).map((m) => m.col));
    return (maxCol + 1) * this.cellW;
  }
}
