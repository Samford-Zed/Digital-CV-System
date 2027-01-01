import { CVSectionType, Prisma } from '@prisma/client';
import { prisma } from '../../infrastructure/database/client.js';
import { AppError } from '../../shared/errors/app-error.js';
import { pagination } from '../../shared/utils/pagination.js';
import { profileService } from '../profiles/profile.service.js';
import { cvInclude, cvRepository, type CVWithEntries } from './cv.repository.js';
import type { CvCollection } from './cv.validation.js';

type Tx = Prisma.TransactionClient;
type CvMutation<T> = (tx: Tx, cv: { id: string; studentProfileId: string; version: number }) => Promise<T>;
const defaultSections = Object.values(CVSectionType).map((type, sortOrder) => ({ type, sortOrder, visible: true }));
function jsonSnapshot(value: CVWithEntries): Prisma.InputJsonValue { return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue; }
function revisionEntry<T extends { id: string; cvId: string; createdAt: Date; updatedAt: Date }>(value: T): Omit<T, 'id' | 'cvId' | 'createdAt' | 'updatedAt'> {
  return Object.fromEntries(Object.entries(value).filter(([key]) => !['id', 'cvId', 'createdAt', 'updatedAt'].includes(key))) as Omit<T, 'id' | 'cvId' | 'createdAt' | 'updatedAt'>;
}

export function assertCvOwnership(ownerId: string | null, cvOwnerId: string) {
  if (!ownerId || ownerId !== cvOwnerId) throw new AppError(404, 'CV_NOT_FOUND', 'CV not found.');
}
export function assertExpectedVersion(expected: number, actual: number) {
  if (expected !== actual) throw new AppError(409, 'CV_VERSION_CONFLICT', 'This CV changed in another session. Reload it before saving your changes.');
}

export async function mutateOwnedCV<T>(userId: string, cvId: string, expectedVersion: number, mutation: CvMutation<T>, allowArchived = false) {
  return prisma.$transaction(async (tx) => {
    const owned = await tx.cV.findFirst({ where: { id: cvId, studentProfile: { userId }, deletedAt: null }, select: { id: true, studentProfileId: true, version: true, status: true, studentProfile: { select: { userId: true } } } });
    if (!owned) throw new AppError(404, 'CV_NOT_FOUND', 'CV not found.');
    assertCvOwnership(userId, owned.studentProfile.userId);
    assertExpectedVersion(expectedVersion, owned.version);
    if (owned.status === 'ARCHIVED' && !allowArchived) throw new AppError(409, 'CV_ARCHIVED', 'Archived CVs cannot be edited.');
    const bump = await tx.cV.updateMany({ where: { id: cvId, studentProfileId: owned.studentProfileId, version: expectedVersion, deletedAt: null }, data: { version: { increment: 1 } } });
    if (bump.count !== 1) throw new AppError(409, 'CV_VERSION_CONFLICT', 'This CV changed in another session. Reload it before saving your changes.');
    const result = await mutation(tx, owned);
    const cv = await tx.cV.findUniqueOrThrow({ where: { id: cvId }, include: cvInclude });
    await tx.cVRevision.create({ data: { cvId, version: cv.version, snapshot: jsonSnapshot(cv) } });
    return { cv, result };
  });
}

