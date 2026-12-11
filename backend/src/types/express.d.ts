import { TokenPayload } from '../modules/auth/token';

declare global {
  namespace Express {
    interface Request {
      /** Set by the authenticate middleware once the login token is verified. */
      auth?: TokenPayload;
    }
  }
}

export {};
