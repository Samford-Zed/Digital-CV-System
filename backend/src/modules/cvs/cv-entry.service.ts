import type { Prisma } from '@prisma/client';
import { AppError } from '../../shared/errors/app-error.js';
import { prisma } from '../../infrastructure/database/client.js';
import { pagination } from '../../shared/utils/pagination.js';
import { cvService, mutateOwnedCV } from './cv.service.js';
import { collectionSchemas, type CvCollection } from './cv.validation.js';

type EntryRow = Record<string, unknown>;
interface EntryDelegate {
  findMany(args: { where: { cvId: string }; orderBy: { sortOrder: 'asc' }; skip: number; take: number }): Promise<EntryRow[]>;
  findFirst(args: { where: { id: string; cvId: string } }): Promise<EntryRow | null>;
  count(args: { where: { cvId: string } }): Promise<number>;
  create(args: { data: EntryRow }): Promise<EntryRow>;
  updateMany(args: { where: { id: string; cvId: string }; data: EntryRow }): Promise<{ count: number }>;
  deleteMany(args: { where: { id: string; cvId: string } }): Promise<{ count: number }>;
}
function delegate(tx: typeof prisma | Prisma.TransactionClient, collection: CvCollection): EntryDelegate {
  const delegates = { education: tx.education, experience: tx.workExperience, projects: tx.project, skills: tx.skill, certifications: tx.certification, achievements: tx.achievement, languages: tx.language, references: tx.reference };
  return delegates[collection] as unknown as EntryDelegate;
}
function dateFields(collection: CvCollection): string[] {
  if (collection === 'education' || collection === 'experience') return ['startDate', 'endDate'];
  if (collection === 'projects') return ['startDate', 'endDate'];
  if (collection === 'certifications') return ['issueDate', 'expiryDate'];
  if (collection === 'achievements') return ['achievedAt'];
  return [];
}
function toFormRecord(collection: CvCollection, source: EntryRow): EntryRow {
  const fields: Record<CvCollection, string[]> = {
    education: ['institution', 'degree', 'fieldOfStudy', 'startDate', 'endDate', 'currentlyStudying', 'grade', 'description', 'sortOrder'],
    experience: ['company', 'position', 'employmentType', 'location', 'startDate', 'endDate', 'currentlyWorking', 'responsibilities', 'sortOrder'],
    projects: ['title', 'description', 'individualContribution', 'technologies', 'repositoryUrl', 'liveUrl', 'startDate', 'endDate', 'sortOrder'],
    skills: ['name', 'category', 'proficiency', 'sortOrder'], certifications: ['name', 'issuingOrganization', 'issueDate', 'expiryDate', 'credentialId', 'credentialUrl', 'sortOrder'],
    achievements: ['title', 'description', 'issuer', 'achievedAt', 'url', 'sortOrder'], languages: ['name', 'proficiency', 'sortOrder'], references: ['name', 'title', 'organization', 'email', 'phone', 'sortOrder'],
  };
  const allowed = new Set(fields[collection]);
  return Object.fromEntries(Object.entries(source).filter(([key]) => allowed.has(key)).map(([key, value]) => [key, value instanceof Date ? value.toISOString().slice(0, 10) : value]));
}
function toDatabaseRecord(collection: CvCollection, source: EntryRow): EntryRow {
  const output = { ...source };
  for (const key of dateFields(collection)) if (typeof output[key] === 'string') output[key] = new Date(`${output[key]}T00:00:00.000Z`);
  for (const [key, value] of Object.entries(output)) if (value === '') output[key] = null;
  return output;
}
function objectInput(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new AppError(400, 'INVALID_INPUT', 'A JSON object is required.');
  return value as EntryRow;
}

export const cvEntryService = {
  async list(userId: string, cvId: string, collection: CvCollection, page: number, pageSize: number) {
    const { skip, take } = pagination(page, pageSize);
    await cvService.get(userId, cvId);
    const queryDelegate = delegate(prisma, collection);
    const [items, total] = await Promise.all([queryDelegate.findMany({ where: { cvId }, orderBy: { sortOrder: 'asc' }, skip, take }), queryDelegate.count({ where: { cvId } })]);
    return { items, page, pageSize, total, pageCount: Math.ceil(total / pageSize) };
  },
  async create(userId: string, cvId: string, collection: CvCollection, expectedVersion: number, input: unknown) {
    const parsed = collectionSchemas[collection].parse(input) as EntryRow;
    const { cv, result } = await mutateOwnedCV(userId, cvId, expectedVersion, async (tx) => {
      const target = delegate(tx, collection);
      const sortOrder = typeof parsed.sortOrder === 'number' ? parsed.sortOrder : await target.count({ where: { cvId } });
      return target.create({ data: { ...toDatabaseRecord(collection, parsed), sortOrder, cvId } });
    });
    return { entry: result, cvVersion: cv.version };
  },
  async update(userId: string, cvId: string, entryId: string, collection: CvCollection, expectedVersion: number, input: unknown) {
    const partial = objectInput(input);
    const { cv, result } = await mutateOwnedCV(userId, cvId, expectedVersion, async (tx) => {
      const target = delegate(tx, collection);
      const existing = await target.findFirst({ where: { id: entryId, cvId } });
      if (!existing) throw new AppError(404, 'CV_ENTRY_NOT_FOUND', 'CV entry not found.');
      const validated = collectionSchemas[collection].parse({ ...toFormRecord(collection, existing), ...partial }) as EntryRow;
      await target.updateMany({ where: { id: entryId, cvId }, data: toDatabaseRecord(collection, validated) });
      return target.findFirst({ where: { id: entryId, cvId } });
    });
    return { entry: result, cvVersion: cv.version };
  },
  async remove(userId: string, cvId: string, entryId: string, collection: CvCollection, expectedVersion: number) {
    const { cv } = await mutateOwnedCV(userId, cvId, expectedVersion, async (tx) => {
      const removed = await delegate(tx, collection).deleteMany({ where: { id: entryId, cvId } });
      if (removed.count !== 1) throw new AppError(404, 'CV_ENTRY_NOT_FOUND', 'CV entry not found.');
    });
    return { cvVersion: cv.version };
  },
  async reorder(userId: string, cvId: string, collection: CvCollection, expectedVersion: number, entries: { id: string; sortOrder: number }[]) {
    const { cv } = await mutateOwnedCV(userId, cvId, expectedVersion, async (tx) => {
      for (const entry of entries) {
        const changed = await delegate(tx, collection).updateMany({ where: { id: entry.id, cvId }, data: { sortOrder: entry.sortOrder } });
        if (changed.count !== 1) throw new AppError(404, 'CV_ENTRY_NOT_FOUND', 'One or more CV entries were not found.');
      }
    });
    return { cvVersion: cv.version };
  },
};
