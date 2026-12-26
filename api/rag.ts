import type { Request, Response } from 'express';
import { cerebroHandler } from '../serverlib/cerebro.js';
import { requireAdmin, type AuthenticatedRequest } from '../serverlib/middleware/auth.js';

/** Cérebro (o livro da casa): só o administrador entra. */
export default async function handler(req: Request, res: Response) {
  res.setHeader('Cache-Control', 'no-store');
  if (await requireAdmin(req as AuthenticatedRequest, res)) await cerebroHandler(req, res);
}
