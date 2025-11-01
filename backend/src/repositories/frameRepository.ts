import { paths } from '../config';
import { readJsonFile, writeJsonFile } from '../utils/jsonStore';
import { DEFAULT_FRAME_COLOR_MODE, findPresetByColors, findPresetByMode } from '../constants/frameColorPresets';
import { Frame, ScreenColorMode } from '../types/domain';

function deriveColorMode(value: unknown): ScreenColorMode {
  const presetFromMode = findPresetByMode(value);
  if (presetFromMode) {
    return presetFromMode.id;
  }

  const presetFromColors = findPresetByColors(value);
  if (presetFromColors) {
    return presetFromColors.id;
  }

  return DEFAULT_FRAME_COLOR_MODE;
}

function normalizeFrame(raw: Record<string, unknown>): Frame {
  const {
    id = '',
    name = '',
    description = null,
    resolution = { width: 0, height: 0 },
    assignedPhotoId = null,
    cropSettings = null,
    convertedPhotoPath = null,
    createdAt = new Date().toISOString(),
    updatedAt = new Date().toISOString(),
    ...rest
  } = raw;

  const record = rest as { colorMode?: unknown; supportedColors?: unknown };
  const colorMode = deriveColorMode(record.colorMode ?? record.supportedColors);

  return {
    id: String(id),
    name: typeof name === 'string' ? name : '',
    description: typeof description === 'string' ? description : null,
    resolution: {
      width: Number((resolution as Record<string, unknown>)?.width) || 0,
      height: Number((resolution as Record<string, unknown>)?.height) || 0
    },
    colorMode,
    assignedPhotoId: typeof assignedPhotoId === 'string' ? assignedPhotoId : null,
    cropSettings:
      cropSettings && typeof cropSettings === 'object'
        ? {
            x: Number((cropSettings as Record<string, unknown>).x) || 0,
            y: Number((cropSettings as Record<string, unknown>).y) || 0,
            width: Number((cropSettings as Record<string, unknown>).width) || 0,
            height: Number((cropSettings as Record<string, unknown>).height) || 0
          }
        : null,
    convertedPhotoPath: typeof convertedPhotoPath === 'string' ? convertedPhotoPath : null,
    createdAt: typeof createdAt === 'string' ? createdAt : new Date().toISOString(),
    updatedAt: typeof updatedAt === 'string' ? updatedAt : new Date().toISOString()
  };
}

export async function getAll(): Promise<Frame[]> {
  const rawFrames = await readJsonFile<unknown[]>(paths.framesFile, []);
  return rawFrames.map((frame) => normalizeFrame((frame ?? {}) as Record<string, unknown>));
}

export async function saveAll(frames: Frame[]): Promise<void> {
  await writeJsonFile(paths.framesFile, frames);
}
