import Phaser from "phaser";

export class AudioService {
  private sound: Phaser.Sound.BaseSoundManager;
  private currentMusic: Phaser.Sound.BaseSound | null = null;

  constructor(scene: Phaser.Scene) {
    this.sound = scene.sound;
  }

  playMusic(key: string, loop = true) {
    if (!this.sound.get(key)) {
      return;
    }
    if (this.currentMusic?.key === key) {
      return;
    }
    this.currentMusic?.stop();
    this.currentMusic = this.sound.add(key);
    this.currentMusic.play({ loop });
  }

  playSfx(key: string, config?: Phaser.Types.Sound.SoundConfig) {
    if (!this.sound.get(key)) {
      return;
    }
    this.sound.play(key, config);
  }

  stopMusic() {
    this.currentMusic?.stop();
    this.currentMusic = null;
  }
}
