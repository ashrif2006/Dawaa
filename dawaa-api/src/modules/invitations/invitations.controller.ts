import type { Request, Response } from 'express';
import type { InvitationsService } from './invitations.service.js';

export class InvitationsController {
  constructor(private readonly service: InvitationsService) {}

  create = async (req: Request, res: Response) => {
    res.status(201).json(await this.service.create(req.user!.id, req.body));
  };

  listMine = async (req: Request, res: Response) => {
    res.json(await this.service.listMine(req.user!.id));
  };

  getMine = async (req: Request, res: Response) => {
    res.json(await this.service.getMine(req.user!.id, req.params.id));
  };

  update = async (req: Request, res: Response) => {
    res.json(await this.service.update(req.user!.id, req.params.id, req.body));
  };

  remove = async (req: Request, res: Response) => {
    await this.service.remove(req.user!.id, req.params.id);
    res.status(204).end();
  };

  getPublic = async (req: Request, res: Response) => {
    res.json(await this.service.getPublic(req.params.slug));
  };
}