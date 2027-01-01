import { Prisma } from '@prisma/client';
import { prisma } from '../../infrastructure/database/client.js';

export const cvInclude = {
  sections: { orderBy: { sortOrder: 'asc' } },
  education: { orderBy: { sortOrder: 'asc' } },
  experiences: { orderBy: { sortOrder: 'asc' } },
  projects: { orderBy: { sortOrder: 'asc' } },
  skills: { orderBy: { sortOrder: 'asc' } },
  certifications: { orderBy: { sortOrder: 'asc' } },
  achievements: { orderBy: { sortOrder: 'asc' } },
  languages: { orderBy: { sortOrder: 'asc' } },
  references: { orderBy: { sortOrder: 'asc' } },
} satisfies Prisma.CVInclude;
export type CVWithEntries = Prisma.CVGetPayload<{ include: typeof cvInclude }>;
export const cvRepository = {
  profileIdFor: async (userId: string) => (await prisma.studentProfile.findUnique({ where: { userId }, select: { id: true } }))?.id ?? null,
  findOwned: (userId: string, id: string) => prisma.cV.findFirst({ where: { id, studentProfile: { userId }, deletedAt: null }, include: cvInclude }),
  list: (userId: string, where: Prisma.CVWhereInput, skip: number, take: number) => prisma.cV.findMany({ where: { ...where, studentProfile: { userId }, deletedAt: null }, orderBy: { updatedAt: 'desc' }, skip, take, include: cvInclude }),
  count: (where: Prisma.CVWhereInput) => prisma.cV.count({ where }),
};
