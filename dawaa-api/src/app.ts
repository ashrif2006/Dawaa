import express from 'express';
import cors from 'cors';
import { prisma } from './config/prisma.js';

export const app = express();

app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/health/db', async (_req, res) => {
  const users = await prisma.user.count();
  res.json({ ok: true, users });
});

// لازم يفضل آخر حاجة
app.use((_req, res) => {
  res.status(404).json({ message: 'Route not found' });
});