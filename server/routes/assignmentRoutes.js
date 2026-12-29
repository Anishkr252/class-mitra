import { Router } from 'express';
import {
  getAssignments,
  createAssignment,
  deleteAssignment,
  getSubmissions,
  submitAssignment,
  gradeSubmission,
} from '../controllers/assignmentController.js';
import { protect, authorize } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = Router();

router.get('/', protect, getAssignments);
router.post('/', protect, authorize('professor'), upload.single('file'), createAssignment);
router.delete('/:id', protect, authorize('professor'), deleteAssignment);

router.get('/submissions', protect, getSubmissions);
router.post('/:id/submit', protect, authorize('student'), upload.single('file'), submitAssignment);
router.put('/submissions/:id/grade', protect, authorize('professor'), gradeSubmission);

export default router;
