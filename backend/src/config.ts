import path from 'path';
import dotenv from 'dotenv';

const backendRoot = path.resolve(__dirname, '..');
const projectRoot = path.resolve(backendRoot, '..');

dotenv.config({ path: path.join(backendRoot, '.env') });

export interface EnvConfig {
  port: number;
  baseUrl: string;
}

export interface PathsConfig {
  projectRoot: string;
  backendRoot: string;
  dataDir: string;
  framesFile: string;
  photosFile: string;
  assetsDir: string;
  originalAssetsDir: string;
  convertedAssetsDir: string;
}

export const env: EnvConfig = {
  port: Number(process.env.PORT || 4000),
  baseUrl: process.env.BASE_URL || ''
};

const dataDir = path.resolve(backendRoot, process.env.DATA_DIR || './data');
const assetsDir = path.resolve(backendRoot, process.env.ASSETS_DIR || '../assets');

export const paths: PathsConfig = {
  projectRoot,
  backendRoot,
  dataDir,
  framesFile: path.join(dataDir, 'frames.json'),
  photosFile: path.join(dataDir, 'photos.json'),
  assetsDir,
  originalAssetsDir: path.join(assetsDir, 'original'),
  convertedAssetsDir: path.join(assetsDir, 'converted')
};
