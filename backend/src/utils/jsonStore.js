'use strict';

const fs = require('fs/promises');

async function readJsonFile(filePath, defaultValue = []) {
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    if (!raw.trim()) {
      return defaultValue;
    }
    return JSON.parse(raw);
  } catch (error) {
    if (error.code === 'ENOENT') {
      return defaultValue;
    }
    throw error;
  }
}

async function writeJsonFile(filePath, data) {
  const payload = JSON.stringify(data, null, 2);
  await fs.writeFile(filePath, `${payload}\n`, 'utf-8');
}

module.exports = {
  readJsonFile,
  writeJsonFile
};
