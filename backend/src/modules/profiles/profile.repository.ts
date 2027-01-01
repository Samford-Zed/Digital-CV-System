import { Prisma } from '@prisma/client';
import { prisma } from '../../infrastructure/database/client.js';
export const profileRepository = {
  findByUserId: (userId: string) => prisma.studentProfile.findUnique({ where: { userId } }),
  upsert: (userId: string, createData: Omit<Prisma.StudentProfileUncheckedCreateInput, 'userId'>, update: Prisma.StudentProfileUpdateInput) => prisma.studentProfile.upsert({ where: { userId }, create: { ...createData, userId }, update }),
  setPhoto: (userId: string, profilePhoto: string | null) => prisma.studentProfile.update({ where: { userId }, data: { profilePhoto } }),
};
