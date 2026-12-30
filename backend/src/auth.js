import { createHash, timingSafeEqual } from 'node:crypto';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import { config } from './config.js';
import { HttpError } from './errors.js';

const digest = (value) => createHash('sha256').update(String(value)).digest();
const same = (a, b) => timingSafeEqual(digest(a), digest(b));

export const authRoutes = Router();

authRoutes.post(
  '/login',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many sign-in attempts. Try again in 15 minutes.' },
  }),
  (req, res) => {
    const { username = '', password = '' } = req.body ?? {};
    const usernameOk = same(username, config.adminUsername);
    const passwordOk = same(password, config.adminPassword);
    if (!usernameOk || !passwordOk) throw new HttpError(401, 'Wrong username or password');
    const token = jwt.sign({}, config.jwtSecret, { subject: config.adminUsername, expiresIn: '12h' });
    res.json({ token, username: config.adminUsername });
  },
);

export function requireAuth(req, _res, next) {
  const [scheme, token] = (req.get('authorization') ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) throw new HttpError(401, 'Sign in to continue');
  try {
    req.user = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] }).sub;
  } catch {
    throw new HttpError(401, 'Your session has ended. Sign in again.');
  }
  next();
}
