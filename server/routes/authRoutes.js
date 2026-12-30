import { Router } from 'express';
import {
  register,
  login,
  googleAuth,
  completeGoogleOnboarding,
  getMe,
  updateProfile,
  sendResetOtp,
  verifyResetOtp,
  resetPasswordWithOtp,
}
  from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.post('/google', googleAuth);
router.post('/google/onboarding', protect, completeGoogleOnboarding);
router.post('/forgot-password/send-otp', sendResetOtp);
router.post('/forgot-password/verify-otp', verifyResetOtp);
router.post('/forgot-password/reset', resetPasswordWithOtp);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);

export default router;
