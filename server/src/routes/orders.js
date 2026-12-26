import { Router } from 'express';
import { ROLES, checkoutSchema, completeOrderSchema, cancelSchema } from '@sofra/shared';
import { Order, OrderEvent } from '../models.js';
import { wrap, forbidden, notFound } from '../errors.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import * as svc from '../services/orders.js';

const r = Router();
r.use(authenticate);
const pop = (q) => q.populate('listingId', 'title titleAr photoUrl pickupStart pickupEnd').populate('businessId', 'name nameAr').lean();

r.post('/checkout', requireRole(ROLES.CUSTOMER), wrap(async (req, res) => {
  const body = checkoutSchema.parse(req.body);
  const orders = await svc.checkout({ customerId: req.user.id, ...body });
  res.status(201).json({ checkoutId: orders[0].checkoutId, orders });
}));

r.get('/mine', requireRole(ROLES.CUSTOMER), wrap(async (req, res) => {
  const filter = { customerId: req.user.id };
  if (req.query.checkoutId) filter.checkoutId = String(req.query.checkoutId);
  res.json(await pop(Order.find(filter).sort({ createdAt: -1 }).limit(100)));
}));

r.get('/:id', wrap(async (req, res) => {
  const o = await pop(Order.findById(req.params.id));
  if (!o) throw notFound('order.not_found');
  const id = (x) => String(x._id || x);
  const allowed = id(o.customerId) === req.user.id || (req.user.businessId && id(o.businessId) === req.user.businessId) || req.user.role === ROLES.ADMIN;
  if (!allowed) throw forbidden();
  const events = await OrderEvent.find({ orderId: o._id }).sort({ at: 1 }).lean();
  res.json({ ...o, events });
}));

r.post('/:id/cancel', requireRole(ROLES.CUSTOMER, ROLES.SELLER, ROLES.ADMIN), wrap(async (req, res) =>
  res.json(await svc.cancelOrder(req.user, req.params.id, cancelSchema.parse(req.body || {}).reason))));

r.post('/:id/complete', requireRole(ROLES.SELLER), wrap(async (req, res) =>
  res.json(await svc.completeOrder(req.user, req.params.id, completeOrderSchema.parse(req.body).pickupCode))));

export default r;
