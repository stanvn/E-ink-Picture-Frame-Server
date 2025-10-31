'use strict';

const fs = require('fs/promises');
const path = require('path');
const imagemagick = require('imagemagick');
const { paths } = require('../config');
const { AppError } = require('../errors');

async function ensureDirectory(dirPath) {
  await fs.mkdir(dirPath, { recursive: true });
}

function buildTargetRelativePath(frameId, photoId) {
  return path.join('converted', `${frameId}-${photoId}.bmp`);
}

function isBlackAndWhiteFrame(frame) {
  if (!Array.isArray(frame.supportedColors)) {
    return false;
  }
  const normalized = frame.supportedColors.map((color) => (typeof color === 'string' ? color.toLowerCase() : ''));
  return normalized.length === 2 && normalized.includes('black') && normalized.includes('white');
}

async function convertWithImageMagick(sourcePath, targetPath, frame, cropSettings = null) {
  const args = [sourcePath];

  if (cropSettings) {
    const cropGeometry = `${cropSettings.width}x${cropSettings.height}+${cropSettings.x}+${cropSettings.y}`;
    args.push('-crop', cropGeometry, '+repage');
  }

  const resizeArgs = ['-resize', `${frame.resolution.width}x${frame.resolution.height}!`];
  const isBlackAndWhite = isBlackAndWhiteFrame(frame);

  const bmpArgs = ['-define', 'bmp:format=bmp3'];

  if (isBlackAndWhite) {
    args.push(
      '-colorspace',
      'Gray',
      ...resizeArgs,
      '-posterize',
      '2',
      '-dither',
      'FloydSteinberg',
      '-depth',
      '1',
      '-type',
      'Bilevel',
      ...bmpArgs
    );
  } else {
    args.push(...resizeArgs, '-type', 'TrueColor', ...bmpArgs);

    if (frame.supportedColors && frame.supportedColors.length > 0) {
      const colorCount = Math.max(1, Math.min(frame.supportedColors.length, 16));
      args.push('-colors', String(colorCount));
    }
  }

  args.push(targetPath);

  return new Promise((resolve, reject) => {
    imagemagick.convert(args, (error) => {
      if (error) {
        return reject(error);
      }
      resolve();
    });
  });
}

async function copyConversion(sourcePath, targetPath) {
  await fs.copyFile(sourcePath, targetPath);
}

async function convertPhotoForFrame(photo, frame, options = {}) {
  if (!frame.resolution || !frame.resolution.width || !frame.resolution.height) {
    throw new AppError('Frame requires a valid resolution before assigning a photo', 400);
  }

  const sourcePath = path.join(paths.originalAssetsDir, photo.storedFilename);
  const targetRelative = buildTargetRelativePath(frame.id, photo.id);
  const targetPath = path.join(paths.assetsDir, targetRelative);

  await ensureDirectory(path.dirname(targetPath));

  const cropSettings = options.cropSettings || null;

  try {
    if (process.env.NODE_ENV === 'test' || process.env.SKIP_IMAGEMAGICK === '1') {
      await copyConversion(sourcePath, targetPath);
    } else {
      await convertWithImageMagick(sourcePath, targetPath, frame, cropSettings);
    }
  } catch (error) {
    throw new AppError('Failed to convert photo for frame', 500, { message: error.message });
  }

  return targetRelative;
}

async function removeConvertedAsset(relativePath) {
  if (!relativePath) {
    return;
  }
  const absolutePath = path.resolve(paths.assetsDir, relativePath);
  try {
    await fs.unlink(absolutePath);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw error;
    }
  }
}

module.exports = {
  convertPhotoForFrame,
  removeConvertedAsset,
  buildTargetRelativePath
};
