import type { RequestHandler } from 'express';
import { AppError } from '../errors/AppError.js';
import type { TokenService } from '../../modules/auth/token.service.js';

export const createAuthenticate =
  (tokens: TokenService): RequestHandler =>
  (req, _res, next) => {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      throw new AppError(401, 'Missing or malformed Authorization header');
    }
    const { userId } = tokens.verifyAccess(header.slice(7));
    req.user = { id: userId };
    next();
  };