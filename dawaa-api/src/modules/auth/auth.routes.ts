import { Router, type RequestHandler } from 'express';
import { validate } from '../../common/middlewares/validate.js';
import { loginSchema, registerSchema } from './auth.schema.js';
import type { AuthController } from './auth.controller.js';

export const createAuthRoutes = (
  controller: AuthController,
  authenticate: RequestHandler,
) => {
  const router = Router();
  router.post('/register', validate(registerSchema), controller.register);
  router.post('/login', validate(loginSchema), controller.login);
  router.get('/me', authenticate, controller.me);
  return router;
};