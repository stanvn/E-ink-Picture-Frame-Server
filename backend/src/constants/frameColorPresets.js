'use strict';

const FRAME_COLOR_PRESETS = [
  {
    id: 'black-white',
    label: 'Black & White',
    colors: ['black', 'white']
  }
];

const DEFAULT_FRAME_COLOR_PRESET = FRAME_COLOR_PRESETS[0];

function findPresetByColors(colors) {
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

module.exports = {
  FRAME_COLOR_PRESETS,
  DEFAULT_FRAME_COLOR_PRESET,
  findPresetByColors
};
