import Phaser from "phaser";

export interface MoveInput {
  x: number;
  y: number;
}

export class InputService {
  private keys: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd: Record<string, Phaser.Input.Keyboard.Key>;
  private extra: Record<string, Phaser.Input.Keyboard.Key>;
  private lastPointerX = 0;
  private pointerDeltaX = 0;

  constructor(private scene: Phaser.Scene) {
    this.keys = this.scene.input.keyboard.createCursorKeys();
    this.wasd = this.scene.input.keyboard.addKeys({
      W: Phaser.Input.Keyboard.KeyCodes.W,
      A: Phaser.Input.Keyboard.KeyCodes.A,
      S: Phaser.Input.Keyboard.KeyCodes.S,
      D: Phaser.Input.Keyboard.KeyCodes.D,
    }) as Record<string, Phaser.Input.Keyboard.Key>;
    this.extra = this.scene.input.keyboard.addKeys({
      SHIFT: Phaser.Input.Keyboard.KeyCodes.SHIFT,
      SPACE: Phaser.Input.Keyboard.KeyCodes.SPACE,
      E: Phaser.Input.Keyboard.KeyCodes.E,
      Q: Phaser.Input.Keyboard.KeyCodes.Q,
      ESC: Phaser.Input.Keyboard.KeyCodes.ESC,
      CTRL: Phaser.Input.Keyboard.KeyCodes.CTRL,
    }) as Record<string, Phaser.Input.Keyboard.Key>;
  }

  getMovement(): MoveInput {
    const up = this.keys.up.isDown || this.wasd.W.isDown;
    const down = this.keys.down.isDown || this.wasd.S.isDown;
    const left = this.keys.left.isDown || this.wasd.A.isDown;
    const right = this.keys.right.isDown || this.wasd.D.isDown;

    return {
      x: Number(right) - Number(left),
      y: Number(down) - Number(up),
    };
  }

  /** Returns the mouse pointer world-X position for direct ship tracking. */
  getPointerWorldX(): number {
    return this.scene.input.activePointer.worldX;
  }

  /** Returns true if the mouse has moved recently (used to decide mouse vs keyboard). */
  isMouseActive(): boolean {
    const pointer = this.scene.input.activePointer;
    const currentX = pointer.x;
    const delta = Math.abs(currentX - this.lastPointerX);
    this.lastPointerX = currentX;
    return delta > 1;
  }

  isPrimaryFiring(): boolean {
    return this.scene.input.activePointer.leftButtonDown();
  }

  isChargeHeld(): boolean {
    return this.scene.input.activePointer.rightButtonDown();
  }

  supportPressed(): boolean {
    return Phaser.Input.Keyboard.JustDown(this.extra.E);
  }

  cycleSupportPressed(): boolean {
    return Phaser.Input.Keyboard.JustDown(this.extra.Q);
  }

  isBoostHeld(): boolean {
    return this.extra.CTRL.isDown;
  }

  dodgePressed(): boolean {
    return Phaser.Input.Keyboard.JustDown(this.extra.SHIFT);
  }

  boostForwardPressed(): boolean {
    return Phaser.Input.Keyboard.JustDown(this.extra.SPACE);
  }

  pausePressed(): boolean {
    return Phaser.Input.Keyboard.JustDown(this.extra.ESC);
  }

  getPointer(): Phaser.Math.Vector2 {
    const pointer = this.scene.input.activePointer;
    return new Phaser.Math.Vector2(pointer.worldX, pointer.worldY);
  }
}
