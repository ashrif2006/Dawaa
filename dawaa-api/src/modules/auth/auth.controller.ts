import type { Request, Response } from 'express';
import type { AuthService } from './auth.service.js';

export class AuthController {
  constructor(private readonly auth: AuthService) {}

  register = async (req: Request, res: Response) => {
    res.status(201).json(await this.auth.register(req.body));
  };

  login = async (req: Request, res: Response) => {
    res.json(await this.auth.login(req.body));
  };

  me = async (req: Request, res: Response) => {
    res.json(await this.auth.me(req.user!.id));
  };
}