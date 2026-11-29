import { Router, type RequestHandler } from 'express';
import { validate } from '../../common/middlewares/validate.js';
import { createInvitationSchema, updateInvitationSchema } from './invitations.schema.js';
import type { InvitationsController } from './invitations.controller.js';

export const createInvitationRoutes = (
  controller: InvitationsController,
  authenticate: RequestHandler,
) => {
  const router = Router();

  // عام: قبل الـ authenticate
  router.get('/public/:slug', controller.getPublic);

  // كل اللي تحت محمي
  router.use(authenticate);
  router.post('/', validate(createInvitationSchema), controller.create);
  router.get('/', controller.listMine);
  router.get('/:id', controller.getMine);
  router.patch('/:id', validate(updateInvitationSchema), controller.update);
  router.delete('/:id', controller.remove);

  return router;
};