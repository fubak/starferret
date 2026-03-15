import Phaser from "phaser";
import { CAMERA_LERP } from "../config/constants";

export class CameraDirector {
  constructor(private camera: Phaser.Cameras.Scene2D.Camera) {}

  follow(target: Phaser.GameObjects.Components.Transform) {
    this.camera.startFollow(target as Phaser.GameObjects.GameObject, true, CAMERA_LERP, CAMERA_LERP);
  }

  onPlayerHit() {
    this.camera.shake(80, 0.002);
  }

  onExplosion(intensity = 0.003) {
    this.camera.shake(120, intensity);
  }
}
