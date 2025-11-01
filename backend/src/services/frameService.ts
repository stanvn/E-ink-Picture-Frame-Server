import fs from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';
import sizeOf from 'image-size';
import { AppError } from '../errors';
import * as frameRepository from '../repositories/frameRepository';
import { paths } from '../config';
import * as photoService from './photoService';
import { FRAME_COLOR_PRESETS, DEFAULT_FRAME_COLOR_MODE, findPresetByMode } from '../constants/frameColorPresets';
import {
  convertPhotoForFrame,
  removeConvertedAsset,
  buildTargetRelativePath
} from './conversionService';
import {
  CropSettings,
  Frame,
  FrameCreatePayload,
  FrameDerived,
  FrameUpdatePayload,
  ScreenColorMode
} from '../types/domain';

function normalizeDescription(value: unknown): string | null {
  if (value === null) {
    return null;
  }

  if (typeof value !== 'string') {
    throw new AppError('Description must be a string', 400);
  }

  const trimmed = value.trim();
  return trimmed.length ? trimmed : null;
}

function normalizeColorMode(value: unknown): ScreenColorMode | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (typeof value !== 'string') {
    throw new AppError('Color mode must be provided as a string', 400);
  }

  const preset = findPresetByMode(value);
  if (!preset) {
    const supportedNames = FRAME_COLOR_PRESETS.map((item) => item.label).join(', ');
    throw new AppError(`Unsupported color mode. Choose one of: ${supportedNames}`, 400);
  }

  return preset.id;
}

function sanitizeCropSettings(value: unknown): CropSettings | null | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (value === null) {
    return null;
  }

  if (typeof value !== 'object' || value === null) {
    throw new AppError('Invalid crop settings payload', 400);
  }

  const { x, y, width, height } = value as Partial<CropSettings>;
  const numbers = [x, y, width, height].every((num) => typeof num === 'number' && Number.isFinite(num));

  if (!numbers || !width || !height || width <= 0 || height <= 0 || (x ?? -1) < 0 || (y ?? -1) < 0) {
    throw new AppError('Invalid crop settings values', 400);
  }

  return {
    x: Math.round(x!),
    y: Math.round(y!),
    width: Math.round(width),
    height: Math.round(height)
  };
}

function applySanitizedValues(target: Frame, payload: Partial<FrameCreatePayload>): void {
  if (payload.name !== undefined) {
    if (typeof payload.name !== 'string') {
      throw new AppError('Name must be a string', 400);
    }
    target.name = payload.name.trim();
  }

  if (payload.description !== undefined) {
    target.description = normalizeDescription(payload.description);
  }

  if (payload.resolution !== undefined) {
    const { width, height } = payload.resolution;
    target.resolution = { width, height };
  }

  if (payload.colorMode !== undefined) {
    const colorMode = normalizeColorMode(payload.colorMode);
    if (colorMode) {
      target.colorMode = colorMode;
    }
  }

  if (payload.assignedPhotoId !== undefined) {
    target.assignedPhotoId = payload.assignedPhotoId === null ? null : payload.assignedPhotoId;
  }

  if (payload.cropSettings !== undefined) {
    target.cropSettings = sanitizeCropSettings(payload.cropSettings) ?? null;
  }
}

function withDerivedFields(frame: Frame): FrameDerived {
  const encodedName = encodeURIComponent(frame.name);
  return {
    ...frame,
    photoUrl: `/api/frames/${encodedName}/photo`,
    hasConvertedPhoto: Boolean(frame.convertedPhotoPath)
  };
}

function parseDate(value: string | undefined): number {
  const timestamp = value ? new Date(value).getTime() : 0;
  return Number.isFinite(timestamp) ? timestamp : 0;
}

export async function listFrames(): Promise<FrameDerived[]> {
  const frames = await frameRepository.getAll();
  const ordered = frames.slice().sort((a, b) => parseDate(b.createdAt) - parseDate(a.createdAt));
  return ordered.map(withDerivedFields);
}

export async function getFrameById(id: string): Promise<FrameDerived> {
  const frames = await frameRepository.getAll();
  const frame = frames.find((item) => item.id === id);
  if (!frame) {
    throw new AppError('Frame not found', 404);
  }
  return withDerivedFields(frame);
}

export async function createFrame(payload: FrameCreatePayload): Promise<FrameDerived> {
  const frames = await frameRepository.getAll();

  if (typeof payload.name !== 'string') {
    throw new AppError('Frame name is required', 400);
  }

  const normalizedName = payload.name.trim().toLowerCase();
  const duplicate = frames.find((item) => item.name && item.name.trim().toLowerCase() === normalizedName);
  if (duplicate) {
    throw new AppError('Frame name must be unique', 400);
  }

  const now = new Date().toISOString();
  const frame: Frame = {
    id: randomUUID(),
    name: payload.name,
    description: null,
    resolution: payload.resolution,
    colorMode: DEFAULT_FRAME_COLOR_MODE,
    assignedPhotoId: payload.assignedPhotoId ?? null,
    cropSettings: null,
    convertedPhotoPath: null,
    createdAt: now,
    updatedAt: now
  };

  applySanitizedValues(frame, payload);

  await syncConvertedPhoto(frame, {
    assignmentChanged: Boolean(frame.assignedPhotoId),
    needsReconversion: Boolean(frame.assignedPhotoId)
  });

  frames.push(frame);
  await frameRepository.saveAll(frames);

  return withDerivedFields(frame);
}

