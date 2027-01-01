import type { Request, Response } from 'express';
import { AppError } from '../../shared/errors/app-error.js';
import { profileService } from './profile.service.js';
import { profileInputSchema } from './profile.validation.js';

function ownerId(req: Request) { if (!req.auth) throw new AppError(401, 'AUTH_REQUIRED', 'Sign in to continue.'); return req.auth.userId; }
export const profileController = {
  get: async (req: Request, res: Response) => res.json({ success: true, data: await profileService.get(ownerId(req)), requestId: req.requestId }),
  save: async (req: Request, res: Response) => { const input = profileInputSchema.parse(req.body); const data = await profileService.save(ownerId(req), input); res.json({ success: true, data, requestId: req.requestId }); },
  uploadPhoto: async (req: Request, res: Response) => { if (!req.file) throw new AppError(400, 'PHOTO_REQUIRED', 'Select an image to upload.'); const profile = await profileService.savePhoto(ownerId(req), req.file.buffer, req.file.mimetype); res.json({ success: true, data: { profile }, requestId: req.requestId }); },
  deletePhoto: async (req: Request, res: Response) => { const profile = await profileService.deletePhoto(ownerId(req)); res.json({ success: true, data: { profile }, requestId: req.requestId }); },
  getPhoto: async (req: Request, res: Response) => { const photo = await profileService.getPhoto(ownerId(req)); res.setHeader('Cache-Control', 'private, no-store'); res.type(photo.mimeType).send(photo.content); },
};
