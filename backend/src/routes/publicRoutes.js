import { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import {
  getCategoryBySlug,
  getHealth,
  getProductBySlugOrId,
  getPublicSettings,
  listCategories,
  listProducts,
} from '../controllers/publicController.js';
import { createEnquiry } from '../controllers/enquiryController.js';
import { enquiryRateLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.get('/health', asyncHandler(getHealth));
router.get('/categories', asyncHandler(listCategories));
router.get('/categories/:slug', asyncHandler(getCategoryBySlug));
router.get('/products', asyncHandler(listProducts));
router.get('/products/:slugOrId', asyncHandler(getProductBySlugOrId));
router.get('/settings', asyncHandler(getPublicSettings));
router.post('/enquiries', enquiryRateLimiter, asyncHandler(createEnquiry));

export default router;
