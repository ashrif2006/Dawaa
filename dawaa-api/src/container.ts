import { env } from './config/env.js';
import { prisma } from './config/prisma.js';
import { createAuthenticate } from './common/middlewares/authenticate.js';
import { TokenService } from './modules/auth/token.service.js';
import { AuthService } from './modules/auth/auth.service.js';
import { AuthController } from './modules/auth/auth.controller.js';
import { createAuthRoutes } from './modules/auth/auth.routes.js';

const tokenService = new TokenService(env.JWT_SECRET, env.JWT_EXPIRES_IN);
const authService = new AuthService(prisma, tokenService);
const authController = new AuthController(authService);

export const authenticate = createAuthenticate(tokenService);
export const authRoutes = createAuthRoutes(authController, authenticate);