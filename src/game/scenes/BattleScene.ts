import Phaser from "phaser";

type BattleMode = "point" | "royal" | "time";

interface BattlePilot {
  id: number;
  name: string;
  color: number;
  craft: Phaser.GameObjects.Image;
  keys: {
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
    fire: Phaser.Input.Keyboard.Key;
  };
  heading: number;
  score: number;
  lives: number;
  fireReadyAt: number;
  invulnerableUntil: number;
  active: boolean;
}

interface BattleShot {
  owner: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  display: Phaser.GameObjects.Arc;
}

export class BattleScene extends Phaser.Scene {
  private mode: BattleMode | null = null;
  private pilots: BattlePilot[] = [];
  private shots: BattleShot[] = [];
  private scoreText!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private elapsed = 0;
  private matchOver = false;
  private menuObjects: Phaser.GameObjects.GameObject[] = [];

  constructor() {
    super("Battle");
  }

  create(): void {
    this.cameras.main.setBackgroundColor(0x03060c);
    this.add.image(480, 270, "bg_nebula_graveyard_far").setDisplaySize(960, 540).setTint(0x516172).setAlpha(0.72);
    this.add.rectangle(480, 270, 960, 540, 0x02050a, 0.48);
    const grid = this.add.graphics();
    grid.lineStyle(1, 0x55e8ff, 0.12);
    for (let x = 40; x < 960; x += 80) grid.lineBetween(x, 0, x, 540);
    for (let y = 30; y < 540; y += 60) grid.lineBetween(0, y, 960, y);
    grid.lineStyle(2, 0xffffff, 0.34);
    grid.strokeRect(20, 20, 920, 500);

    this.showModeSelect();
    this.input.keyboard?.once("keydown-ESC", () => this.scene.start("MainMenu"));
  }

  update(time: number, rawDelta: number): void {
    if (!this.mode || this.matchOver) return;
    const delta = Math.min(rawDelta / 1000, 0.05);
    this.elapsed += delta;
    this.updatePilots(time, delta);
    this.updateShots(time, delta);
    this.updateMatchState();
  }

  private showModeSelect(): void {
    const panel = this.add.rectangle(480, 270, 590, 390, 0x03060c, 0.95).setStrokeStyle(1, 0xffffff, 0.75);
    const title = this.add.text(480, 108, "BATTLE MODE", {
      fontFamily: "monospace", fontSize: "36px", color: "#ffffff", letterSpacing: 5,
    }).setOrigin(0.5);
    const subtitle = this.add.text(480, 154, "FOUR PILOTS // ONE SCREEN // ARENA WRAP", {
      fontFamily: "monospace", fontSize: "11px", color: "#55e8ff", letterSpacing: 2,
    }).setOrigin(0.5);
    this.menuObjects = [panel, title, subtitle];
    this.makeModeButton(330, 204, "1  POINT MATCH", "FIRST TO 10", "point");
    this.makeModeButton(330, 266, "2  BATTLE ROYAL", "3 LIVES", "royal");
    this.makeModeButton(330, 328, "3  TIME BATTLE", "90 SECONDS", "time");
    const controls = this.add.text(480, 410,
      "P1  WASD + SPACE     P2  ARROWS + ENTER\nP3  IJKL + O         P4  TFGH + Y",
      { fontFamily: "monospace", fontSize: "11px", color: "#aeb8c0", align: "center", lineSpacing: 7 },
    ).setOrigin(0.5);
    this.menuObjects.push(controls);
    this.input.keyboard?.once("keydown-ONE", () => this.startMatch("point"));
    this.input.keyboard?.once("keydown-TWO", () => this.startMatch("royal"));
    this.input.keyboard?.once("keydown-THREE", () => this.startMatch("time"));
  }

  private makeModeButton(x: number, y: number, label: string, note: string, mode: BattleMode): void {
    const bg = this.add.rectangle(x, y, 300, 46, 0x090e14, 0.96).setOrigin(0).setStrokeStyle(1, 0x76838d).setInteractive({ useHandCursor: true });
    const text = this.add.text(x + 16, y + 9, label, { fontFamily: "monospace", fontSize: "13px", color: "#ffffff", letterSpacing: 1 });
    const detail = this.add.text(x + 284, y + 12, note, { fontFamily: "monospace", fontSize: "9px", color: "#f3c969" }).setOrigin(1, 0);
    bg.on("pointerover", () => bg.setStrokeStyle(2, 0xf3c969));
    bg.on("pointerout", () => bg.setStrokeStyle(1, 0x76838d));
    bg.on("pointerup", () => this.startMatch(mode));
    this.menuObjects.push(bg, text, detail);
  }

