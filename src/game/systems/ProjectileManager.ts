import Phaser from "phaser";
import { AssetKeys } from "../config/assetKeys";
import { SPEED_REF_WIDTH } from "../config/constants";
import { gameplaySpriteScale } from "../config/spriteScale";
import { ProjectileDefinition } from "../utils/types";

export interface FireRequest {
  id: string;
  x: number;
  y: number;
  angle: number;
  speed?: number;
  damage?: number;
  lifetimeMs?: number;
  pierce?: number;
  source: "player" | "enemy";
  target?: Phaser.GameObjects.Components.Transform;
}

export interface ActiveProjectile {
  sprite: Phaser.Physics.Arcade.Image;
  id: string;
  source: "player" | "enemy";
  damage: number;
  pierce: number;
  splashRadius: number;
  expiresAt: number;
  speed: number;
  maxSpeed: number;
  turnRateDeg: number;
  armingUntil: number;
  target?: Phaser.GameObjects.Components.Transform;
  alive: boolean;
  color?: number;
  rotOffset: number;
}

export class ProjectileManager {
  private group: Phaser.Physics.Arcade.Group;
  private live = new Set<ActiveProjectile>();

  constructor(
    private scene: Phaser.Scene,
    private projectileDefs: Record<string, ProjectileDefinition>
  ) {
    this.group = this.scene.physics.add.group({
      maxSize: 192,
      classType: Phaser.Physics.Arcade.Image,
      runChildUpdate: false,
    });
  }

  fire(config: FireRequest): ActiveProjectile | null {
    const def = this.projectileDefs[config.id];
    if (!def) {
      return null;
    }

    const textureForProjectile = (id: string, friendly: boolean): string => {
      const map: Record<string, string> = {
        p_blast: AssetKeys.Projectiles.PlayerBlast,
        p_charge_0: AssetKeys.Projectiles.PlayerCharge,
        p_charge_1: AssetKeys.Projectiles.PlayerCharge,
        p_charge_2: AssetKeys.Projectiles.PlayerCharge,
        p_charge_3: AssetKeys.Projectiles.PlayerCharge,
        p_missile: AssetKeys.Projectiles.PlayerMissile,
        p_drone_bolt: AssetKeys.Projectiles.DroneBolt,
        p_plasma: AssetKeys.Projectiles.PlayerCharge,
        p_arc: AssetKeys.Projectiles.PlayerBlast,
        p_nova: AssetKeys.Projectiles.PlayerCharge,
        e_laser_red: AssetKeys.Projectiles.EnemyLaser,
        e_burst_red: AssetKeys.Projectiles.EnemyLaser,
        e_bomb_orb: AssetKeys.Projectiles.EnemyBomb,
        e_turret_plasma: AssetKeys.Projectiles.EnemyPlasma,
        e_boss_flak: AssetKeys.Projectiles.EnemyFlak,
        e_sniper_beam: AssetKeys.Projectiles.SniperBeam,
        e_mine_shard: AssetKeys.Projectiles.MineShard,
        e_boss_lance: AssetKeys.Projectiles.BossLance,
        e_flame_glob: AssetKeys.Projectiles.FlameGlob,
        e_boss_homing: AssetKeys.Projectiles.EnemyPlasma,
        e_spiral_orb: AssetKeys.Projectiles.SpiralOrb,
      };
      return map[id] ?? (friendly ? AssetKeys.Projectiles.PlayerBlast : AssetKeys.Projectiles.EnemyLaser);
    };

    const texture = textureForProjectile(config.id, def.friendly);
    const visualMap: Record<string, { tint?: number; scale?: number; alpha?: number }> = {
      p_blast: { tint: 0x7fe0ff, scale: 0.9 },
      p_charge_0: { tint: 0x66cfff, scale: 1.0 },
      p_charge_1: { tint: 0x66dfff, scale: 1.15 },
      p_charge_2: { tint: 0xffd66f, scale: 1.35 },
      p_charge_3: { tint: 0xffef9f, scale: 1.6 },
      p_missile: { tint: 0xffb866, scale: 1.15 },
      p_drone_bolt: { tint: 0x8cffd9, scale: 0.8 },
      p_plasma: { tint: 0xbb66ff, scale: 1.2, alpha: 0.95 },
      p_arc: { tint: 0x44ffcc, scale: 0.95 },
      p_nova: { tint: 0xff8844, scale: 1.4 },
      e_laser_red: { tint: 0xff6666, scale: 0.85 },
      e_burst_red: { tint: 0xff8855, scale: 0.9 },
      e_bomb_orb: { tint: 0xff8844, scale: 1.2 },
      e_turret_plasma: { tint: 0xd98cff, scale: 1.0 },
      e_boss_flak: { tint: 0xffaa66, scale: 1.0 },
      e_sniper_beam: { tint: 0xff8a8a, scale: 1.1, alpha: 0.9 },
      e_mine_shard: { tint: 0xff6644, scale: 0.9 },
      e_boss_lance: { tint: 0xffcc77, scale: 1.15 },
      e_flame_glob: { tint: 0xff7a33, scale: 1.2 },
      e_boss_homing: { tint: 0xff9977, scale: 1.0 },
      e_spiral_orb: { tint: 0xbb88ff, scale: 1.0 },
    };
    const sprite = this.group.get(config.x, config.y, texture) as Phaser.Physics.Arcade.Image;
    if (!sprite) {
      return null;
    }

    const spriteScale = gameplaySpriteScale(this.scene.scale.width);
    const speedScale = Math.max(1, this.scene.scale.width / SPEED_REF_WIDTH);

    sprite.setActive(true).setVisible(true);
    sprite.setTexture(texture);
    sprite.setPosition(config.x, config.y);
    // Per-projectile rotation offset = -(nativeAngle) where nativeAngle uses atan2 convention.
    // Sprite faces UP at rotation=0 → nativeAngle = -PI/2, offset = +PI/2.
    // Sprite faces LEFT at rotation=0 → nativeAngle = PI, offset = -PI (≡ PI).
    // Symmetric sprites → offset = 0.
    const rotOffsetMap: Record<string, number> = {
      p_blast: 0,                       // sprite faces RIGHT (tip on right, trail on left)
      p_charge_0: 0,                    // symmetric orb
      p_charge_1: 0,                    // symmetric orb
      p_charge_2: 0,                    // symmetric orb
      p_charge_3: 0,                    // symmetric orb
      p_missile: Math.PI / 2,           // sprite faces UP (rocket with flame at bottom)
      p_drone_bolt: 0,                  // sprite faces RIGHT (energy extends right)
      p_plasma: 0,                      // uses player_blast texture (faces RIGHT)
      p_arc: 0,                         // uses player_blast texture (faces RIGHT)
      p_nova: 0,                        // uses player_charge texture (symmetric orb)
      e_laser_red: Math.PI / 2,         // sprite faces UP (bulb at top, tail at bottom)
      e_burst_red: Math.PI / 2,         // uses enemy_laser texture (faces UP)
      e_bomb_orb: 0,                    // symmetric orb
      e_turret_plasma: 0,               // roughly symmetric burst
      e_boss_flak: 0,                   // symmetric star shape
      e_sniper_beam: Math.PI / 2,       // sprite faces UP (vertical line)
      e_mine_shard: 0,                  // symmetric explosion shape
      e_boss_lance: Math.PI / 2,        // sprite faces UP (flame blade)
      e_flame_glob: 0,                  // symmetric blob
      e_boss_homing: 0,                 // uses enemy_plasma texture (symmetric)
      e_spiral_orb: 0,                  // symmetric swirl
    };
    const rotOffset = rotOffsetMap[config.id] ?? (sprite.frame.height > sprite.frame.width * 1.2 ? Math.PI / 2 : 0);
    sprite.setRotation(config.angle + rotOffset);
    const visual = visualMap[config.id] ?? {};
    sprite.setScale(spriteScale * (visual.scale ?? 1));
    sprite.setDepth(50);
    sprite.setBlendMode(Phaser.BlendModes.ADD);
    sprite.setTint(visual.tint ?? 0xffffff);
    sprite.setAlpha(visual.alpha ?? 1);
    const body = sprite.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    const hitRadius = Math.max(2, def.hitbox.w * 0.5) * spriteScale;
    body.setCircle(hitRadius);

    const speed = (config.speed ?? def.speed) * speedScale;
    const vel = this.scene.physics.velocityFromRotation(config.angle, speed);
    body.setVelocity(vel.x, vel.y);

    const shot: ActiveProjectile = {
      sprite,
      id: config.id,
      source: config.source,
      damage: config.damage ?? def.damage,
      pierce: config.pierce ?? def.pierce,
      splashRadius: def.splashRadius,
      expiresAt: this.scene.time.now + (config.lifetimeMs ?? def.lifetimeMs),
      speed,
      maxSpeed: def.maxSpeed ?? speed,
      turnRateDeg: def.turnRateDeg ?? 0,
      armingUntil: this.scene.time.now + (def.armingMs ?? 0),
      target: config.target,
      alive: true,
      rotOffset,
      color: visual.tint,
    };

    sprite.setData("projectile", shot);
    this.live.add(shot);
    return shot;
  }

