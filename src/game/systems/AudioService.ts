import { SaveService } from "./SaveService";

export class AudioService {
  private muted = false;

  constructor(private saveService: SaveService) {}

  playMusic(_key: string) {
    // Stubbed runtime hook for future authored audio clips.
  }

  playSfx(_key: string) {
    // Stubbed runtime hook for future authored audio clips.
  }

  applySavedOptions() {
    const save = this.saveService.load();
    this.muted = save.options.masterVolume <= 0;
  }

  setMasterVolume(value: number) {
    this.saveService.setOption("masterVolume", value);
    this.muted = value <= 0;
  }

  setMusicVolume(value: number) {
    this.saveService.setOption("musicVolume", value);
  }

  setSfxVolume(value: number) {
    this.saveService.setOption("sfxVolume", value);
  }

  isMuted() {
    return this.muted;
  }
}
