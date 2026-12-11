import { NextFunction, Request, RequestHandler, Response } from 'express';

/** Lets route handlers be async: any rejected promise is passed to the error handler. */
export function asyncHandler(
  handler: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
): RequestHandler {
  return (req, res, next) => {
    handler(req, res, next).catch(next);
  };
}
