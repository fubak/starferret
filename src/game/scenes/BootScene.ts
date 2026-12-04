import Phaser from "phaser";

export class BootScene extends Phaser.Scene {
  constructor() {
    super("Boot");
  }

  create() {
    this.generateShipTextures();
    this.generateProjectileTextures();
    this.generateFXTextures();
    this.generatePickupTextures();
    this.generateDebrisTextures();
    this.scene.start("Preload");
  }

  private generateShipTextures() {
    // Player ship — bright orange with cyan engine glow
    const player = this.add.graphics();
    player.fillStyle(0x1b2430, 0.5);
    player.fillCircle(16, 18, 14); // shadow
    player.fillStyle(0xff6b1d, 1);
    player.fillTriangle(16, 2, 30, 30, 2, 30);
    player.lineStyle(1, 0xffaa44);
    player.strokeTriangle(16, 2, 30, 30, 2, 30);
    // Engine glow
    player.fillStyle(0x4fe3d6, 0.8);
    player.fillCircle(16, 28, 3);
    player.fillStyle(0xffffff, 0.6);
    player.fillCircle(16, 28, 1.5);
    player.generateTexture("ship_player", 32, 32);
    player.destroy();

    // Enemy needle — red with dark orange accent
    const enemy = this.add.graphics();
    enemy.fillStyle(0xef5a43, 1);
    enemy.fillTriangle(16, 2, 30, 30, 2, 30);
    enemy.lineStyle(1, 0xff8866);
    enemy.strokeTriangle(16, 2, 30, 30, 2, 30);
    // Red engine glow
    enemy.fillStyle(0xff3311, 0.7);
    enemy.fillCircle(16, 28, 2.5);
    enemy.generateTexture("ship_enemy_needle", 32, 32);
    enemy.destroy();
  }

  private generateProjectileTextures() {
    // Player blaster — bright cyan with white-hot core and glow halo
    const proj = this.add.graphics();
    // Outer glow
    proj.fillStyle(0x4fe3d6, 0.15);
    proj.fillCircle(8, 8, 7);
    proj.fillStyle(0x4fe3d6, 0.3);
    proj.fillCircle(8, 8, 5);
    // Core
    proj.fillStyle(0x4fe3d6, 1);
    proj.fillCircle(8, 8, 3);
    // White-hot center
    proj.fillStyle(0xffffff, 0.9);
    proj.fillCircle(8, 8, 1.5);
    proj.generateTexture("proj_blaster", 16, 16);
    proj.destroy();

    // Enemy projectile — orange-red with glow
    const eProj = this.add.graphics();
    eProj.fillStyle(0xff4422, 0.15);
    eProj.fillCircle(6, 6, 6);
    eProj.fillStyle(0xff4422, 0.4);
    eProj.fillCircle(6, 6, 4);
    eProj.fillStyle(0xff6633, 1);
    eProj.fillCircle(6, 6, 2.5);
    eProj.fillStyle(0xffcc88, 0.8);
    eProj.fillCircle(6, 6, 1);
    eProj.generateTexture("proj_enemy", 12, 12);
    eProj.destroy();
  }

  private generateFXTextures() {
    // Explosion particle — soft orange/yellow glow dot
    const explode = this.add.graphics();
    explode.fillStyle(0xffaa33, 0.3);
    explode.fillCircle(4, 4, 4);
    explode.fillStyle(0xffcc44, 0.7);
    explode.fillCircle(4, 4, 2.5);
    explode.fillStyle(0xffffff, 0.9);
    explode.fillCircle(4, 4, 1);
    explode.generateTexture("particle_fire", 8, 8);
    explode.destroy();

    // Spark particle — bright white/cyan
    const spark = this.add.graphics();
    spark.fillStyle(0x4fe3d6, 0.4);
    spark.fillCircle(3, 3, 3);
    spark.fillStyle(0xffffff, 0.9);
    spark.fillCircle(3, 3, 1.2);
    spark.generateTexture("particle_spark", 6, 6);
    spark.destroy();

    // Smoke particle — dark translucent
    const smoke = this.add.graphics();
    smoke.fillStyle(0x444444, 0.5);
    smoke.fillCircle(4, 4, 4);
    smoke.fillStyle(0x666666, 0.3);
    smoke.fillCircle(4, 4, 2);
    smoke.generateTexture("particle_smoke", 8, 8);
    smoke.destroy();

    // Flash — bright white circle for muzzle flashes and explosions
    const flash = this.add.graphics();
    flash.fillStyle(0xffffff, 0.2);
    flash.fillCircle(8, 8, 8);
    flash.fillStyle(0xffffff, 0.5);
    flash.fillCircle(8, 8, 5);
    flash.fillStyle(0xffffff, 0.9);
    flash.fillCircle(8, 8, 2);
    flash.generateTexture("particle_flash", 16, 16);
    flash.destroy();

    // Glow halo — used for additive lighting on pickups and environment
    const glow = this.add.graphics();
    glow.fillStyle(0xffffff, 0.08);
    glow.fillCircle(16, 16, 16);
    glow.fillStyle(0xffffff, 0.15);
    glow.fillCircle(16, 16, 10);
    glow.fillStyle(0xffffff, 0.25);
    glow.fillCircle(16, 16, 5);
    glow.generateTexture("glow_halo", 32, 32);
    glow.destroy();
  }

  private generatePickupTextures() {
    // Pickup — bright green diamond with pulsing glow ring
    const pickup = this.add.graphics();
    // Outer glow ring
    pickup.fillStyle(0x44ff88, 0.12);
    pickup.fillCircle(12, 12, 12);
    pickup.fillStyle(0x44ff88, 0.25);
    pickup.fillCircle(12, 12, 8);
    // Diamond shape
    pickup.fillStyle(0x44ff88, 1);
    pickup.fillRect(8, 5, 8, 8);
    pickup.setAngle(45);
    // Actually let's do a proper diamond with triangles
    pickup.clear();
    pickup.fillStyle(0x44ff88, 0.1);
    pickup.fillCircle(12, 12, 12);
    pickup.fillStyle(0x44ff88, 0.2);
    pickup.fillCircle(12, 12, 8);
    pickup.fillStyle(0x66ffaa, 1);
    pickup.fillTriangle(12, 4, 20, 12, 12, 20);
    pickup.fillStyle(0x33dd77, 1);
    pickup.fillTriangle(12, 4, 4, 12, 12, 20);
    // Bright center
    pickup.fillStyle(0xffffff, 0.7);
    pickup.fillCircle(12, 12, 2);
    pickup.generateTexture("pickup_item", 24, 24);
    pickup.destroy();
  }

  private generateDebrisTextures() {
    // Debris chunks — irregular angular pieces for ship breakapart
    for (let i = 0; i < 4; i++) {
      const debris = this.add.graphics();
      const color = i < 2 ? 0xef5a43 : 0xcc4433;
      debris.fillStyle(color, 1);
      // Each chunk is a different angular shape
      switch (i) {
        case 0:
          debris.fillTriangle(0, 0, 10, 2, 6, 10);
          break;
        case 1:
          debris.fillTriangle(2, 0, 10, 4, 0, 8);
          break;
        case 2:
          debris.fillRect(1, 1, 7, 5);
          debris.fillTriangle(1, 1, 8, 1, 5, 6);
          break;
        case 3:
          debris.fillTriangle(0, 3, 8, 0, 10, 8);
          break;
      }
      debris.lineStyle(1, 0xff8866, 0.6);
      debris.strokeRect(0, 0, 10, 10);
      debris.generateTexture(`debris_${i}`, 10, 10);
      debris.destroy();
    }
  }
}
