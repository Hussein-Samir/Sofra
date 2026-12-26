import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { registerSchema, loginSchema, profileSchema, changePasswordSchema } from '@sofra/shared';
import { User, Business } from '../models.js';
import { wrap, AppError, unauthorized, forbidden, notFound } from '../errors.js';
import { authenticate, signToken, COOKIE, cookieOptions } from '../middleware/auth.js';

const r = Router();
const publicUser = async (u) => ({
  id: u._id, name: u.name, email: u.email, phone: u.phone, role: u.role, language: u.language, businessId: u.businessId || null,
  businessStatus: u.businessId ? (await Business.findById(u.businessId).select('status').lean())?.status : null,
});

r.post('/register', wrap(async (req, res) => {
  const body = registerSchema.parse(req.body);
  if (await User.exists({ email: body.email })) throw new AppError(409, 'auth.email_taken');
  const user = await User.create({ ...body, passwordHash: await bcrypt.hash(body.password, 10) });
  res.cookie(COOKIE, signToken(user), cookieOptions()).status(201).json(await publicUser(user));
}));

r.post('/login', wrap(async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  const user = await User.findOne({ email });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) throw unauthorized('auth.invalid');
  if (!user.isActive) throw forbidden('auth.disabled');
  res.cookie(COOKIE, signToken(user), cookieOptions()).json(await publicUser(user));
}));

r.post('/logout', (_req, res) => res.clearCookie(COOKIE, { ...cookieOptions(), maxAge: undefined }).status(204).end());

r.get('/me', authenticate, wrap(async (req, res) => res.json(await publicUser(await User.findById(req.user.id)))));

r.patch('/me', authenticate, wrap(async (req, res) => {
  const body = profileSchema.parse(req.body);
  const user = await User.findByIdAndUpdate(req.user.id, body, { new: true });
  res.json(await publicUser(user));
}));

r.post('/change-password', authenticate, wrap(async (req, res) => {
  const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);
  const user = await User.findById(req.user.id);
  if (!user) throw notFound();
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) throw unauthorized('auth.invalid');
  user.passwordHash = await bcrypt.hash(newPassword, 10); await user.save();
  res.status(204).end();
}));
export default r;
