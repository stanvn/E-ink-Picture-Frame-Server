'use strict';

const fs = require('fs');
const path = require('path');
const { paths } = require('../config');

function ensureDirectory(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function ensureJsonFile(filePath, defaultContent) {
  if (!fs.existsSync(filePath)) {
    const dir = path.dirname(filePath);
    ensureDirectory(dir);
    fs.writeFileSync(filePath, defaultContent, 'utf-8');
  }
}

function ensureStorage() {
  ensureDirectory(paths.dataDir);
  ensureDirectory(paths.originalAssetsDir);
  ensureDirectory(paths.convertedAssetsDir);
  ensureJsonFile(paths.framesFile, '[]');
  ensureJsonFile(paths.photosFile, '[]');
}

module.exports = {
  ensureStorage
};