  private startMatch(mode: BattleMode): void {
    if (this.mode) return;
    this.mode = mode;
    this.menuObjects.forEach((object) => object.destroy());
    this.menuObjects = [];
    const keyboard = this.input.keyboard;
    if (!keyboard) return;
    const controls = [
      [Phaser.Input.Keyboard.KeyCodes.W, Phaser.Input.Keyboard.KeyCodes.S, Phaser.Input.Keyboard.KeyCodes.A, Phaser.Input.Keyboard.KeyCodes.D, Phaser.Input.Keyboard.KeyCodes.SPACE],
      [Phaser.Input.Keyboard.KeyCodes.UP, Phaser.Input.Keyboard.KeyCodes.DOWN, Phaser.Input.Keyboard.KeyCodes.LEFT, Phaser.Input.Keyboard.KeyCodes.RIGHT, Phaser.Input.Keyboard.KeyCodes.ENTER],
      [Phaser.Input.Keyboard.KeyCodes.I, Phaser.Input.Keyboard.KeyCodes.K, Phaser.Input.Keyboard.KeyCodes.J, Phaser.Input.Keyboard.KeyCodes.L, Phaser.Input.Keyboard.KeyCodes.O],
      [Phaser.Input.Keyboard.KeyCodes.T, Phaser.Input.Keyboard.KeyCodes.G, Phaser.Input.Keyboard.KeyCodes.F, Phaser.Input.Keyboard.KeyCodes.H, Phaser.Input.Keyboard.KeyCodes.Y],
    ];
    const starts = [{ x: 150, y: 140 }, { x: 810, y: 140 }, { x: 150, y: 400 }, { x: 810, y: 400 }];
    const colors = [0xf3c969, 0x55e8ff, 0x72ef9d, 0xff527d];
    this.pilots = starts.map((start, index) => {
      const [up, down, left, right, fire] = controls[index];
      const craft = this.add.image(start.x, start.y, "ship_player_hd").setDisplaySize(62, 62).setTint(colors[index]).setDepth(20);
      return {
        id: index + 1, name: `P${index + 1}`, color: colors[index], craft,
        keys: { up: keyboard.addKey(up), down: keyboard.addKey(down), left: keyboard.addKey(left), right: keyboard.addKey(right), fire: keyboard.addKey(fire) },
        heading: index % 2 ? Math.PI : 0, score: 0, lives: 3, fireReadyAt: 0, invulnerableUntil: 0, active: true,
      };
    });
    this.scoreText = this.add.text(30, 28, "", { fontFamily: "monospace", fontSize: "13px", color: "#ffffff", letterSpacing: 1 }).setDepth(50);
    this.timerText = this.add.text(930, 28, "", { fontFamily: "monospace", fontSize: "13px", color: "#f3c969" }).setOrigin(1, 0).setDepth(50);
    this.updateScoreText();
    (window as any).__SF_BATTLE = {
      getState: () => ({ mode: this.mode, elapsed: this.elapsed, shots: this.shots.length, pilots: this.pilots.map((pilot) => ({ id: pilot.id, x: pilot.craft.x, y: pilot.craft.y, score: pilot.score, lives: pilot.lives, active: pilot.active })) }),
    };
  }

