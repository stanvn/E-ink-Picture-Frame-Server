'use strict';

const fs = require('fs/promises');
const path = require('path');
const { randomUUID } = require('crypto');
const sizeOf = require('image-size');
const { AppError } = require('../errors');
const frameRepository = require('../repositories/frameRepository');
const { paths } = require('../config');
const photoService = require('./photoService');
const {
  FRAME_COLOR_PRESETS,
  DEFAULT_FRAME_COLOR_PRESET,
  findPresetByColors
} = require('../constants/frameColorPresets');
const { convertPhotoForFrame, removeConvertedAsset, buildTargetRelativePath } = require('./conversionService');

function normalizeDescription(value) {
  if (value === undefined) {
    return undefined;
  }
  if (value === null) {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length ? trimmed : null;
}

function normalizeSupportedColors(values) {
  if (values === undefined) {
    return undefined;
  }

  if (!Array.isArray(values)) {
    throw new AppError('Supported colors must be provided as an array', 400);
  }

  const preset = findPresetByColors(values);

  if (!preset) {
    const supportedNames = FRAME_COLOR_PRESETS.map((item) => item.label).join(', ');
    throw new AppError(`Unsupported color palette. Choose one of: ${supportedNames}`, 400);
  }

  return [...preset.colors];
}

function sanitizeCropSettings(value) {
  if (value === undefined) {
    return undefined;
  }
  if (value === null) {
    return null;
  }
  if (typeof value !== 'object') {
    throw new AppError('Invalid crop settings payload', 400);
  }

  const { x, y, width, height } = value;
  const numbers = [x, y, width, height].every((num) => Number.isFinite(num));

  if (!numbers || width <= 0 || height <= 0 || x < 0 || y < 0) {
    throw new AppError('Invalid crop settings values', 400);
  }

  return {
    x: Math.round(x),
    y: Math.round(y),
    width: Math.round(width),
    height: Math.round(height)
  };
}

function applySanitizedValues(target, payload) {
  if (payload.name !== undefined) {
    target.name = payload.name.trim();
  }
  if (payload.description !== undefined) {
    target.description = normalizeDescription(payload.description);
  }
  if (payload.resolution !== undefined) {
    target.resolution = {
      width: payload.resolution.width,
      height: payload.resolution.height
    };
  }
  if (payload.supportedColors !== undefined) {
    target.supportedColors = normalizeSupportedColors(payload.supportedColors);
  }
  if (payload.assignedPhotoId !== undefined) {
    target.assignedPhotoId = payload.assignedPhotoId === null ? null : payload.assignedPhotoId;
  }
  if (payload.cropSettings !== undefined) {
    target.cropSettings = sanitizeCropSettings(payload.cropSettings);
  }
}

function withDerivedFields(frame) {
  const encodedName = encodeURIComponent(frame.name);
  return {
    ...frame,
    photoUrl: `/api/frames/${encodedName}/photo`,
    hasConvertedPhoto: Boolean(frame.convertedPhotoPath)
  };
}

async function listFrames() {
  const frames = await frameRepository.getAll();
  const ordered = frames
    .slice()
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  return ordered.map(withDerivedFields);
}

async function getFrameById(id) {
  const frames = await frameRepository.getAll();
  const frame = frames.find((item) => item.id === id);
  if (!frame) {
    throw new AppError('Frame not found', 404);
  }
  return withDerivedFields(frame);
}

async function createFrame(payload) {
  const frames = await frameRepository.getAll();

  const normalizedName = payload.name.trim().toLowerCase();
  const duplicate = frames.find((item) => item.name && item.name.trim().toLowerCase() === normalizedName);
  if (duplicate) {
    throw new AppError('Frame name must be unique', 400);
  }

  const now = new Date().toISOString();
  const frame = {
    id: randomUUID(),
    name: payload.name,
    description: null,
    resolution: payload.resolution,
  supportedColors: [...DEFAULT_FRAME_COLOR_PRESET.colors],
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

async function updateFrame(id, payload) {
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

  // Validate crop settings against photo bounds before any sync logic
  if (current.cropSettings && current.assignedPhotoId) {
    const photo = await photoService.getRawPhotoById(current.assignedPhotoId);
    let photoWidth;
    let photoHeight;

    try {
      const originalPath = photoService.resolveOriginalPath(photo);
      const dimensions = sizeOf(originalPath);
      photoWidth = Number.isFinite(dimensions.width) ? dimensions.width : null;
      photoHeight = Number.isFinite(dimensions.height) ? dimensions.height : null;
    } catch (error) {
      throw new AppError('Unable to determine photo dimensions for cropping', 400);
    }

    if (photoWidth === null || photoHeight === null) {
      throw new AppError('Unable to determine photo dimensions for cropping', 400);
    }

    const { x, y, width, height } = current.cropSettings;
    if (x + width > photoWidth || y + height > photoHeight) {
      throw new AppError('Crop area exceeds photo bounds', 400);
    }
  }

  const assignmentChanged = payload.assignedPhotoId !== undefined && payload.assignedPhotoId !== previousPhotoId;
  const cropChanged =
    payload.cropSettings !== undefined && JSON.stringify(previousCropSettings) !== JSON.stringify(current.cropSettings ?? null);
  const needsReconversion =
    current.assignedPhotoId !== null &&
    (assignmentChanged || cropChanged || payload.resolution !== undefined || payload.supportedColors !== undefined || !current.convertedPhotoPath);

  await syncConvertedPhoto(current, {
    assignmentChanged,
    previousConvertedPath,
    needsReconversion,
    cropChanged
  });

  frames[index] = current;
  await frameRepository.saveAll(frames);

  return withDerivedFields(current);
}

async function deleteFrame(id) {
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

function resolveConvertedPhotoPath(convertedPhotoPath) {
  if (!convertedPhotoPath) {
    return null;
  }
  if (path.isAbsolute(convertedPhotoPath)) {
    return convertedPhotoPath;
  }
  return path.resolve(paths.assetsDir, convertedPhotoPath);
}

async function getFramePhotoPathByName(name) {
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

async function syncConvertedPhoto(frame, options = {}) {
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
    let photoWidth;
    let photoHeight;

    try {
      const originalPath = photoService.resolveOriginalPath(photo);
      const dimensions = sizeOf(originalPath);
      photoWidth = Number.isFinite(dimensions.width) ? dimensions.width : null;
      photoHeight = Number.isFinite(dimensions.height) ? dimensions.height : null;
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

module.exports = {
  listFrames,
  getFrameById,
  createFrame,
  updateFrame,
  deleteFrame,
  getFramePhotoPathByName
};
