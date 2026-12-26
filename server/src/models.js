import mongoose from 'mongoose';
import {
  ROLES, BUSINESS_STATUS, LISTING_STATUS, ORDER_STATUS, PAYMENT_STATUS, PAYMENT_METHODS,
  ALLERGENS, DIET_TAGS, FOOD_TYPES, STORAGE, PACKAGING, BUSINESS_TYPES,
} from '@sofra/shared';

const { Schema } = mongoose;
const vals = (o) => Object.values(o);
const point = { type: { type: String, enum: ['Point'], default: 'Point' }, coordinates: { type: [Number], required: true } };

const userSchema = new Schema({
  role: { type: String, enum: vals(ROLES), default: ROLES.CUSTOMER },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  phone: String,
  passwordHash: { type: String, required: true },
  language: { type: String, enum: ['ar', 'en'], default: 'ar' },
  businessId: { type: Schema.Types.ObjectId, ref: 'Business' },
  isActive: { type: Boolean, default: true },
  noShowTimes: [Date],
}, { timestamps: true });

const businessSchema = new Schema({
  name: { type: String, required: true },
  nameAr: String,
  type: { type: String, enum: BUSINESS_TYPES, required: true },
  phone: String,
  status: { type: String, enum: vals(BUSINESS_STATUS), default: BUSINESS_STATUS.APPLIED, index: true },
  statusReason: String,
  licenseNumber: { type: String, required: true },
  registrationNumber: { type: String, required: true },
  documents: [String],
  branches: [{ name: String, address: String, location: point }],
  verifiedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  verifiedAt: Date,
}, { timestamps: true });

const listingSchema = new Schema({
  businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
  branchId: Schema.Types.ObjectId,
  location: point,
  title: { type: String, required: true }, titleAr: String,
  description: String, descriptionAr: String,
  photoUrl: String,
  priceOriginal: { type: Number, required: true },
  priceDiscounted: { type: Number, required: true },
  quantityTotal: { type: Number, required: true },
  quantityAvailable: { type: Number, required: true, min: 0 },
  maxPerCustomer: { type: Number, default: 3 },
  foodSafety: {
    ingredients: String,
    allergens: [{ type: String, enum: ALLERGENS }],
    noCommonAllergens: Boolean,
    dietTags: [{ type: String, enum: DIET_TAGS }],
    foodType: { type: String, enum: FOOD_TYPES },
    preparedAt: Date, useBy: Date,
    storage: { type: String, enum: STORAGE },
    reheating: String,
    packaging: { type: String, enum: PACKAGING },
    sellerDeclaration: { acceptedBy: Schema.Types.ObjectId, acceptedAt: Date },
  },
  pickupStart: Date, pickupEnd: Date,
  status: { type: String, enum: vals(LISTING_STATUS), default: LISTING_STATUS.DRAFT },
  cancelReason: String,
}, { timestamps: true });
listingSchema.index({ location: '2dsphere' });
listingSchema.index({ status: 1, pickupEnd: 1 });

const orderSchema = new Schema({
  checkoutId: { type: String, index: true },
  listingId: { type: Schema.Types.ObjectId, ref: 'Listing', required: true },
  customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true },
  quantity: { type: Number, required: true, min: 1 },
  unitPrice: Number,
  totalPrice: { type: Number, required: true },   // copied at purchase time
  contactPhone: String,
  note: String,
  paymentMethod: { type: String, enum: vals(PAYMENT_METHODS), default: PAYMENT_METHODS.CASH },
  paymentStatus: { type: String, enum: vals(PAYMENT_STATUS), default: PAYMENT_STATUS.UNPAID },
  pickupCode: { type: String, required: true },
  pickupStart: Date, pickupEnd: Date,           // copied so jobs need no join
  status: { type: String, enum: vals(ORDER_STATUS), default: ORDER_STATUS.PENDING },
  cancelReason: String,
  safetyAcknowledgedAt: Date,
  reminderSentAt: Date,
}, { timestamps: true });
orderSchema.index({ customerId: 1, createdAt: -1 });
orderSchema.index({ businessId: 1, status: 1 });
orderSchema.index({ status: 1, pickupEnd: 1 });
orderSchema.index({ listingId: 1, pickupCode: 1 }, { unique: true }); // 6-digit codes are unique per listing

const orderEventSchema = new Schema({
  orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
  from: String, to: String,
  actorId: Schema.Types.ObjectId, actorRole: String, reason: String,
  at: { type: Date, default: Date.now },
}, { versionKey: false });

const reportSchema = new Schema({
  listingId: { type: Schema.Types.ObjectId, ref: 'Listing', required: true },
  reporterId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  reason: { type: String, required: true },
  status: { type: String, enum: ['open', 'resolved'], default: 'open', index: true },
  resolvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

export const User = mongoose.model('User', userSchema);
export const Business = mongoose.model('Business', businessSchema);
export const Listing = mongoose.model('Listing', listingSchema);
export const Order = mongoose.model('Order', orderSchema);
export const OrderEvent = mongoose.model('OrderEvent', orderEventSchema);
export const Report = mongoose.model('Report', reportSchema);
