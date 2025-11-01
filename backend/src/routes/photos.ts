import { Router } from 'express';
import multer from 'multer';
import { randomUUID } from 'crypto';
import mime from 'mime-types';
import * as photoController from '../controllers/photoController';
import { paths } from '../config';

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, paths.originalAssetsDir);
  },
  filename: (_req, file, cb) => {
    const extension = mime.extension(file.mimetype) || 'bin';
    const filename = `${Date.now()}-${randomUUID()}.${extension}`;
    cb(null, filename);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 25 * 1024 * 1024
  }
});

const router = Router();

router.get('/', photoController.listPhotos);
router.post('/', upload.single('file'), photoController.uploadPhoto);
router.get('/:id', photoController.getPhoto);
router.delete('/:id', photoController.deletePhoto);
router.get('/:id/original', photoController.downloadOriginal);

export default router;
