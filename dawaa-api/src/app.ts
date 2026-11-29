import express from 'express';
import cors from 'cors';
import { prisma } from './config/prisma.js';
import { env } from './config/env.js';
import { errorHandler, notFound } from './common/middlewares/errorHandler.js';
import { authRoutes, invitationRoutes, photoRoutes } from './container.js';

export const app = express();

app.use(cors({ origin: env.CLIENT_URL }));
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/health/db', async (_req, res) => {
  const users = await prisma.user.count();
  res.json({ ok: true, users });
});

app.use('/api/auth',authRoutes)
app.use('/api/invitations',invitationRoutes);
app.use('/api', photoRoutes);
app.use(notFound);
app.use(errorHandler)
