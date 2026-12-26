import { Router } from 'express';
import mongoose from 'mongoose';
import { ROLES, BUSINESS_STATUS as B, BUSINESS_TRANSITIONS, canTransition, businessStatusSchema, LISTING_STATUS as L, ORDER_STATUS as O } from '@sofra/shared';
import { User, Business, Listing, Order, Report } from '../models.js';
import { wrap, conflict, notFound, forbidden } from '../errors.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { cancelListing } from '../services/orders.js';
import { notify } from '../services/notifier.js';

const r = Router();
r.use(authenticate, requireRole(ROLES.ADMIN));
const page = (req) => ({ limit: Math.min(Number(req.query.limit) || 50, 200), skip: Math.max(Number(req.query.skip) || 0, 0) });

r.get('/stats', wrap(async (_req, res) => {
  const since = new Date(Date.now() - 6 * 864e5); since.setHours(0, 0, 0, 0);
  const count = (M, field) => M.aggregate([{ $group: { _id: `$${field}`, n: { $sum: 1 } } }]).then((a) => Object.fromEntries(a.map((x) => [x._id, x.n])));
  const [users, businesses, listings, orders, money, daily, openReports] = await Promise.all([
    count(User, 'role'), count(Business, 'status'), count(Listing, 'status'), count(Order, 'status'),
    Order.aggregate([{ $match: { status: O.COMPLETED } }, { $group: { _id: null, revenue: { $sum: '$totalPrice' }, portions: { $sum: '$quantity' } } }]),
    Order.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, n: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    Report.countDocuments({ status: 'open' }),
  ]);
  res.json({ users, businesses, listings, orders, revenue: money[0]?.revenue || 0, portionsRescued: money[0]?.portions || 0, ordersPerDay: daily, openReports });
}));

r.get('/businesses', wrap(async (req, res) => {
  const f = req.query.status ? { status: String(req.query.status) } : {};
  res.json(await Business.find(f).sort({ createdAt: -1 }).limit(200).lean());
}));

r.patch('/businesses/:id/status', wrap(async (req, res) => {
  const { status, reason } = businessStatusSchema.parse(req.body);
  const b = await Business.findById(req.params.id);
  if (!b) throw notFound('business.not_found');
  if (!canTransition(BUSINESS_TRANSITIONS, b.status, status)) throw conflict('business.bad_transition');
  b.status = status; b.statusReason = reason; b.verifiedBy = req.user.id; b.verifiedAt = new Date();
  await b.save();
  if (status === B.SUSPENDED) {                       // withdraw live listings and cancel their orders
    for (const l of await Listing.find({ businessId: b._id, status: { $in: [L.LIVE, L.SOLD_OUT] } })) await cancelListing(req.user, l._id, 'business_suspended');
  }
  const staff = await User.findOne({ businessId: b._id }).lean();
  if (staff) notify(staff, 'business_status', { status, reason });
  res.json(b);
}));

r.get('/users', wrap(async (req, res) => {
  const f = req.query.role ? { role: String(req.query.role) } : {};
  res.json(await User.find(f).select('-passwordHash').sort({ createdAt: -1 }).limit(200).lean());
}));

r.patch('/users/:id', wrap(async (req, res) => {
  const isActive = req.body?.isActive;
  if (typeof isActive !== 'boolean') throw conflict('validation');
  if (req.params.id === req.user.id) throw forbidden('admin.self');
  const u = await User.findByIdAndUpdate(req.params.id, { isActive }, { new: true }).select('-passwordHash');
  if (!u) throw notFound();
  res.json(u);
}));

r.get('/listings', wrap(async (req, res) => {
  const f = req.query.status ? { status: String(req.query.status) } : {};
  res.json(await Listing.find(f).sort({ createdAt: -1 }).limit(200).populate('businessId', 'name nameAr').lean());
}));

r.get('/orders', wrap(async (req, res) => {
  const f = req.query.status ? { status: String(req.query.status) } : {};
  const { limit, skip } = page(req);
  res.json(await Order.find(f).sort({ createdAt: -1 }).skip(skip).limit(limit)
    .populate('listingId', 'title titleAr').populate('customerId', 'name email').populate('businessId', 'name nameAr').lean());
}));

r.get('/reports', wrap(async (req, res) => {
  const f = req.query.status ? { status: String(req.query.status) } : {};
  res.json(await Report.find(f).sort({ createdAt: -1 }).limit(200).populate('listingId', 'title titleAr status').populate('reporterId', 'name').lean());
}));
r.patch('/reports/:id', wrap(async (req, res) => {
  const rep = await Report.findByIdAndUpdate(req.params.id, { status: 'resolved', resolvedBy: req.user.id }, { new: true });
  if (!rep) throw notFound();
  res.json(rep);
}));
export default r;
