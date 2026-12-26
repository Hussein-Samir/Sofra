import { Router } from 'express';
import mongoose from 'mongoose';
import { ROLES, LISTING_STATUS as L, BUSINESS_STATUS, createListingSchema, nearbySchema } from '@sofra/shared';
import { Listing, Business } from '../models.js';
import { wrap, forbidden, notFound, badRequest } from '../errors.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { cancelListing } from '../services/orders.js';

const r = Router();
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Public: nearby live listings with distance, search, allergen filter and sorting.
r.get('/', wrap(async (req, res) => {
  const { lat, lng, radius, q, exclude, sort } = nearbySchema.parse(req.query);
  const query = { status: L.LIVE, quantityAvailable: { $gt: 0 }, pickupEnd: { $gt: new Date() } };
  if (q) { const rx = new RegExp(esc(q), 'i'); query.$or = [{ title: rx }, { titleAr: rx }]; }
  const ex = (exclude || '').split(',').filter(Boolean);
  if (ex.length) query['foodSafety.allergens'] = { $nin: ex };
  const pipeline = [
    { $geoNear: { near: { type: 'Point', coordinates: [lng, lat] }, distanceField: 'distance', maxDistance: radius, spherical: true, query } },
    { $lookup: { from: 'businesses', localField: 'businessId', foreignField: '_id', as: 'business', pipeline: [{ $project: { name: 1, nameAr: 1, type: 1, status: 1 } }] } },
    { $unwind: '$business' },
    { $match: { 'business.status': BUSINESS_STATUS.VERIFIED } },
  ];
  if (sort === 'price') pipeline.push({ $sort: { priceDiscounted: 1 } });
  if (sort === 'time') pipeline.push({ $sort: { pickupEnd: 1 } });
  pipeline.push({ $limit: 60 });
  res.json(await Listing.aggregate(pipeline));
}));

r.get('/:id', wrap(async (req, res) => {
  const l = await Listing.findById(req.params.id).lean();
  if (!l) throw notFound('listing.not_found');
  const b = await Business.findById(l.businessId).select('name nameAr type licenseNumber status phone branches').lean();
  const branch = b?.branches?.find((x) => String(x._id) === String(l.branchId)) || b?.branches?.[0];
  res.json({ ...l, business: b && { _id: b._id, name: b.name, nameAr: b.nameAr, type: b.type, licenseNumber: b.licenseNumber, status: b.status, phone: b.phone, address: branch?.address, branchName: branch?.name } });
}));

r.post('/', authenticate, requireRole(ROLES.SELLER), wrap(async (req, res) => {
  const input = createListingSchema.parse(req.body);          // enforces the food safety rules
  const business = req.user.businessId && (await Business.findById(req.user.businessId));
  if (!business) throw forbidden('business.required');
  if (business.status !== BUSINESS_STATUS.VERIFIED) throw forbidden('business.not_verified');
  const branch = input.branchId ? business.branches.id(input.branchId) : business.branches[0];
  if (!branch) throw badRequest('business.branch_missing');
  const listing = await Listing.create({
    ...input, businessId: business._id, branchId: branch._id, location: branch.location,
    quantityAvailable: input.quantityTotal,
    foodSafety: { ...input.foodSafety, sellerDeclaration: { acceptedBy: req.user.id, acceptedAt: new Date() } },
    status: L.LIVE,
  });
  res.status(201).json(listing);
}));

r.post('/:id/cancel', authenticate, requireRole(ROLES.SELLER, ROLES.ADMIN), wrap(async (req, res) =>
  res.json(await cancelListing(req.user, req.params.id, req.body?.reason || 'listing_cancelled'))));

export default r;
