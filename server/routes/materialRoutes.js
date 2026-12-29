import { Router } from 'express';
import {
  getMaterials,
  createMaterial,
  updateMaterial,
  deleteMaterial,
} from '../controllers/materialController.js';
import { protect, authorize } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = Router();

router.get('/', protect, getMaterials);
router.post('/', protect, authorize('professor'), upload.single('file'), createMaterial);
router.put('/:id', protect, authorize('professor'), upload.single('file'), updateMaterial);
router.delete('/:id', protect, authorize('professor'), deleteMaterial);

export default router;
