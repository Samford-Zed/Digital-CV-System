import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { AppError } from '../../shared/errors/app-error.js';
import { localPrivateStorage } from '../../infrastructure/storage/local-private-storage.js';
import { profileRepository } from './profile.repository.js';
import type { ProfileInput } from './profile.validation.js';

const publicProfileFields = ['university', 'faculty', 'department', 'program', 'degreeType', 'graduationYear', 'location', 'professionalTitle', 'professionalSummary', 'profilePhoto', 'githubUrl', 'linkedinUrl', 'portfolioUrl'] as const;
export function profilePublicProjection(profile: Record<string, unknown>) {
  const selected = profile.publicFields as string[];
  return Object.fromEntries(publicProfileFields.filter((field) => selected.includes(field)).map((field) => [field, profile[field]]));
}
export function profileCompleteness(profile: Record<string, unknown> | null) {
  if (!profile) return { percentage: 0, missing: ['Student ID', 'University', 'Academic program', 'Professional summary', 'Location', 'Profile photo', 'Social links'] };
  const checks: [string, boolean][] = [
    ['Student ID', Boolean(profile.studentId)], ['University', Boolean(profile.university)], ['Academic program', Boolean(profile.program || profile.department)],
    ['Degree and graduation year', Boolean(profile.degreeType && profile.graduationYear)], ['Professional title', Boolean(profile.professionalTitle)],
    ['Professional summary', Boolean(profile.professionalSummary)], ['Location', Boolean(profile.location)], ['Profile photo', Boolean(profile.profilePhoto)],
    ['Social links', Boolean(profile.githubUrl || profile.linkedinUrl || profile.portfolioUrl)], ['Public profile selection', Array.isArray(profile.publicFields) && profile.publicFields.length > 0],
  ];
  const complete = checks.filter(([, ok]) => ok).length;
  return { percentage: Math.round(complete / checks.length * 100), missing: checks.filter(([, ok]) => !ok).map(([label]) => label) };
}
export const profileService = {
  async get(userId: string) {
    const profile = await profileRepository.findByUserId(userId);
    return { profile, publicProfile: profile ? profilePublicProjection(profile as unknown as Record<string, unknown>) : null, completeness: profileCompleteness(profile as unknown as Record<string, unknown> | null) };
  },
  async save(userId: string, input: ProfileInput) {
    const data: Omit<import('@prisma/client').Prisma.StudentProfileUncheckedCreateInput, 'userId'> = {
      studentId: input.studentId, university: input.university, faculty: input.faculty || null, department: input.department || null, program: input.program || null,
      degreeType: input.degreeType || null, graduationYear: input.graduationYear ?? null, dateOfBirth: input.dateOfBirth ? new Date(`${input.dateOfBirth}T00:00:00.000Z`) : null,
      location: input.location || null, professionalTitle: input.professionalTitle || null, professionalSummary: input.professionalSummary || null,
      githubUrl: input.githubUrl || null, linkedinUrl: input.linkedinUrl || null, portfolioUrl: input.portfolioUrl || null, publicFields: input.publicFields,
    };
    try {
      const profile = await profileRepository.upsert(userId, data, data);
      return { profile, publicProfile: profilePublicProjection(profile as unknown as Record<string, unknown>), completeness: profileCompleteness(profile as unknown as Record<string, unknown>) };
    } catch (error) {
      if (typeof error === 'object' && error && 'code' in error && error.code === 'P2002') throw new AppError(409, 'STUDENT_ID_EXISTS', 'That student ID is already linked to a profile.');
      throw error;
    }
  },
  async savePhoto(userId: string, content: Buffer, mimeType: string) {
    const profile = await profileRepository.findByUserId(userId);
    if (!profile) throw new AppError(400, 'PROFILE_REQUIRED', 'Save your profile before uploading a photo.');
    const sanitized = await sanitizeImage(content, mimeType);
    const key = `profile-photos/${profile.id}/${randomUUID()}.${sanitized.extension}`;
    await localPrivateStorage.put(key, sanitized.content);
    try {
      const updated = await profileRepository.setPhoto(userId, key);
      if (profile.profilePhoto) await localPrivateStorage.remove(profile.profilePhoto);
      return updated;
    } catch (error) {
      await localPrivateStorage.remove(key);
      throw error;
    }
  },
  async deletePhoto(userId: string) {
    const profile = await profileRepository.findByUserId(userId);
    if (!profile) throw new AppError(404, 'PROFILE_NOT_FOUND', 'Create your profile before removing its photo.');
    const oldPhoto = profile.profilePhoto;
    const updated = await profileRepository.setPhoto(userId, null);
    if (oldPhoto) await localPrivateStorage.remove(oldPhoto);
    return updated;
  },
  async getPhoto(userId: string) {
    const profile = await profileRepository.findByUserId(userId);
    if (!profile?.profilePhoto) throw new AppError(404, 'PHOTO_NOT_FOUND', 'No profile photo is available.');
    const content = await localPrivateStorage.get(profile.profilePhoto);
    const extension = profile.profilePhoto.split('.').at(-1);
    const mimeType = extension === 'png' ? 'image/png' : extension === 'webp' ? 'image/webp' : 'image/jpeg';
    return { content, mimeType };
  },
};

export function detectImage(content: Buffer): { mime: string; extension: string } | null {
  if (content.length >= 8 && content.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return { mime: 'image/png', extension: 'png' };
  if (content.length >= 3 && content[0] === 0xff && content[1] === 0xd8 && content[2] === 0xff) return { mime: 'image/jpeg', extension: 'jpg' };
  if (content.length >= 12 && content.toString('ascii', 0, 4) === 'RIFF' && content.toString('ascii', 8, 12) === 'WEBP') return { mime: 'image/webp', extension: 'webp' };
  return null;
}

export async function sanitizeImage(content: Buffer, mimeType: string) {
  const detected = detectImage(content);
  if (!detected || detected.mime !== mimeType) throw new AppError(400, 'INVALID_IMAGE', 'Upload a valid JPEG, PNG, or WebP image.');
  try {
    const format = detected.mime === 'image/png' ? 'png' : detected.mime === 'image/webp' ? 'webp' : 'jpeg';
    const safeContent = await sharp(content, { failOn: 'error', limitInputPixels: 40_000_000 }).rotate().resize({ width: 1800, height: 1800, fit: 'inside', withoutEnlargement: true }).toFormat(format, { quality: 86 }).toBuffer();
    return { content: safeContent, mime: detected.mime, extension: detected.extension };
  } catch {
    throw new AppError(400, 'INVALID_IMAGE', 'The uploaded file is damaged or is not a supported image.');
  }
}
