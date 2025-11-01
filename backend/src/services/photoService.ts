import fs from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';
import sizeOf from 'image-size';
import { AppError } from '../errors';
import * as photoRepository from '../repositories/photoRepository';
import * as frameRepository from '../repositories/frameRepository';
import { paths } from '../config';
import { removeConvertedAsset } from './conversionService';
import { Photo, PhotoDerived } from '../types/domain';

function withDerivedFields(photo: Photo): PhotoDerived {
  return {
    ...photo,
    downloadUrl: `/api/photos/${photo.id}/original`
  };
}

export async function listPhotos(): Promise<PhotoDerived[]> {
  const photos = await photoRepository.getAll();
  return photos
    .slice()
    .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
    .map(withDerivedFields);
}

export async function getPhotoById(id: string): Promise<PhotoDerived> {
  const photos = await photoRepository.getAll();
  const photo = photos.find((item) => item.id === id);
  if (!photo) {
    throw new AppError('Photo not found', 404);
  }
  return withDerivedFields(photo);
}

export async function getRawPhotoById(id: string): Promise<Photo> {
  const photos = await photoRepository.getAll();
  const photo = photos.find((item) => item.id === id);
  if (!photo) {
    throw new AppError('Photo not found', 404);
  }
  return photo;
}

async function persistPhotos(photos: Photo[]): Promise<void> {
  await photoRepository.saveAll(photos);
}

interface Dimensions {
  width: number | null;
  height: number | null;
}

function extractDimensions(filePath: string): Dimensions {
  try {
  const dimensions = sizeOf(filePath);
    return {
      width: typeof dimensions.width === 'number' ? dimensions.width : null,
      height: typeof dimensions.height === 'number' ? dimensions.height : null
    };
  } catch (error) {
    return { width: null, height: null };
  }
}

export async function createPhoto(file: Express.Multer.File | undefined): Promise<PhotoDerived> {
  if (!file) {
    throw new AppError('Photo upload requires a file', 400);
  }

  const storedFilename = file.filename;
  const storedPath = path.join(paths.originalAssetsDir, storedFilename);

  const dimensions = extractDimensions(storedPath);
  const now = new Date().toISOString();

  const photo: Photo = {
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

export async function deletePhoto(id: string): Promise<void> {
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
    const nodeError = error as NodeJS.ErrnoException;
    if (nodeError.code !== 'ENOENT') {
      throw error;
    }
  }

  await detachPhotoFromFrames(photo.id);
}

async function detachPhotoFromFrames(photoId: string): Promise<void> {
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

export function resolveOriginalPath(photo: Photo): string {
  return path.join(paths.originalAssetsDir, photo.storedFilename);
}