  update(deltaMs: number) {
    const now = this.scene.time.now;
    const dt = Math.max(0.001, deltaMs / 1000);

    for (const shot of this.live) {
      if (!shot.alive) {
        continue;
      }

      if (shot.target && now > shot.armingUntil && shot.turnRateDeg > 0) {
        const dx = shot.target.x - shot.sprite.x;
        const dy = shot.target.y - shot.sprite.y;
        const targetAngle = Math.atan2(dy, dx);
        const velocityAngle = shot.sprite.rotation - shot.rotOffset;
        const angleDelta = Phaser.Math.Angle.Wrap(targetAngle - velocityAngle);
        const maxTurn = Phaser.Math.DegToRad(shot.turnRateDeg) * dt;
        shot.sprite.rotation += Phaser.Math.Clamp(angleDelta, -maxTurn, maxTurn);
        shot.speed = Phaser.Math.Linear(shot.speed, shot.maxSpeed, 0.06);
        const body = shot.sprite.body as Phaser.Physics.Arcade.Body;
        const vel = this.scene.physics.velocityFromRotation(shot.sprite.rotation - shot.rotOffset, shot.speed);
        body.setVelocity(vel.x, vel.y);
      }

      if (now >= shot.expiresAt) {
        this.recycle(shot);
      }
    }
  }

  recycle(shot: ActiveProjectile) {
    if (!shot.alive) {
      return;
    }
    shot.alive = false;
    shot.sprite.setActive(false).setVisible(false);
    const body = shot.sprite.body as Phaser.Physics.Arcade.Body;
    body.stop();
    this.live.delete(shot);
  }

  clearEnemyProjectiles() {
    for (const shot of Array.from(this.live)) {
      if (shot.source === "enemy") {
        this.recycle(shot);
      }
    }
  }

  get groupRef() {
    return this.group;
  }

  get activeProjectiles(): ReadonlySet<ActiveProjectile> {
    return this.live;
  }
}
