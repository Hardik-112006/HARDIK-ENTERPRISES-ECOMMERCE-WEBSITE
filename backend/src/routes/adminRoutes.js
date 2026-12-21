import { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { requireAdmin } from '../middleware/authMiddleware.js';
import { loginRateLimiter } from '../middleware/rateLimiter.js';
import { getAdminMe, loginAdmin, logoutAdmin } from '../controllers/adminAuthController.js';

const router = Router();

router.post('/login', loginRateLimiter, asyncHandler(loginAdmin));
router.post('/logout', asyncHandler(logoutAdmin));
router.get('/me', requireAdmin, asyncHandler(getAdminMe));

export default router;