export async function updateFrame(id: string, payload: FrameUpdatePayload): Promise<FrameDerived> {
  const frames = await frameRepository.getAll();
  const index = frames.findIndex((item) => item.id === id);

  if (index === -1) {
    throw new AppError('Frame not found', 404);
  }

  const current = frames[index];
  const previousPhotoId = current.assignedPhotoId;
  const previousConvertedPath = current.convertedPhotoPath;
  const previousCropSettings = current.cropSettings ? { ...current.cropSettings } : null;

  if (payload.name !== undefined) {
    if (typeof payload.name !== 'string') {
      throw new AppError('Name must be a string', 400);
    }
    const nextName = payload.name.trim().toLowerCase();
    const duplicate = frames.find(
      (item) => item.id !== current.id && item.name && item.name.trim().toLowerCase() === nextName
    );
    if (duplicate) {
      throw new AppError('Frame name must be unique', 400);
    }
  }

  applySanitizedValues(current, payload);
  current.updatedAt = new Date().toISOString();

  if (current.cropSettings && current.assignedPhotoId) {
    await assertCropWithinPhotoBounds(current.assignedPhotoId, current.cropSettings);
  }

  const assignmentChanged =
    payload.assignedPhotoId !== undefined && payload.assignedPhotoId !== previousPhotoId;

  const cropChanged =
    payload.cropSettings !== undefined &&
    JSON.stringify(previousCropSettings) !== JSON.stringify(current.cropSettings ?? null);

  const needsReconversion =
    current.assignedPhotoId !== null &&
    (assignmentChanged ||
      cropChanged ||
      payload.resolution !== undefined ||
  payload.colorMode !== undefined ||
      !current.convertedPhotoPath);

  await syncConvertedPhoto(current, {
    assignmentChanged,
    previousConvertedPath,
    needsReconversion
  });

  frames[index] = current;
  await frameRepository.saveAll(frames);

  return withDerivedFields(current);
}

export async function deleteFrame(id: string): Promise<void> {
  const frames = await frameRepository.getAll();
  const next = frames.filter((item) => item.id !== id);

  if (next.length === frames.length) {
    throw new AppError('Frame not found', 404);
  }

  const frame = frames.find((item) => item.id === id);
  if (frame && frame.convertedPhotoPath) {
    await removeConvertedAsset(frame.convertedPhotoPath);
  }

  await frameRepository.saveAll(next);
}

function resolveConvertedPhotoPath(convertedPhotoPath: string | null): string | null {
  if (!convertedPhotoPath) {
    return null;
  }
  if (path.isAbsolute(convertedPhotoPath)) {
    return convertedPhotoPath;
  }
  return path.resolve(paths.assetsDir, convertedPhotoPath);
}

export async function getFramePhotoPathByName(name: string): Promise<string> {
  const frames = await frameRepository.getAll();
  const normalized = name.trim().toLowerCase();
  const frame = frames.find((item) => item.name && item.name.trim().toLowerCase() === normalized);

  if (!frame) {
    throw new AppError('Frame not found', 404);
  }

  const absolutePath = resolveConvertedPhotoPath(frame.convertedPhotoPath);

  if (!absolutePath) {
    throw new AppError('Frame does not have a converted photo assigned', 404);
  }

  try {
    await fs.access(absolutePath);
  } catch (error) {
    throw new AppError('Converted photo not found on disk', 404);
  }

  return absolutePath;
}

interface SyncOptions {
  assignmentChanged?: boolean;
  previousConvertedPath?: string | null;
  needsReconversion?: boolean;
}

async function syncConvertedPhoto(frame: Frame, options: SyncOptions = {}): Promise<void> {
  const {
    assignmentChanged = false,
    previousConvertedPath = null,
    needsReconversion = false
  } = options;

  if (!frame.assignedPhotoId) {
    if (frame.convertedPhotoPath) {
      await removeConvertedAsset(frame.convertedPhotoPath);
      frame.convertedPhotoPath = null;
    }
    return;
  }

  const photo = await photoService.getRawPhotoById(frame.assignedPhotoId);
  const cropSettings = frame.cropSettings ? { ...frame.cropSettings } : null;

  if (cropSettings) {
    await assertCropWithinPhotoBounds(photo.id, cropSettings);
  }

  const expectedPath = buildTargetRelativePath(frame.id, frame.assignedPhotoId);

  if (!assignmentChanged && !needsReconversion && frame.convertedPhotoPath === expectedPath) {
    return;
  }

  const convertedRelative = await convertPhotoForFrame(photo, frame, { cropSettings });
  frame.convertedPhotoPath = convertedRelative;

  if (assignmentChanged && previousConvertedPath && previousConvertedPath !== convertedRelative) {
    await removeConvertedAsset(previousConvertedPath);
  }
}

async function assertCropWithinPhotoBounds(photoId: string, cropSettings: CropSettings): Promise<void> {
  const photo = await photoService.getRawPhotoById(photoId);
  const originalPath = photoService.resolveOriginalPath(photo);

  let photoWidth: number | null = null;
  let photoHeight: number | null = null;

  try {
    const dimensions = sizeOf(originalPath);
    photoWidth = typeof dimensions.width === 'number' ? dimensions.width : null;
    photoHeight = typeof dimensions.height === 'number' ? dimensions.height : null;
  } catch (error) {
    throw new AppError('Unable to determine photo dimensions for cropping', 400);
  }

  if (photoWidth === null || photoHeight === null) {
    throw new AppError('Unable to determine photo dimensions for cropping', 400);
  }

  const { x, y, width, height } = cropSettings;
  if (x + width > photoWidth || y + height > photoHeight) {
    throw new AppError('Crop area exceeds photo bounds', 400);
  }
}
