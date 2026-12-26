import { z } from 'zod';

export const enquiryItemSchema = z.object({
  productId: z.coerce.number().int().positive(),
  variantId: z.coerce.number().int().positive().optional(),
  size: z.string().trim().max(60).optional(),
  colour: z.string().trim().max(60).optional(),
  sleeveType: z.string().trim().max(60).optional(),
  fabricType: z.string().trim().max(60).optional(),
  quantity: z.coerce.number().int().min(1).max(100000),
});

export const createEnquirySchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(160),
  businessName: z.string().trim().max(180).optional().or(z.literal('')),
  phone: z
    .string()
    .trim()
    .min(7, 'Phone number is required')
    .max(30)
    .regex(/^[+\d\s()-]{7,30}$/, 'Enter a valid phone number'),
  email: z
    .string()
    .trim()
    .email('Enter a valid email address')
    .max(255)
    .optional()
    .or(z.literal('')),
  city: z.string().trim().max(120).optional().or(z.literal('')),
  customerMessage: z.string().trim().max(2000).optional().or(z.literal('')),
  enquiryType: z.enum(['standard', 'bulk']).optional().default('standard'),
  sessionId: z.string().trim().max(120).optional(),
  idempotencyKey: z.string().trim().min(8).max(120).optional(),
  items: z.array(enquiryItemSchema).min(1, 'At least one product item is required').max(100),
}).superRefine((data, ctx) => {
  if (data.enquiryType === 'bulk') {
    data.items.forEach((item, idx) => {
      if (item.quantity < 20) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['items', idx, 'quantity'],
          message: 'Bulk orders start from 20 units. Please enter a minimum quantity of 20.',
        });
      }
    });
  }
});

export function validateEnquiryPayload(payload) {
  return createEnquirySchema.safeParse(payload);
}
