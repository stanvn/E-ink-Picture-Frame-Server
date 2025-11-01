export const COLOR_MODE_OPTIONS = [
  {
    id: 'black-white',
    label: 'Black & White'
  }
];

export const DEFAULT_COLOR_MODE = COLOR_MODE_OPTIONS[0].id;

export function getColorModeLabel(mode) {
  const normalized = typeof mode === 'string' ? mode.trim().toLowerCase() : '';
  const match = COLOR_MODE_OPTIONS.find((option) => option.id === normalized);
  return match ? match.label : 'Not specified';
}
