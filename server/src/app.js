import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { AppError } from './errors.js';
import { errorHandler } from './middleware/error.js';
import { UPLOAD_DIR } from './middleware/upload.js';
import auth from './routes/auth.js';
import businesses from './routes/businesses.js';
import listings from './routes/listings.js';
import orders from './routes/orders.js';
import seller from './routes/seller.js';
import reports from './routes/reports.js';
import admin from './routes/admin.js';
import uploads from './routes/uploads.js';

export function createApp() {
  const app = express();
  const test = process.env.NODE_ENV === 'test';
  app.set('trust proxy', 1);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173', credentials: true }));
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d', index: false }));

  if (!test) {
    app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 60, standardHeaders: true, legacyHeaders: false }));
    app.use('/api/orders/checkout', rateLimit({ windowMs: 60 * 1000, limit: 20 }));
  }
  app.get('/api/health', (_req, res) => res.json({ ok: true }));
  app.use('/api/auth', auth);
  app.use('/api/businesses', businesses);
  app.use('/api/listings', listings);
  app.use('/api/orders', orders);
  app.use('/api/seller', seller);
  app.use('/api/reports', reports);
  app.use('/api/admin', admin);
  app.use('/api/uploads', uploads);
  app.use('/api', (_req, _res, next) => next(new AppError(404, 'not_found')));
  // One-server deployment: serve the built React app and fall back to index.html for client-side routes.
  const dist = path.resolve(process.env.CLIENT_DIST || '../client/dist');
  if (fs.existsSync(path.join(dist, 'index.html'))) {
    app.use(express.static(dist, { index: false, maxAge: '1h' }));
    app.get(/^\/(?!api\/|uploads\/).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));
  }
  app.use(errorHandler);
  return app;
}
