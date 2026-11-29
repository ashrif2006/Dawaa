import { Router, type RequestHandler } from 'express';
import { validate } from '../../common/middlewares/validate.js';
import { imageUpload, MAX_FILES_PER_REQUEST } from '../../common/middlewares/upload.js';
import { reorderSchema } from './photos.schema.js';
import type { PhotosController } from './photos.controller.js';

export const createPhotoRoutes = (controller: PhotosController, authenticate: RequestHandler) => {
  const router = Router();

  // authenticate لازم قبل multer: منقبلش ملفات من حد مش مسجل
  router.post(
    '/invitations/:id/photos',
    authenticate,
    imageUpload.array('photos', MAX_FILES_PER_REQUEST),
    controller.upload,
  );
  router.put('/invitations/:id/photos/order', authenticate, validate(reorderSchema), controller.reorder);
  router.delete('/photos/:photoId', authenticate, controller.remove);

  return router;
};