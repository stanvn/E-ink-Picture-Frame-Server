'use strict';

const express = require('express');
const multer = require('multer');
const { randomUUID } = require('crypto');
const mime = require('mime-types');
const photoController = require('../controllers/photoController');
const { paths } = require('../config');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, paths.originalAssetsDir);
  },
  filename: (req, file, cb) => {
    const extension = mime.extension(file.mimetype) || 'bin';
    const filename = `${Date.now()}-${randomUUID()}.${extension}`;
    cb(null, filename);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 25 * 1024 * 1024 // 25MB limit
  }
});

const router = express.Router();

router.get('/', photoController.listPhotos);
router.post('/', upload.single('file'), photoController.uploadPhoto);
router.get('/:id', photoController.getPhoto);
router.delete('/:id', photoController.deletePhoto);
router.get('/:id/original', photoController.downloadOriginal);

module.exports = router;
