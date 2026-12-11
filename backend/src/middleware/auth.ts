import { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/AppError';
import { verifyToken } from '../modules/auth/token';

/** Requires a valid "Authorization: Bearer <token>" header and stores the user in req.auth. */
export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization ?? '';
  const [scheme, token] = header.split(' ');
  const payload = scheme === 'Bearer' && token ? verifyToken(token) : null;

  if (!payload) {
    next(AppError.unauthorized('Please log in to continue'));
    return;
  }
  req.auth = payload;
  next();
}

/** Allows only admins through. Must run after authenticate. */
export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (req.auth?.role !== 'ADMIN') {
    next(AppError.forbidden('Only admins can do this'));
    return;
  }
  next();
}

/** Returns the logged-in user's id. Only call this in routes protected by authenticate. */
export function currentUserId(req: Request): number {
  if (!req.auth) throw AppError.unauthorized();
  return req.auth.userId;
}
