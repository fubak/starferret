import Phaser from "phaser";

export interface MoveInput {
  x: number;
  y: number;
}

export class InputService {
  private keys: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd: Record<string, Phaser.Input.Keyboard.Key>;

  constructor(private scene: Phaser.Scene) {
    this.keys = this.scene.input.keyboard!.createCursorKeys();
    this.wasd = this.scene.input.keyboard!.addKeys({
      W: Phaser.Input.Keyboard.KeyCodes.W,
      A: Phaser.Input.Keyboard.KeyCodes.A,
      S: Phaser.Input.Keyboard.KeyCodes.S,
      D: Phaser.Input.Keyboard.KeyCodes.D,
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

  isFiring(): boolean {
    return this.scene.input.activePointer.isDown;
  }

  private readonly pointerVec = new Phaser.Math.Vector2();

  getPointer(): Phaser.Math.Vector2 {
    const pointer = this.scene.input.activePointer;
    return this.pointerVec.set(pointer.worldX, pointer.worldY);
  }
}
