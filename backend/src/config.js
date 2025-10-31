'use strict';

const path = require('path');
const dotenv = require('dotenv');

const backendRoot = path.resolve(__dirname, '..');
const projectRoot = path.resolve(backendRoot, '..');

dotenv.config({ path: path.join(backendRoot, '.env') });

const env = {
  port: Number(process.env.PORT || 4000),
  baseUrl: process.env.BASE_URL || ''
};

const dataDir = path.resolve(backendRoot, process.env.DATA_DIR || './data');
const assetsDir = path.resolve(backendRoot, process.env.ASSETS_DIR || '../assets');

const paths = {
  projectRoot,
  backendRoot,
  dataDir,
  framesFile: path.join(dataDir, 'frames.json'),
  photosFile: path.join(dataDir, 'photos.json'),
  assetsDir,
  originalAssetsDir: path.join(assetsDir, 'original'),
  convertedAssetsDir: path.join(assetsDir, 'converted')
};

module.exports = {
  env,
  paths
};
