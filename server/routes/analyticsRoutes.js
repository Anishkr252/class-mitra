import { Router } from 'express';
import { getProfessorAnalytics, getStudentAnalytics } from '../controllers/analyticsController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.get('/professor', protect, authorize('professor'), getProfessorAnalytics);
router.get('/student', protect, authorize('student'), getStudentAnalytics);

export default router;
