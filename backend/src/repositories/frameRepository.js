'use strict';

const { paths } = require('../config');
const { readJsonFile, writeJsonFile } = require('../utils/jsonStore');

async function getAll() {
  return readJsonFile(paths.framesFile, []);
}

async function saveAll(frames) {
  await writeJsonFile(paths.framesFile, frames);
}

module.exports = {
  getAll,
  saveAll
};
