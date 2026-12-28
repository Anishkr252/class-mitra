import { Router } from 'express';
import {
  getAttendanceSession,
  saveAttendance,
  getAttendanceSummary,
  exportAttendanceCsv,
} from '../controllers/attendanceController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.get('/session', protect, authorize('professor'), getAttendanceSession);
router.post('/session', protect, authorize('professor'), saveAttendance);
router.get('/summary', protect, getAttendanceSummary);
router.get('/export', protect, authorize('professor'), exportAttendanceCsv);

export default router;
