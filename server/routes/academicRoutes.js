import { Router } from 'express';
import {
  getBatches,
  createBatch,
  deleteBatch,
  getSubjects,
  createSubject,
  deleteSubject,
  getStudents,
  addOrLinkStudent,
  deleteStudent,
  getProfessors,
} from '../controllers/academicController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.get('/batches', getBatches);
router.post('/batches', protect, authorize('professor'), createBatch);
router.delete('/batches/:id', protect, authorize('professor'), deleteBatch);

router.get('/subjects', protect, getSubjects);
router.post('/subjects', protect, authorize('professor'), createSubject);
router.delete('/subjects/:id', protect, authorize('professor'), deleteSubject);

router.get('/students', protect, authorize('professor'), getStudents);
router.post('/students', protect, authorize('professor'), addOrLinkStudent);
router.delete('/students/:id', protect, authorize('professor'), deleteStudent);
router.get('/professors', protect, getProfessors);

export default router;
