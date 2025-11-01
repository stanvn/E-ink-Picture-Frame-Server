import { RequestHandler } from 'express';
import * as frameService from '../services/frameService';
import { FrameCreatePayload, FrameUpdatePayload } from '../types/domain';

type FrameParams = { id: string };
type FrameNameParams = { name: string };

export const listFrames: RequestHandler = async (_req, res, next): Promise<void> => {
  try {
    const frames = await frameService.listFrames();
    res.json({ data: frames });
  } catch (error) {
    next(error);
  }
};

export const getFrame: RequestHandler<FrameParams> = async (req, res, next): Promise<void> => {
  try {
    const frame = await frameService.getFrameById(req.params.id);
    res.json({ data: frame });
  } catch (error) {
    next(error);
  }
};

export const createFrame: RequestHandler<unknown, unknown, FrameCreatePayload> = async (
  req,
  res,
  next
): Promise<void> => {
  try {
    const frame = await frameService.createFrame(req.body);
    res.status(201).json({ data: frame });
  } catch (error) {
    next(error);
  }
};

export const updateFrame: RequestHandler<FrameParams, unknown, FrameUpdatePayload> = async (
  req,
  res,
  next
): Promise<void> => {
  try {
    const frame = await frameService.updateFrame(req.params.id, req.body);
    res.json({ data: frame });
  } catch (error) {
    next(error);
  }
};

export const deleteFrame: RequestHandler<FrameParams> = async (req, res, next): Promise<void> => {
  try {
    await frameService.deleteFrame(req.params.id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};

export const getFramePhotoByName: RequestHandler<FrameNameParams> = async (
  req,
  res,
  next
): Promise<void> => {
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
};
