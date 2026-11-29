import { env } from './config/env.js';
import { prisma } from './config/prisma.js';
import { createAuthenticate } from './common/middlewares/authenticate.js';
import { TokenService } from './modules/auth/token.service.js';
import { AuthService } from './modules/auth/auth.service.js';
import { AuthController } from './modules/auth/auth.controller.js';
import { createAuthRoutes } from './modules/auth/auth.routes.js';
import { InvitationsService } from './modules/invitations/invitations.service.js';
import { InvitationsController } from './modules/invitations/invitations.controller.js';
import { createInvitationRoutes } from './modules/invitations/invitations.routes.js';
import { CloudinaryStorage } from './modules/photos/storage.js';
import { PhotosService } from './modules/photos/photos.service.js';
import { PhotosController } from './modules/photos/photos.controller.js';
import { createPhotoRoutes } from './modules/photos/photos.routes.js';


const tokenService = new TokenService(env.JWT_SECRET, env.JWT_EXPIRES_IN);
const storage = new CloudinaryStorage({
  cloudName: env.CLOUDINARY_CLOUD_NAME,
  apiKey: env.CLOUDINARY_API_KEY,
  apiSecret: env.CLOUDINARY_API_SECRET,
});
const authService = new AuthService(prisma, tokenService);
const authController = new AuthController(authService);
const invitationsService = new InvitationsService(prisma,storage);
const invitationsController = new InvitationsController(invitationsService);
const photosService = new PhotosService(prisma, storage);
const photosController = new PhotosController(photosService);

export const authenticate = createAuthenticate(tokenService);
export const authRoutes = createAuthRoutes(authController, authenticate);

export const invitationRoutes = createInvitationRoutes(invitationsController, authenticate);


export const photoRoutes = createPhotoRoutes(photosController, authenticate);