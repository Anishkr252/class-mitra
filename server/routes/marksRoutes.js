import { Router } from 'express';
import {
  getMarks,
  saveMarksBulk,
  togglePublishMarks,
} from '../controllers/marksController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.get('/', protect, getMarks);
router.post('/bulk', protect, authorize('professor'), saveMarksBulk);
router.put('/publish', protect, authorize('professor'), togglePublishMarks);

export default router;
