import { Router } from 'express';
import { AuthController } from '../controllers/authController';
import { authenticateFirebase } from '../middlewares/auth';

const router = Router();

// POST /api/auth/ensure-user - Ensure user exists in database
router.post('/ensure-user', authenticateFirebase, AuthController.ensureUserExists);

export default router;