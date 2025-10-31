'use strict';

const { paths } = require('../config');
const { readJsonFile, writeJsonFile } = require('../utils/jsonStore');

async function getAll() {
  return readJsonFile(paths.photosFile, []);
}

async function saveAll(photos) {
  await writeJsonFile(paths.photosFile, photos);
}

module.exports = {
  getAll,
  saveAll
};
