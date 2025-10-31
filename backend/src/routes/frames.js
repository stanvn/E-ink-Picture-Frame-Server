'use strict';

const express = require('express');
const frameController = require('../controllers/frameController');
const { validateBody } = require('../middleware/validate');
const { createFrameSchema, updateFrameSchema } = require('../validation/frameSchemas');

const router = express.Router();

router.get('/', frameController.listFrames);
router.post('/', validateBody(createFrameSchema), frameController.createFrame);
router.get('/:id', frameController.getFrame);
router.put('/:id', validateBody(updateFrameSchema), frameController.updateFrame);
router.delete('/:id', frameController.deleteFrame);
router.get('/:name/photo', frameController.getFramePhotoByName);

module.exports = router;
