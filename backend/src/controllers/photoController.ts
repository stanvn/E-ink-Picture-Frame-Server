import { Request, Response, NextFunction, RequestHandler } from 'express';
import * as photoService from '../services/photoService';

type PhotoParams = { id: string };

export const listPhotos: RequestHandler = async (_req, res, next): Promise<void> => {
  try {
    const photos = await photoService.listPhotos();
    res.json({ data: photos });
  } catch (error) {
    next(error);
  }
};

export const getPhoto: RequestHandler<PhotoParams> = async (req, res, next): Promise<void> => {
  try {
    const photo = await photoService.getPhotoById(req.params.id);
    res.json({ data: photo });
  } catch (error) {
    next(error);
  }
};

export const uploadPhoto: RequestHandler = async (req, res, next): Promise<void> => {
  try {
    const photo = await photoService.createPhoto(req.file);
    res.status(201).json({ data: photo });
  } catch (error) {
    next(error);
  }
};

export const deletePhoto: RequestHandler<PhotoParams> = async (req, res, next): Promise<void> => {
  try {
    await photoService.deletePhoto(req.params.id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};

export const downloadOriginal: RequestHandler<PhotoParams> = async (req, res, next): Promise<void> => {
  try {
    const photo = await photoService.getRawPhotoById(req.params.id);
    const absolutePath = photoService.resolveOriginalPath(photo);
    res.sendFile(absolutePath, (sendError) => {
      if (sendError) {
        next(sendError);
      }
    });
  } catch (error) {
    next(error);
  }
};
