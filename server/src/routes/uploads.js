import { Router } from 'express';
import { ROLES } from '@sofra/shared';
import { authenticate, requireRole } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import { AppError } from '../errors.js';

const r = Router();
r.post('/', authenticate, requireRole(ROLES.SELLER), (req, res, next) => {
  upload(req, res, (err) => {
    if (err) return next(err);
    if (!req.file) return next(new AppError(400, 'upload.invalid'));
    res.status(201).json({ url: `/uploads/${req.file.filename}` });
  });
});
export default r;
