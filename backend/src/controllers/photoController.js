'use strict';

const photoService = require('../services/photoService');

async function listPhotos(req, res, next) {
  try {
    const photos = await photoService.listPhotos();
    res.json({ data: photos });
  } catch (error) {
    next(error);
  }
}

async function getPhoto(req, res, next) {
  try {
    const photo = await photoService.getPhotoById(req.params.id);
    res.json({ data: photo });
  } catch (error) {
    next(error);
  }
}

async function uploadPhoto(req, res, next) {
  try {
    const photo = await photoService.createPhoto(req.file);
    res.status(201).json({ data: photo });
  } catch (error) {
    next(error);
  }
}

async function deletePhoto(req, res, next) {
  try {
    await photoService.deletePhoto(req.params.id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

async function downloadOriginal(req, res, next) {
  try {
    const photo = await photoService.getRawPhotoById(req.params.id);
    const absolutePath = photoService.resolveOriginalPath(photo);
    res.sendFile(absolutePath, (error) => {
      if (error) {
        next(error);
      }
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listPhotos,
  getPhoto,
  uploadPhoto,
  deletePhoto,
  downloadOriginal
};
