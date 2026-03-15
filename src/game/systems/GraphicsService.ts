import { MAX_DPR, MIN_DPR } from "../config/constants";
import { GraphicsOptions, QualityTier, SaveData, UIScaleMode } from "../utils/types";

export const clampDpr = (value: number) => Math.min(MAX_DPR, Math.max(MIN_DPR, value || 1));

export const buildGraphicsOptions = (save: SaveData): GraphicsOptions => {
  const qualityTier: QualityTier = save.options.displayQuality ?? "high";
  const targetDpr = clampDpr(window.devicePixelRatio || 1);

  const tierConfig: Record<QualityTier, { maxLights: number; postFxEnabled: boolean }> = {
    high: { maxLights: 12, postFxEnabled: true },
    medium: { maxLights: 8, postFxEnabled: true },
    low: { maxLights: 4, postFxEnabled: false },
  };

  return {
    qualityTier,
    targetDpr,
    maxLights: tierConfig[qualityTier].maxLights,
    postFxEnabled: tierConfig[qualityTier].postFxEnabled && !save.options.motionReduction,
    uiScaleMode: (save.options.uiScale ?? "auto") as UIScaleMode,
    fullscreenPreferred: Boolean(save.options.fullscreenPreferred),
    motionReduction: Boolean(save.options.motionReduction),
  };
};

export const uiScaleFor = (width: number, mode: UIScaleMode): number => {
  if (mode === "compact") {
    return 0.9;
  }
  if (mode === "comfortable") {
    return 1.1;
  }
  if (width >= 3200) {
    return 1.2;
  }
  if (width >= 2560) {
    return 1.08;
  }
  if (width >= 1920) {
    return 1;
  }
  return 0.9;
};
