import { Router } from 'express';
import { ROLES, businessApplySchema, BUSINESS_STATUS } from '@sofra/shared';
import { Business, User } from '../models.js';
import { wrap, conflict, notFound } from '../errors.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const r = Router();
r.use(authenticate, requireRole(ROLES.SELLER));

r.post('/apply', wrap(async (req, res) => {
  const me = await User.findById(req.user.id);
  if (me.businessId) throw conflict('business.exists');
  const business = await Business.create(businessApplySchema.parse(req.body));
  me.businessId = business._id; await me.save();
  res.status(201).json(business);
}));

r.get('/mine', wrap(async (req, res) => {
  if (!req.user.businessId) throw notFound('business.not_found');
  res.json(await Business.findById(req.user.businessId));
}));

// Re-apply after a rejection with corrected details.
r.put('/mine', wrap(async (req, res) => {
  const b = await Business.findById(req.user.businessId);
  if (!b) throw notFound('business.not_found');
  if (b.status === BUSINESS_STATUS.VERIFIED || b.status === BUSINESS_STATUS.SUSPENDED) throw conflict('business.locked');
  Object.assign(b, businessApplySchema.parse(req.body), { status: BUSINESS_STATUS.APPLIED, statusReason: undefined });
  res.json(await b.save());
}));
export default r;
