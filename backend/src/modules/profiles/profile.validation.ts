import { z } from 'zod';

const optionalText = (max: number) => z.string().trim().max(max).optional().or(z.literal(''));
const optionalUrl = z.union([z.url().refine((value) => /^https?:\/\//i.test(value), 'Use an HTTP or HTTPS URL.'), z.literal('')]).optional();
export const profileInputSchema = z.object({
  studentId: z.string().trim().min(1).max(80),
  university: z.string().trim().min(1).max(180),
  faculty: optionalText(180), department: optionalText(180), program: optionalText(180), degreeType: optionalText(80),
  graduationYear: z.number().int().min(1900).max(new Date().getUTCFullYear() + 10).nullable().optional(),
  dateOfBirth: z.iso.date().nullable().optional(), location: optionalText(160),
  professionalTitle: optionalText(160), professionalSummary: optionalText(5000),
  githubUrl: optionalUrl, linkedinUrl: optionalUrl, portfolioUrl: optionalUrl,
  publicFields: z.array(z.enum(['university', 'faculty', 'department', 'program', 'degreeType', 'graduationYear', 'location', 'professionalTitle', 'professionalSummary', 'profilePhoto', 'githubUrl', 'linkedinUrl', 'portfolioUrl'])).max(13).default([]),
});
export type ProfileInput = z.infer<typeof profileInputSchema>;
