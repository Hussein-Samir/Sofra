import { ZodError } from 'zod';
import multer from 'multer';
import { AppError } from '../errors.js';

export function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) {
    return res.status(400).json({ error: 'validation', issues: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })) });
  }
  if (err instanceof AppError) return res.status(err.status).json({ error: err.code, message: err.message, ...(err.details && { details: err.details }) });
  if (err instanceof multer.MulterError) return res.status(400).json({ error: 'upload.invalid', message: err.message });
  if (err?.code === 11000) return res.status(409).json({ error: 'duplicate' });
  if (err?.name === 'CastError') return res.status(404).json({ error: 'not_found' });
  console.error(err);
  res.status(500).json({ error: 'internal' });
}