  private updatePilots(time: number, delta: number): void {
    for (const pilot of this.pilots) {
      if (!pilot.active) continue;
      const turn = (pilot.keys.left.isDown ? -1 : 0) + (pilot.keys.right.isDown ? 1 : 0);
      const thrust = (pilot.keys.up.isDown ? 1 : 0) + (pilot.keys.down.isDown ? -0.55 : 0);
      pilot.heading += turn * 2.8 * delta;
      pilot.craft.x += Math.sin(pilot.heading) * 210 * thrust * delta;
      pilot.craft.y -= Math.cos(pilot.heading) * 210 * thrust * delta;
      pilot.craft.x = Phaser.Math.Wrap(pilot.craft.x, 28, 932);
      pilot.craft.y = Phaser.Math.Wrap(pilot.craft.y, 28, 512);
      pilot.craft.setRotation(pilot.heading);
      pilot.craft.setAlpha(time < pilot.invulnerableUntil ? 0.38 + Math.sin(time * 0.03) * 0.22 : 1);
      if (pilot.keys.fire.isDown && time >= pilot.fireReadyAt) {
        pilot.fireReadyAt = time + 260;
        const shotX = pilot.craft.x + Math.sin(pilot.heading) * 32;
        const shotY = pilot.craft.y - Math.cos(pilot.heading) * 32;
        const speed = 430;
        const display = this.add.circle(shotX, shotY, 4, pilot.color, 1).setDepth(18);
        this.shots.push({ owner: pilot.id, x: shotX, y: shotY, vx: Math.sin(pilot.heading) * speed, vy: -Math.cos(pilot.heading) * speed, life: 1.5, display });
      }
    }
  }

  private updateShots(time: number, delta: number): void {
    const remove: BattleShot[] = [];
    for (const shot of this.shots) {
      shot.life -= delta;
      shot.x = Phaser.Math.Wrap(shot.x + shot.vx * delta, 20, 940);
      shot.y = Phaser.Math.Wrap(shot.y + shot.vy * delta, 20, 520);
      shot.display.setPosition(shot.x, shot.y);
      const victim = this.pilots.find((pilot) => pilot.active && pilot.id !== shot.owner && time >= pilot.invulnerableUntil && Math.hypot(pilot.craft.x - shot.x, pilot.craft.y - shot.y) < 27);
      if (victim) {
        const attacker = this.pilots.find((pilot) => pilot.id === shot.owner);
        if (attacker) attacker.score += 1;
        victim.lives -= 1;
        victim.invulnerableUntil = time + 1500;
        this.cameras.main.shake(120, 0.006);
        if (this.mode === "royal" && victim.lives <= 0) {
          victim.active = false;
          victim.craft.setVisible(false);
        } else {
          victim.craft.setPosition(Phaser.Math.Between(120, 840), Phaser.Math.Between(100, 440));
        }
        this.updateScoreText();
        remove.push(shot);
      } else if (shot.life <= 0) {
        remove.push(shot);
      }
    }
    remove.forEach((shot) => {
      shot.display.destroy();
      this.shots.splice(this.shots.indexOf(shot), 1);
    });
  }

  private updateMatchState(): void {
    const remaining = this.mode === "time" ? Math.max(0, 90 - this.elapsed) : 0;
    this.timerText.setText(this.mode === "time" ? `TIME ${Math.ceil(remaining)}` : this.mode === "point" ? "FIRST TO 10" : "LAST PILOT FLYING");
    if (this.mode === "point" && this.pilots.some((pilot) => pilot.score >= 10)) this.finishMatch();
    if (this.mode === "royal" && this.pilots.filter((pilot) => pilot.active).length <= 1) this.finishMatch();
    if (this.mode === "time" && remaining <= 0) this.finishMatch();
  }

  private updateScoreText(): void {
    this.scoreText.setText(this.pilots.map((pilot) => `${pilot.name}  ${pilot.score}  ${this.mode === "royal" ? `LIVES ${Math.max(0, pilot.lives)}` : ""}`).join("     "));
  }

  private finishMatch(): void {
    if (this.matchOver) return;
    this.matchOver = true;
    const winner = [...this.pilots].sort((a, b) => (b.active ? 1 : 0) - (a.active ? 1 : 0) || b.score - a.score)[0];
    this.add.rectangle(480, 270, 560, 190, 0x03060c, 0.96).setStrokeStyle(1, winner.color);
    this.add.text(480, 232, `${winner.name} WINS`, { fontFamily: "monospace", fontSize: "34px", color: `#${winner.color.toString(16).padStart(6, "0")}`, letterSpacing: 4 }).setOrigin(0.5);
    const again = this.add.text(480, 302, "[ RETURN TO BATTLE SELECT ]", { fontFamily: "monospace", fontSize: "13px", color: "#ffffff" }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    again.on("pointerup", () => this.scene.restart());
  }
}
