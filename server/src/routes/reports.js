import { Router } from 'express';
import { reportSchema } from '@sofra/shared';
import { Report, Listing } from '../models.js';
import { wrap, notFound } from '../errors.js';
import { authenticate } from '../middleware/auth.js';

const r = Router();
r.post('/', authenticate, wrap(async (req, res) => {
  const { listingId, reason } = reportSchema.parse(req.body);
  if (!(await Listing.exists({ _id: listingId }))) throw notFound('listing.not_found');
  res.status(201).json(await Report.create({ listingId, reason, reporterId: req.user.id }));
}));
export default r;
