import { Router } from 'express';
import {
  getBatches,
  createBatch,
  getSubjects,
  createSubject,
  deleteSubject,
  getStudents,
  getProfessors,
} from '../controllers/academicController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.get('/batches', getBatches);
router.post('/batches', protect, authorize('professor'), createBatch);

router.get('/subjects', protect, getSubjects);
router.post('/subjects', protect, authorize('professor'), createSubject);
router.delete('/subjects/:id', protect, authorize('professor'), deleteSubject);

router.get('/students', protect, authorize('professor'), getStudents);
router.get('/professors', protect, getProfessors);

export default router;
