import type { Request, Response } from 'express';
import { CVSectionType } from '@prisma/client';
import { AppError } from '../../shared/errors/app-error.js';
import { cvEntryService } from './cv-entry.service.js';
import { cvService } from './cv.service.js';
import { cvCreateSchema, cvPatchSchema, entryOrderSchema, listQuerySchema, sectionsOrderSchema, versionSchema, type CvCollection } from './cv.validation.js';

function ownerId(req: Request) { if (!req.auth) throw new AppError(401, 'AUTH_REQUIRED', 'Sign in to continue.'); return req.auth.userId; }
function param(req: Request, key: string) { const value = req.params[key]; if (typeof value !== 'string') throw new AppError(400, 'INVALID_ROUTE_PARAMETER', 'The route parameter is invalid.'); return value; }
function collectionOf(value: string): CvCollection {
  if (['education', 'experience', 'projects', 'skills', 'certifications', 'achievements', 'languages', 'references'].includes(value)) return value as CvCollection;
  throw new AppError(404, 'CV_SECTION_NOT_FOUND', 'CV section not found.');
}
function bodyObject(req: Request) { if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) throw new AppError(400, 'INVALID_INPUT', 'A JSON object is required.'); return req.body as Record<string, unknown>; }
export const cvController = {
  dashboard: async (req: Request, res: Response) => res.json({ success: true, data: await cvService.dashboard(ownerId(req)), requestId: req.requestId }),
  list: async (req: Request, res: Response) => { const data = await cvService.list(ownerId(req), listQuerySchema.parse(req.query)); res.json({ success: true, data, requestId: req.requestId }); },
  get: async (req: Request, res: Response) => { const cv = await cvService.get(ownerId(req), param(req, 'id')); res.json({ success: true, data: { cv }, requestId: req.requestId }); },
  revisions: async (req: Request, res: Response) => { const query = listQuerySchema.parse(req.query); const data = await cvService.revisions(ownerId(req), param(req, 'id'), query.page, query.pageSize); res.json({ success: true, data, requestId: req.requestId }); },
  create: async (req: Request, res: Response) => { const cv = await cvService.create(ownerId(req), cvCreateSchema.parse(req.body)); res.status(201).json({ success: true, data: { cv }, requestId: req.requestId }); },
  patch: async (req: Request, res: Response) => { const result = await cvService.patch(ownerId(req), param(req, 'id'), cvPatchSchema.parse(req.body)); res.json({ success: true, data: { cv: result.cv }, requestId: req.requestId }); },
  remove: async (req: Request, res: Response) => { const { expectedVersion } = versionSchema.parse(req.body); const result = await cvService.remove(ownerId(req), param(req, 'id'), expectedVersion); res.json({ success: true, data: { cv: result.cv }, requestId: req.requestId }); },
  duplicate: async (req: Request, res: Response) => { const cv = await cvService.duplicate(ownerId(req), param(req, 'id')); res.status(201).json({ success: true, data: { cv }, requestId: req.requestId }); },
  archive: async (req: Request, res: Response) => { const { expectedVersion } = versionSchema.parse(req.body); const result = await cvService.archive(ownerId(req), param(req, 'id'), expectedVersion); res.json({ success: true, data: { cv: result.cv }, requestId: req.requestId }); },
  publish: async (req: Request, res: Response) => { const { expectedVersion } = versionSchema.parse(req.body); const result = await cvService.publish(ownerId(req), param(req, 'id'), expectedVersion); res.json({ success: true, data: { cv: result.cv }, requestId: req.requestId }); },
  sectionsOrder: async (req: Request, res: Response) => { const input = sectionsOrderSchema.parse(req.body); const result = await cvService.orderSections(ownerId(req), param(req, 'id'), input.expectedVersion, input.sections.map((section) => ({ ...section, type: section.type as CVSectionType }))); res.json({ success: true, data: { cv: result.cv }, requestId: req.requestId }); },
  entries: async (req: Request, res: Response) => { const query = listQuerySchema.parse(req.query); const data = await cvEntryService.list(ownerId(req), param(req, 'cvId'), collectionOf(param(req, 'collection')), query.page, query.pageSize); res.json({ success: true, data, requestId: req.requestId }); },
  createEntry: async (req: Request, res: Response) => { const input = bodyObject(req); const { expectedVersion, ...entry } = input; const version = versionSchema.parse({ expectedVersion }).expectedVersion; const data = await cvEntryService.create(ownerId(req), param(req, 'cvId'), collectionOf(param(req, 'collection')), version, entry); res.status(201).json({ success: true, data, requestId: req.requestId }); },
  updateEntry: async (req: Request, res: Response) => { const input = bodyObject(req); const { expectedVersion, ...entry } = input; const version = versionSchema.parse({ expectedVersion }).expectedVersion; const data = await cvEntryService.update(ownerId(req), param(req, 'cvId'), param(req, 'entryId'), collectionOf(param(req, 'collection')), version, entry); res.json({ success: true, data, requestId: req.requestId }); },
  deleteEntry: async (req: Request, res: Response) => { const { expectedVersion } = versionSchema.parse(req.body); const data = await cvEntryService.remove(ownerId(req), param(req, 'cvId'), param(req, 'entryId'), collectionOf(param(req, 'collection')), expectedVersion); res.json({ success: true, data, requestId: req.requestId }); },
  entryOrder: async (req: Request, res: Response) => { const input = entryOrderSchema.parse(req.body); const data = await cvEntryService.reorder(ownerId(req), param(req, 'cvId'), collectionOf(param(req, 'collection')), input.expectedVersion, input.entries); res.json({ success: true, data, requestId: req.requestId }); },
};