export const cvService = {
  async list(userId: string, query: { page: number; pageSize: number; search?: string | undefined; status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED' | undefined }) {
    const page = pagination(query.page, query.pageSize);
    const where: Prisma.CVWhereInput = { ...(query.search ? { title: { contains: query.search, mode: 'insensitive' } } : {}), ...(query.status ? { status: query.status } : {}) };
    const [items, total] = await Promise.all([cvRepository.list(userId, where, page.skip, page.take), prismaCount(userId, where)]);
    return { items, page: page.page, pageSize: page.pageSize, total, pageCount: Math.ceil(total / page.pageSize) };
  },
  async get(userId: string, id: string) {
    const cv = await cvRepository.findOwned(userId, id);
    if (!cv) throw new AppError(404, 'CV_NOT_FOUND', 'CV not found.');
    return cv;
  },
  async revisions(userId: string, id: string, page: number, pageSize: number) {
    await this.get(userId, id);
    const paging = pagination(page, pageSize);
    const [items, total] = await Promise.all([prisma.cVRevision.findMany({ where: { cvId: id }, orderBy: { version: 'desc' }, skip: paging.skip, take: paging.take }), prisma.cVRevision.count({ where: { cvId: id } })]);
    return { items, page: paging.page, pageSize: paging.pageSize, total, pageCount: Math.ceil(total / paging.pageSize) };
  },
  async create(userId: string, input: { title: string; professionalSummary?: string | null | undefined; template: 'PROFESSIONAL' | 'MODERN' | 'ACADEMIC' }) {
    const profileId = await cvRepository.profileIdFor(userId);
    if (!profileId) throw new AppError(400, 'PROFILE_REQUIRED', 'Create your student profile before creating a CV.');
    return prisma.$transaction(async (tx) => {
      const cv = await tx.cV.create({ data: { studentProfileId: profileId, title: input.title, professionalSummary: input.professionalSummary ?? null, template: input.template, sections: { create: defaultSections } }, include: cvInclude });
      await tx.cVRevision.create({ data: { cvId: cv.id, version: cv.version, snapshot: jsonSnapshot(cv) } });
      return cv;
    });
  },
  patch(userId: string, id: string, input: { expectedVersion: number; title?: string | undefined; professionalSummary?: string | null | undefined; template?: 'PROFESSIONAL' | 'MODERN' | 'ACADEMIC' | undefined }) {
    const { expectedVersion } = input;
    const data: Prisma.CVUpdateInput = {};
    if (input.title !== undefined) data.title = input.title;
    if (input.professionalSummary !== undefined) data.professionalSummary = input.professionalSummary;
    if (input.template !== undefined) data.template = input.template;
    return mutateOwnedCV(userId, id, expectedVersion, (tx) => tx.cV.update({ where: { id }, data }));
  },
  archive(userId: string, id: string, expectedVersion: number) {
    return mutateOwnedCV(userId, id, expectedVersion, (tx) => tx.cV.update({ where: { id }, data: { status: 'ARCHIVED' } }));
  },
  publish(userId: string, id: string, expectedVersion: number) {
    return mutateOwnedCV(userId, id, expectedVersion, (tx) => tx.cV.update({ where: { id }, data: { status: 'PUBLISHED' } }));
  },
  remove(userId: string, id: string, expectedVersion: number) {
    return mutateOwnedCV(userId, id, expectedVersion, (tx) => tx.cV.update({ where: { id }, data: { status: 'ARCHIVED', deletedAt: new Date() } }), true);
  },
  async duplicate(userId: string, id: string) {
    const source = await cvRepository.findOwned(userId, id);
    if (!source) throw new AppError(404, 'CV_NOT_FOUND', 'CV not found.');
    return prisma.$transaction(async (tx) => {
      const copy = await tx.cV.create({ data: {
        studentProfileId: source.studentProfileId, title: `${source.title.slice(0, 153)} (copy)`, professionalSummary: source.professionalSummary, template: source.template, status: 'DRAFT',
        sections: { create: source.sections.map(({ type, visible, sortOrder }) => ({ type, visible, sortOrder })) },
        education: { create: source.education.map(revisionEntry) },
        experiences: { create: source.experiences.map(revisionEntry) },
        projects: { create: source.projects.map(revisionEntry) },
        skills: { create: source.skills.map(revisionEntry) },
        certifications: { create: source.certifications.map(revisionEntry) },
        achievements: { create: source.achievements.map(revisionEntry) },
        languages: { create: source.languages.map(revisionEntry) },
        references: { create: source.references.map(revisionEntry) },
      }, include: cvInclude });
      await tx.cVRevision.create({ data: { cvId: copy.id, version: copy.version, snapshot: jsonSnapshot(copy) } });
      return copy;
    });
  },
  async orderSections(userId: string, id: string, expectedVersion: number, sections: { type: CVSectionType; visible: boolean; sortOrder: number }[]) {
    return mutateOwnedCV(userId, id, expectedVersion, async (tx) => {
      for (const section of sections) {
        const result = await tx.cVSection.updateMany({ where: { cvId: id, type: section.type }, data: { visible: section.visible, sortOrder: section.sortOrder } });
        if (result.count !== 1) throw new AppError(400, 'INVALID_SECTION_ORDER', 'The section configuration is incomplete.');
      }
    });
  },
  async dashboard(userId: string) {
    const profile = await profileService.get(userId);
    const where = { studentProfile: { userId }, deletedAt: null } satisfies Prisma.CVWhereInput;
    const [totalCVs, drafts, published, recentRevisions, education, experiences, projects, skills, certifications, achievements, languages, references] = await Promise.all([
      prisma.cV.count({ where }), prisma.cV.count({ where: { ...where, status: 'DRAFT' } }), prisma.cV.count({ where: { ...where, status: 'PUBLISHED' } }),
      prisma.cVRevision.findMany({ where: { cv: { studentProfile: { userId }, deletedAt: null } }, include: { cv: { select: { id: true, title: true } } }, orderBy: { createdAt: 'desc' }, take: 5 }),
      prisma.education.count({ where: { cv: where } }), prisma.workExperience.count({ where: { cv: where } }), prisma.project.count({ where: { cv: where } }), prisma.skill.count({ where: { cv: where } }), prisma.certification.count({ where: { cv: where } }), prisma.achievement.count({ where: { cv: where } }), prisma.language.count({ where: { cv: where } }), prisma.reference.count({ where: { cv: where } }),
    ]);
    return { profile: profile.profile, completeness: profile.completeness, totalCVs, drafts, published, totalEntries: education + experiences + projects + skills + certifications + achievements + languages + references, recentActivity: recentRevisions.map((item) => ({ cvId: item.cv.id, cvTitle: item.cv.title, version: item.version, createdAt: item.createdAt })) };
  },
};
async function prismaCount(userId: string, where: Prisma.CVWhereInput) { return cvRepository.count({ ...where, studentProfile: { userId }, deletedAt: null }); }

export type CVEntryCollection = CvCollection;
