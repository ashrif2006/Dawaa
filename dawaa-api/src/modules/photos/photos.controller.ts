import type { Request, Response } from 'express';
import type { PhotosService } from './photos.service.js';

type InvitationParams = { id: string };
type PhotoParams = { photoId: string };

export class PhotosController {
  constructor(private readonly service: PhotosService) {}

  upload = async (req: Request<InvitationParams>, res: Response) => {
    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    res.status(201).json(await this.service.upload(req.user!.id, req.params.id, files));
  };

  reorder = async (req: Request<InvitationParams>, res: Response) => {
    res.json(await this.service.reorder(req.user!.id, req.params.id, req.body.photoIds));
  };

  remove = async (req: Request<PhotoParams>, res: Response) => {
    await this.service.remove(req.user!.id, req.params.photoId);
    res.status(204).end();
  };
}