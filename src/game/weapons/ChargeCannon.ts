import Phaser from "phaser";
import { ProjectileManager } from "../systems/ProjectileManager";

export class ChargeCannon {
  private readonly STAGES = [
    { threshold: 0, damage: 8, pierce: 0 },
    { threshold: 300, damage: 28, pierce: 1 },
    { threshold: 700, damage: 52, pierce: 2 },
    { threshold: 1100, damage: 80, pierce: 3 },
  ];

  isCharging = false;
  chargeTime = 0;
  chargeStage = 0;

  constructor(
    private scene: Phaser.Scene,
    private projectileManager: ProjectileManager,
  ) {}

  startCharge(): void {
    this.isCharging = true;
    this.chargeTime = 0;
    this.chargeStage = 0;
    this.onChargeStart();
  }

  cancelCharge(): void {
    this.isCharging = false;
    this.chargeTime = 0;
    this.chargeStage = 0;
    this.onChargeCancel();
  }

  update(deltaTime: number): void {
    if (!this.isCharging || deltaTime <= 0) {
      return;
    }

    this.chargeTime += deltaTime;

    let newStage = 0;
    for (let i = this.STAGES.length - 1; i >= 0; i--) {
      if (this.chargeTime >= this.STAGES[i].threshold) {
        newStage = i;
        break;
      }
    }

    if (newStage !== this.chargeStage) {
      this.chargeStage = newStage;
      this.onChargeStageUp(newStage);
    }
  }

  fire(x: number, y: number, angle: number): void {
    const stage = this.STAGES[this.chargeStage];
    this.projectileManager.fire({
      x,
      y,
      angle,
      speed: 400,
      lifetime: 2000,
      damage: stage.damage,
    });

    const projectiles = this.projectileManager.groupRef.getChildren();
    const last = projectiles[projectiles.length - 1] as Phaser.GameObjects.Sprite;
    if (last) {
      last.setData("pierce", stage.pierce);
    }

    this.isCharging = false;
    this.chargeTime = 0;
    this.chargeStage = 0;
  }

  protected onChargeStart(): void {}

  protected onChargeCancel(): void {}

  protected onChargeStageUp(_stage: number): void {}
}