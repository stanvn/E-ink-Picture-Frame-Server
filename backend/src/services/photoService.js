'use strict';

const fs = require('fs/promises');
const path = require('path');
const { randomUUID } = require('crypto');
const sizeOf = require('image-size');
const { AppError } = require('../errors');
const photoRepository = require('../repositories/photoRepository');
const frameRepository = require('../repositories/frameRepository');
const { paths } = require('../config');
const { removeConvertedAsset } = require('./conversionService');

function withDerivedFields(photo) {
  return {
    ...photo,
    downloadUrl: `/api/photos/${photo.id}/original`
  };
}

async function listPhotos() {
  const photos = await photoRepository.getAll();
  return photos
    .slice()
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .map(withDerivedFields);
}

async function getPhotoById(id) {
  const photos = await photoRepository.getAll();
  const photo = photos.find((item) => item.id === id);
  if (!photo) {
    throw new AppError('Photo not found', 404);
  }
  return withDerivedFields(photo);
}

async function getRawPhotoById(id) {
  const photos = await photoRepository.getAll();
  const photo = photos.find((item) => item.id === id);
  if (!photo) {
    throw new AppError('Photo not found', 404);
  }
  return photo;
}

async function persistPhotos(photos) {
  await photoRepository.saveAll(photos);
}

function extractDimensions(filePath) {
  try {
    const dimensions = sizeOf(filePath);
    return {
      width: dimensions.width || null,
      height: dimensions.height || null
    };
  } catch (error) {
    return { width: null, height: null };
  }
}

async function createPhoto(file) {
  if (!file) {
    throw new AppError('Photo upload requires a file', 400);
  }

  const storedFilename = file.filename;
  const storedPath = path.join(paths.originalAssetsDir, storedFilename);

  const dimensions = extractDimensions(storedPath);
  const now = new Date().toISOString();

  const photo = {
    id: randomUUID(),
    originalFilename: file.originalname,
    storedFilename,
    mimeType: file.mimetype,
    size: file.size,
    width: dimensions.width,
    height: dimensions.height,
    createdAt: now,
    updatedAt: now
  };

  const photos = await photoRepository.getAll();
  photos.push(photo);
  await persistPhotos(photos);

  return withDerivedFields(photo);
}

async function deletePhoto(id) {
  const photos = await photoRepository.getAll();
  const index = photos.findIndex((item) => item.id === id);

  if (index === -1) {
    throw new AppError('Photo not found', 404);
  }

  const [photo] = photos.splice(index, 1);
  await persistPhotos(photos);

  const storedPath = path.join(paths.originalAssetsDir, photo.storedFilename);
  try {
    await fs.unlink(storedPath);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw error;
    }
  }

  await detachPhotoFromFrames(photo.id);
}

async function detachPhotoFromFrames(photoId) {
  const frames = await frameRepository.getAll();
  let mutated = false;

  for (const frame of frames) {
    if (frame.assignedPhotoId === photoId) {
      if (frame.convertedPhotoPath) {
        await removeConvertedAsset(frame.convertedPhotoPath);
      }
      frame.assignedPhotoId = null;
      frame.convertedPhotoPath = null;
      frame.updatedAt = new Date().toISOString();
      mutated = true;
    }
  }

  if (mutated) {
    await frameRepository.saveAll(frames);
  }
}

function resolveOriginalPath(photo) {
  return path.join(paths.originalAssetsDir, photo.storedFilename);
}

module.exports = {
  listPhotos,
  getPhotoById,
  getRawPhotoById,
  createPhoto,
  deletePhoto,
  resolveOriginalPath
};
