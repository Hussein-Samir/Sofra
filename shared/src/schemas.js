import { z } from 'zod';
import {
  ALLERGENS, DIET_TAGS, FOOD_TYPES, STORAGE, PACKAGING, BUSINESS_TYPES, MIN_DISCOUNT, SAFETY_LIMITS,
  DEFAULT_MAX_PER_CUSTOMER, MAX_CART_ITEMS,
} from './config.js';
import { BUSINESS_STATUS } from './statuses.js';

// Error messages are translation KEYS (err.*). The client shows them in Arabic or English.
const HOUR = 3600 * 1000;
const phone = z.string().trim().regex(/^\+?[0-9]{8,15}$/, 'err.phone_invalid');
const photo = z.string().min(1, 'err.photo_required').refine((s) => s.startsWith('/uploads/') || s.startsWith('https://'), 'err.photo_required');

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'err.name_short').max(60),
  email: z.string().trim().toLowerCase().email('err.email_invalid'),
  password: z.string().min(8, 'err.password_short').max(100),
  phone: phone.optional().or(z.literal('')),
  language: z.enum(['ar', 'en']).default('ar'),
  role: z.enum(['customer', 'seller_staff']).default('customer'), // admins are never self-registered
});
export const loginSchema = z.object({ email: z.string().trim().toLowerCase().email('err.email_invalid'), password: z.string().min(1, 'err.password_short') });
export const profileSchema = z.object({
  name: z.string().trim().min(2, 'err.name_short').max(60).optional(),
  phone: phone.optional().or(z.literal('')),
  language: z.enum(['ar', 'en']).optional(),
});
export const changePasswordSchema = z.object({ currentPassword: z.string().min(1), newPassword: z.string().min(8, 'err.password_short').max(100) });

export const businessApplySchema = z.object({
  name: z.string().trim().min(2, 'err.name_short'),
  nameAr: z.string().trim().optional(),
  type: z.enum(BUSINESS_TYPES),
  phone,
  licenseNumber: z.string().trim().min(3, 'err.license_required'),
  registrationNumber: z.string().trim().min(3, 'err.registration_required'),
  documents: z.array(z.string()).max(5).default([]),
  branches: z.array(z.object({
    name: z.string().trim().min(1), address: z.string().trim().min(3, 'err.address_required'),
    location: z.object({ type: z.literal('Point').default('Point'), coordinates: z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]) }),
  })).min(1, 'err.branch_required'),
});
export const businessStatusSchema = z.object({
  status: z.enum([BUSINESS_STATUS.VERIFIED, BUSINESS_STATUS.REJECTED, BUSINESS_STATUS.SUSPENDED]),
  reason: z.string().trim().max(300).optional(),
});

export const foodSafetySchema = z.object({
  ingredients: z.string().trim().min(2, 'err.ingredients_required'),
  allergens: z.array(z.enum(ALLERGENS)).default([]),
  noCommonAllergens: z.boolean().default(false),
  dietTags: z.array(z.enum(DIET_TAGS)).default([]),
  foodType: z.enum(FOOD_TYPES),
  preparedAt: z.coerce.date(),
  useBy: z.coerce.date(),
  storage: z.enum(STORAGE),
  reheating: z.string().trim().optional(),
  packaging: z.enum(PACKAGING),
  sellerDeclaration: z.literal(true, { errorMap: () => ({ message: 'err.declaration_required' }) }),
});

export const createListingSchema = z.object({
  branchId: z.string().optional(),
  title: z.string().trim().min(2, 'err.title_short').max(80),
  titleAr: z.string().trim().max(80).optional(),
  description: z.string().trim().max(500).default(''),
  descriptionAr: z.string().trim().max(500).optional(),
  photoUrl: photo,
  priceOriginal: z.number().int().positive(),       // piasters
  priceDiscounted: z.number().int().positive(),
  quantityTotal: z.number().int().min(1).max(500),
  maxPerCustomer: z.number().int().min(1).max(10).default(DEFAULT_MAX_PER_CUSTOMER),
  pickupStart: z.coerce.date(),
  pickupEnd: z.coerce.date(),
  foodSafety: foodSafetySchema,
}).superRefine((v, ctx) => {
  const add = (path, message) => ctx.addIssue({ code: 'custom', path, message });
  const now = Date.now();
  const fs = v.foodSafety;
  if (v.priceDiscounted > v.priceOriginal * (1 - MIN_DISCOUNT)) add(['priceDiscounted'], 'err.discount_min');
  if (v.pickupEnd <= v.pickupStart) add(['pickupEnd'], 'err.pickup_order');
  if (v.pickupEnd.getTime() <= now) add(['pickupEnd'], 'err.pickup_past');
  const hasAllergens = fs.allergens.length > 0;
  if (!hasAllergens && !fs.noCommonAllergens) add(['foodSafety', 'allergens'], 'err.allergens_required');
  if (hasAllergens && fs.noCommonAllergens) add(['foodSafety', 'noCommonAllergens'], 'err.allergens_conflict');
  const limit = SAFETY_LIMITS[fs.foodType];
  if (fs.preparedAt.getTime() > now) add(['foodSafety', 'preparedAt'], 'err.prepared_future');
  if (fs.useBy <= fs.preparedAt) add(['foodSafety', 'useBy'], 'err.useby_after_prepared');
  if (limit) {
    if ((fs.useBy - fs.preparedAt) / HOUR > limit.maxUseByHours) add(['foodSafety', 'useBy'], 'err.useby_too_long');
    if ((now - fs.preparedAt.getTime()) / HOUR > limit.maxListAfterPrepHours) add(['foodSafety', 'preparedAt'], 'err.too_long_since_prep');
    if (limit.needsReheatingNote && !fs.reheating) add(['foodSafety', 'reheating'], 'err.reheating_required');
  }
  if (fs.useBy < v.pickupEnd) add(['foodSafety', 'useBy'], 'err.useby_before_pickup_end');
});

export const checkoutSchema = z.object({
  items: z.array(z.object({ listingId: z.string().min(1), quantity: z.number().int().min(1).max(10) })).min(1, 'err.cart_empty').max(MAX_CART_ITEMS),
  phone,
  note: z.string().trim().max(200).optional(),
  paymentMethod: z.enum(['cash_on_pickup']).default('cash_on_pickup'),
  safetyAcknowledged: z.literal(true, { errorMap: () => ({ message: 'err.ack_required' }) }),
});
export const completeOrderSchema = z.object({ pickupCode: z.string().regex(/^\d{6}$/, 'err.code_invalid') });
export const cancelSchema = z.object({ reason: z.string().trim().max(200).optional() });
export const reportSchema = z.object({ listingId: z.string().min(1), reason: z.string().trim().min(5, 'err.reason_short').max(500) });
export const nearbySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radius: z.coerce.number().min(100).max(50000).default(5000),
  q: z.string().trim().max(60).optional(),
  exclude: z.string().optional(), // comma separated allergens to avoid
  sort: z.enum(['distance', 'price', 'time']).default('distance'),
});
