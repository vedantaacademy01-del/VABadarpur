import type { Request, Response } from 'express';
import { getApp } from '../server.ts';

export default async function handler(req: Request, res: Response) {
  try {
    const app = await getApp();
    return app(req, res);
  } catch (error) {
    console.error('Vercel API handler error:', error);
    return res.status(500).json({ error: 'Server initialization failed' });
  }
}
