import jwt from 'jsonwebtoken';
import { unauthorized, forbidden } from '../errors.js';
import { User } from '../models.js';

export const COOKIE = 'sofra_token';
export const cookieOptions = () => ({ httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 7 * 864e5 });
export const signToken = (user) => jwt.sign({ id: String(user._id) }, process.env.JWT_SECRET, { expiresIn: '7d' });

/** Verifies the cookie, then re-reads the user so disabled accounts and role changes apply immediately. */
export async function authenticate(req, _res, next) {
  try {
    const token = req.cookies?.[COOKIE];
    if (!token) throw unauthorized('auth.required');
    let payload;
    try { payload = jwt.verify(token, process.env.JWT_SECRET); } catch { throw unauthorized('auth.expired'); }
    const user = await User.findById(payload.id).lean();
    if (!user) throw unauthorized('auth.required');
    if (!user.isActive) throw forbidden('auth.disabled');
    req.user = { id: String(user._id), role: user.role, businessId: user.businessId ? String(user.businessId) : null, name: user.name, email: user.email, language: user.language };
    next();
  } catch (e) { next(e); }
}
export const requireRole = (...roles) => (req, _res, next) => (roles.includes(req.user.role) ? next() : next(forbidden()));
