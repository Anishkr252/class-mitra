import { Router } from 'express';
import {
  getAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
} from '../controllers/announcementController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.get('/', protect, getAnnouncements);
router.post('/', protect, authorize('professor'), createAnnouncement);
router.put('/:id', protect, authorize('professor'), updateAnnouncement);
router.delete('/:id', protect, authorize('professor'), deleteAnnouncement);

export default router;
