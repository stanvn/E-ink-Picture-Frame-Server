import fs from 'fs';
import path from 'path';
import { paths } from '../config';

function ensureDirectory(dirPath: string): void {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function ensureJsonFile(filePath: string, defaultContent: string): void {
  if (!fs.existsSync(filePath)) {
    const dir = path.dirname(filePath);
    ensureDirectory(dir);
    fs.writeFileSync(filePath, defaultContent, 'utf-8');
  }
}

export function ensureStorage(): void {
  ensureDirectory(paths.dataDir);
  ensureDirectory(paths.originalAssetsDir);
  ensureDirectory(paths.convertedAssetsDir);
  ensureJsonFile(paths.framesFile, '[]');
  ensureJsonFile(paths.photosFile, '[]');
}
