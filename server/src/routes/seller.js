import { Router } from 'express';
import mongoose from 'mongoose';
import { ROLES, ORDER_STATUS as O } from '@sofra/shared';
import { Listing, Order } from '../models.js';
import { wrap, forbidden } from '../errors.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const r = Router();
r.use(authenticate, requireRole(ROLES.SELLER), (req, _res, next) => (req.user.businessId ? next() : next(forbidden('business.required'))));

r.get('/listings', wrap(async (req, res) => res.json(await Listing.find({ businessId: req.user.businessId }).sort({ createdAt: -1 }).limit(100).lean())));

r.get('/orders', wrap(async (req, res) => {
  const filter = { businessId: req.user.businessId };
  if (req.query.status) filter.status = String(req.query.status);
  res.json(await Order.find(filter).sort({ createdAt: -1 }).limit(200)
    .populate('listingId', 'title titleAr pickupStart pickupEnd').populate('customerId', 'name').lean());
}));

r.get('/stats', wrap(async (req, res) => {
  const biz = new mongoose.Types.ObjectId(req.user.businessId);
  const [orders, live] = await Promise.all([
    Order.aggregate([{ $match: { businessId: biz } }, { $group: { _id: '$status', count: { $sum: 1 }, revenue: { $sum: '$totalPrice' }, portions: { $sum: '$quantity' } } }]),
    Listing.countDocuments({ businessId: biz, status: 'live' }),
  ]);
  const by = Object.fromEntries(orders.map((o) => [o._id, o]));
  res.json({ liveListings: live, confirmed: by[O.CONFIRMED]?.count || 0, completed: by[O.COMPLETED]?.count || 0,
    noShows: by[O.NO_SHOW]?.count || 0, revenue: by[O.COMPLETED]?.revenue || 0, portionsRescued: by[O.COMPLETED]?.portions || 0 });
}));
export default r;
