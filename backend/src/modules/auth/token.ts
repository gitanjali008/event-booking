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
