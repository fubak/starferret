import { SCROLL_SPEED, PLAY_BAND_TOP_FRAC, PLAY_BAND_HEIGHT_FRAC, PLAY_MARGIN_X } from "../config/constants";

export interface ScrollContext {
  scrollY: number;
  scrollSpeed: number;
  playBandY: number;
  playMinX: number;
  playMaxX: number;
  progress: number; // simple distance-based progress for spawns/objectives
}

export class CameraDirector {
  private scrollY = 0;
  private readonly baseScrollSpeed: number;
  private readonly width: number;
  private readonly height: number;

  constructor(width = 960, height = 540, baseScrollSpeed = SCROLL_SPEED) {
    this.width = width;
    this.height = height;
    this.baseScrollSpeed = baseScrollSpeed;
  }

  get scrollSpeed(): number {
    return this.baseScrollSpeed;
  }

  update(delta: number, boostMultiplier = 1): ScrollContext {
    const effectiveSpeed = this.baseScrollSpeed * boostMultiplier;
    this.scrollY += (effectiveSpeed * delta) / 1000;

    const bandTop = this.height * PLAY_BAND_TOP_FRAC;
    const bandHeight = this.height * PLAY_BAND_HEIGHT_FRAC;
    const playBandY = bandTop + bandHeight / 2;

    const playMinX = PLAY_MARGIN_X;
    const playMaxX = this.width - PLAY_MARGIN_X;

    return {
      scrollY: this.scrollY,
      scrollSpeed: effectiveSpeed,
      playBandY,
      playMinX,
      playMaxX,
      progress: this.scrollY,
    };
  }

  getScrollY(): number {
    return this.scrollY;
  }

  reset() {
    this.scrollY = 0;
  }
}
