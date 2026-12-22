import { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { getRobotsTxt, getSitemapXml } from '../controllers/seoController.js';

const router = Router();

router.get('/robots.txt', getRobotsTxt);
router.get('/sitemap.xml', asyncHandler(getSitemapXml));

export default router;
