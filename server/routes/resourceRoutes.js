import { Router } from 'express';
import {
  getSyllabus,
  createSyllabus,
  deleteSyllabus,
  getPyqs,
  createPyq,
  deletePyq,
} from '../controllers/resourceController.js';
import { protect, authorize } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = Router();

router.get('/syllabus', protect, getSyllabus);
router.post('/syllabus', protect, authorize('professor'), upload.single('file'), createSyllabus);
router.delete('/syllabus/:id', protect, authorize('professor'), deleteSyllabus);

router.get('/pyqs', protect, getPyqs);
router.post('/pyqs', protect, authorize('professor'), upload.single('file'), createPyq);
router.delete('/pyqs/:id', protect, authorize('professor'), deletePyq);

export default router;
