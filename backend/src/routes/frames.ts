import { Router } from 'express';
import {
  listFrames,
  createFrame,
  getFrame,
  updateFrame,
  deleteFrame,
  getFramePhotoByName
} from '../controllers/frameController';
import { validateBody } from '../middleware/validate';
import { createFrameSchema, updateFrameSchema } from '../validation/frameSchemas';

const router = Router();

router.get('/', listFrames);
router.post('/', validateBody(createFrameSchema), createFrame);
router.get('/:id', getFrame);
router.put('/:id', validateBody(updateFrameSchema), updateFrame);
router.delete('/:id', deleteFrame);
router.get('/:name/photo', getFramePhotoByName);

export default router;
