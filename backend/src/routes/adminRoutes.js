import { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { requireAdmin } from '../middleware/authMiddleware.js';
import { loginRateLimiter } from '../middleware/rateLimiter.js';
import { getAdminMe, loginAdmin, logoutAdmin } from '../controllers/adminAuthController.js';
import {
  adminCreateCategory,
  adminCreateProduct,
  adminCreateProductImage,
  adminCreateVariant,
  adminDeleteProduct,
  adminDeleteProductImage,
  adminDeleteVariant,
  adminGetSettings,
  adminListCategories,
  adminListProductImages,
  adminListProducts,
  adminListVariants,
  adminUpdateCategory,
  adminUpdateProduct,
  adminUpdateProductImage,
  adminUpdateSettings,
  adminUpdateVariant,
} from '../controllers/adminCatalogController.js';
import {
  adminExportEnquiriesCsv,
  adminGetDashboard,
  adminGetEnquiryById,
  adminListCustomers,
  adminListEnquiries,
  adminUpdateEnquiryStatus,
} from '../controllers/adminEnquiryController.js';
import {
  adminCreateQuotation,
  adminDownloadQuotationPdf,
  adminGetQuotation,
  adminSendQuotationEmail,
  adminSendQuotationWhatsApp,
  adminUpdateQuotationResponse,
} from '../controllers/adminQuotationController.js';

const router = Router();

router.post('/login', loginRateLimiter, asyncHandler(loginAdmin));
router.post('/logout', asyncHandler(logoutAdmin));
router.get('/me', requireAdmin, asyncHandler(getAdminMe));

// Products
router.get('/products', requireAdmin, asyncHandler(adminListProducts));
router.post('/products', requireAdmin, asyncHandler(adminCreateProduct));
router.put('/products/:id', requireAdmin, asyncHandler(adminUpdateProduct));
router.delete('/products/:id', requireAdmin, asyncHandler(adminDeleteProduct));

// Variants & Inventory
router.get('/products/:productId/variants', requireAdmin, asyncHandler(adminListVariants));
router.post('/products/:productId/variants', requireAdmin, asyncHandler(adminCreateVariant));
router.put('/variants/:variantId', requireAdmin, asyncHandler(adminUpdateVariant));
router.delete('/variants/:variantId', requireAdmin, asyncHandler(adminDeleteVariant));

// Product Images
router.get('/products/:productId/images', requireAdmin, asyncHandler(adminListProductImages));
router.post('/products/:productId/images', requireAdmin, asyncHandler(adminCreateProductImage));
router.put('/images/:imageId', requireAdmin, asyncHandler(adminUpdateProductImage));
router.delete('/images/:imageId', requireAdmin, asyncHandler(adminDeleteProductImage));

// Categories
router.get('/categories', requireAdmin, asyncHandler(adminListCategories));
router.post('/categories', requireAdmin, asyncHandler(adminCreateCategory));
router.put('/categories/:id', requireAdmin, asyncHandler(adminUpdateCategory));

// Settings
router.get('/settings', requireAdmin, asyncHandler(adminGetSettings));
router.put('/settings', requireAdmin, asyncHandler(adminUpdateSettings));

// Dashboard, Enquiries, Customers & Reports
router.get('/dashboard', requireAdmin, asyncHandler(adminGetDashboard));
router.get('/enquiries', requireAdmin, asyncHandler(adminListEnquiries));
router.get('/enquiries/:id', requireAdmin, asyncHandler(adminGetEnquiryById));
router.patch('/enquiries/:id', requireAdmin, asyncHandler(adminUpdateEnquiryStatus));
router.post('/enquiries/:enquiryId/quotations', requireAdmin, asyncHandler(adminCreateQuotation));
router.get('/quotations/:id', requireAdmin, asyncHandler(adminGetQuotation));
router.get('/quotations/:id/pdf', requireAdmin, asyncHandler(adminDownloadQuotationPdf));
router.post('/quotations/:id/send-whatsapp', requireAdmin, asyncHandler(adminSendQuotationWhatsApp));
router.post('/quotations/:id/send-email', requireAdmin, asyncHandler(adminSendQuotationEmail));
router.patch('/quotations/:id/response', requireAdmin, asyncHandler(adminUpdateQuotationResponse));
router.get('/customers', requireAdmin, asyncHandler(adminListCustomers));
router.get('/reports/enquiries.csv', requireAdmin, asyncHandler(adminExportEnquiriesCsv));

export default router;
