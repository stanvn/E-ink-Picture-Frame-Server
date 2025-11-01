import { ScreenColorMode } from '../types/domain';

export interface FrameColorPreset {
  id: ScreenColorMode;
  label: string;
  colors: string[];
}

export const FRAME_COLOR_PRESETS: FrameColorPreset[] = [
  {
    id: ScreenColorMode.BlackAndWhite,
    label: 'Black & White',
    colors: ['black', 'white']
  }
];

export const DEFAULT_FRAME_COLOR_MODE = ScreenColorMode.BlackAndWhite;

export function findPresetByMode(mode: unknown): FrameColorPreset | null {
  if (typeof mode !== 'string') {
    return null;
  }

  const normalized = mode.trim().toLowerCase();
  return FRAME_COLOR_PRESETS.find((preset) => preset.id === normalized) || null;
}

export function findPresetByColors(colors: unknown): FrameColorPreset | null {
  if (!Array.isArray(colors)) {
    return null;
  }

  const normalized = Array.from(
    new Set(
      colors
        .map((color) => (typeof color === 'string' ? color.trim().toLowerCase() : ''))
        .filter(Boolean)
    )
  );

  return (
    FRAME_COLOR_PRESETS.find(
      (preset) =>
        preset.colors.length === normalized.length &&
        preset.colors.every((color) => normalized.includes(color))
    ) || null
  );
}

