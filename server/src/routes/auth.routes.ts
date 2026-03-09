import { Router } from 'express';
import { AuthController } from '@/controllers/authController';
import { authenticateFirebase } from '@/middlewares/auth';

const router = Router();

// Ensure user exists in DB after OTP verification (auto-register)
router.post('/ensure-user', authenticateFirebase, AuthController.ensureUserExists);

// Update user profile (name, etc.)
router.put('/profile', authenticateFirebase, AuthController.updateProfile);

export default router;