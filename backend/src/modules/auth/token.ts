import jwt from 'jsonwebtoken';
import { env } from '../../config/env';

/** The information we keep inside a login token. */
export interface TokenPayload {
  userId: number;
  role: string;
}

const TOKEN_LIFETIME = '1d';

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, env.jwtSecret, { expiresIn: TOKEN_LIFETIME });
}

/** Returns the token's payload, or null if the token is invalid or expired. */
export function verifyToken(token: string): TokenPayload | null {
  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    if (typeof decoded === 'string') return null;
    return { userId: decoded.userId, role: decoded.role };
  } catch {
    return null;
  }
}
