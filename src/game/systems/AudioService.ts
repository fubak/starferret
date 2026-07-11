import Phaser from "phaser";

export class AudioService {
  private sound: Phaser.Sound.BaseSoundManager;
  private currentMusic: Phaser.Sound.BaseSound | null = null;

  private masterVolume = 1;
  private musicVolume = 1;
  private sfxVolume = 1;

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
    const vol = this.masterVolume * this.musicVolume;
    this.currentMusic.play({ loop, volume: vol });
  }

  playSfx(key: string, config?: Phaser.Types.Sound.SoundConfig) {
    if (!this.sound.get(key)) {
      return;
    }
    const baseVol = this.masterVolume * this.sfxVolume;
    const playVol = (config?.volume ?? 1) * baseVol;
    this.sound.play(key, { ...(config || {}), volume: playVol });
  }

  stopMusic() {
    this.currentMusic?.stop();
    this.currentMusic = null;
  }

  pauseMusic() {
    if (this.currentMusic && this.currentMusic.isPlaying) {
      this.currentMusic.pause();
    }
  }

  resumeMusic() {
    if (this.currentMusic && this.currentMusic.isPaused) {
      this.currentMusic.resume();
    }
  }

  // Volume controls (0-1), persisted via SaveService + UI
  setMasterVolume(volume: number) {
    this.masterVolume = Math.max(0, Math.min(1, volume));
    // Affect direct this.sound.play calls in menus etc. (Phaser sound manager master volume)
    (this.sound as any).volume = this.masterVolume;
    this.updateCurrentMusicVolume();
  }

  setMusicVolume(volume: number) {
    this.musicVolume = Math.max(0, Math.min(1, volume));
    this.updateCurrentMusicVolume();
  }

  setSfxVolume(volume: number) {
    this.sfxVolume = Math.max(0, Math.min(1, volume));
  }

  getMasterVolume() { return this.masterVolume; }
  getMusicVolume() { return this.musicVolume; }
  getSfxVolume() { return this.sfxVolume; }

  private updateCurrentMusicVolume() {
    if (this.currentMusic) {
      const vol = this.masterVolume * this.musicVolume;
      if (typeof (this.currentMusic as any).setVolume === "function") {
        (this.currentMusic as any).setVolume(vol);
      } else {
        (this.currentMusic as any).volume = vol;
      }
    }
  }
}
