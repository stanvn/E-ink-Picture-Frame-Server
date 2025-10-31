'use strict';

const frameService = require('../services/frameService');

async function listFrames(req, res, next) {
  try {
    const frames = await frameService.listFrames();
    res.json({ data: frames });
  } catch (error) {
    next(error);
  }
}

async function getFrame(req, res, next) {
  try {
    const frame = await frameService.getFrameById(req.params.id);
    res.json({ data: frame });
  } catch (error) {
    next(error);
  }
}

async function createFrame(req, res, next) {
  try {
    const frame = await frameService.createFrame(req.body);
    res.status(201).json({ data: frame });
  } catch (error) {
    next(error);
  }
}

async function updateFrame(req, res, next) {
  try {
    const frame = await frameService.updateFrame(req.params.id, req.body);
    res.json({ data: frame });
  } catch (error) {
    next(error);
  }
}

async function deleteFrame(req, res, next) {
  try {
    await frameService.deleteFrame(req.params.id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

async function getFramePhotoByName(req, res, next) {
  try {
    const photoPath = await frameService.getFramePhotoPathByName(req.params.name);
    res.sendFile(photoPath, (sendError) => {
      if (sendError) {
        next(sendError);
      }
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listFrames,
  getFrame,
  createFrame,
  updateFrame,
  deleteFrame,
  getFramePhotoByName
};
