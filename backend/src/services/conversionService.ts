import fs from 'fs/promises';
import path from 'path';
import imagemagick from 'imagemagick';
import { paths } from '../config';
import { AppError } from '../errors';
import { findPresetByMode } from '../constants/frameColorPresets';
import { CropSettings, Frame, Photo, ScreenColorMode } from '../types/domain';

async function ensureDirectory(dirPath: string): Promise<void> {
  await fs.mkdir(dirPath, { recursive: true });
}

export function buildTargetRelativePath(frameId: string, photoId: string): string {
  return path.join('converted', `${frameId}-${photoId}.bmp`);
}

function isBlackAndWhiteFrame(frame: Frame): boolean {
  return frame.colorMode === ScreenColorMode.BlackAndWhite;
}

function getColorCount(frame: Frame): number | null {
  const preset = findPresetByMode(frame.colorMode);
  if (!preset || preset.colors.length === 0) {
    return null;
  }

  return Math.max(1, Math.min(preset.colors.length, 16));
}

async function convertWithImageMagick(
  sourcePath: string,
  targetPath: string,
  frame: Frame,
  cropSettings: CropSettings | null = null
): Promise<void> {
  const args: string[] = [sourcePath];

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

    const colorCount = getColorCount(frame);
    if (colorCount !== null) {
      args.push('-colors', String(colorCount));
    }
  }

  args.push(targetPath);

  await new Promise<void>((resolve, reject) => {
    imagemagick.convert(args, (error) => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });
}

async function copyConversion(sourcePath: string, targetPath: string): Promise<void> {
  await fs.copyFile(sourcePath, targetPath);
}

interface ConversionOptions {
  cropSettings?: CropSettings | null;
}

export async function convertPhotoForFrame(
  photo: Photo,
  frame: Frame,
  options: ConversionOptions = {}
): Promise<string> {
  if (!frame.resolution || !frame.resolution.width || !frame.resolution.height) {
    throw new AppError('Frame requires a valid resolution before assigning a photo', 400);
  }

  const sourcePath = path.join(paths.originalAssetsDir, photo.storedFilename);
  const targetRelative = buildTargetRelativePath(frame.id, photo.id);
  const targetPath = path.join(paths.assetsDir, targetRelative);

  await ensureDirectory(path.dirname(targetPath));

  const cropSettings = options.cropSettings ?? null;

  try {
    if (process.env.NODE_ENV === 'test' || process.env.SKIP_IMAGEMAGICK === '1') {
      await copyConversion(sourcePath, targetPath);
    } else {
      await convertWithImageMagick(sourcePath, targetPath, frame, cropSettings);
    }
  } catch (error) {
    const details = error instanceof Error ? { message: error.message } : undefined;
    throw new AppError('Failed to convert photo for frame', 500, details);
  }

  return targetRelative;
}

export async function removeConvertedAsset(relativePath: string | null): Promise<void> {
  if (!relativePath) {
    return;
  }

  const absolutePath = path.resolve(paths.assetsDir, relativePath);
  try {
    await fs.unlink(absolutePath);
  } catch (error) {
    const nodeError = error as NodeJS.ErrnoException;
    if (nodeError.code !== 'ENOENT') {
      throw error;
    }
  }
}
