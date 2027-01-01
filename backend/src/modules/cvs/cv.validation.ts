import { z } from 'zod';

export const cvCreateSchema = z.object({ title: z.string().trim().min(1).max(160), professionalSummary: z.string().trim().max(5000).optional().nullable(), template: z.enum(['PROFESSIONAL', 'MODERN', 'ACADEMIC']).default('PROFESSIONAL') });
export const cvPatchSchema = cvCreateSchema.partial().extend({ expectedVersion: z.number().int().positive() });
export const versionSchema = z.object({ expectedVersion: z.number().int().positive() });
export const listQuerySchema = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(12), search: z.string().trim().max(160).optional(), status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).optional() });

const day = z.iso.date();
const text = (max: number) => z.string().trim().min(1).max(max);
const optionalText = (max: number) => z.string().trim().max(max).optional().nullable();
const url = z.union([z.url().refine((value) => /^https?:\/\//i.test(value), 'Use an HTTP or HTTPS URL.'), z.literal('')]).optional().nullable();
const order = z.number().int().min(0).optional();
function dated(shape: z.ZodRawShape, startKey: string, endKey: string, currentKey?: string) {
  return z.object(shape).superRefine((value, ctx) => {
    const record = value as Record<string, unknown>;
    const start = record[startKey]; const end = record[endKey]; const current = currentKey ? record[currentKey] : false;
    if (typeof start === 'string' && typeof end === 'string' && end < start) ctx.addIssue({ code: 'custom', path: [endKey], message: 'End date must be on or after the start date.' });
    if (current === true && end != null) ctx.addIssue({ code: 'custom', path: [endKey], message: 'Leave the end date empty while this is current.' });
  });
}
export const educationSchema = dated({ institution: text(180), degree: text(160), fieldOfStudy: text(160), startDate: day, endDate: day.nullable().optional(), currentlyStudying: z.boolean().default(false), grade: optionalText(80), description: optionalText(5000), sortOrder: order }, 'startDate', 'endDate', 'currentlyStudying');
export const experienceSchema = dated({ company: text(180), position: text(160), employmentType: z.enum(['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP', 'FREELANCE', 'VOLUNTEER']).default('FULL_TIME'), location: optionalText(160), startDate: day, endDate: day.nullable().optional(), currentlyWorking: z.boolean().default(false), responsibilities: z.array(text(800)).max(30).default([]), sortOrder: order }, 'startDate', 'endDate', 'currentlyWorking');
export const projectSchema = dated({ title: text(180), description: text(5000), individualContribution: optionalText(5000), technologies: z.array(text(60)).max(40).default([]), repositoryUrl: url, liveUrl: url, startDate: day.nullable().optional(), endDate: day.nullable().optional(), sortOrder: order }, 'startDate', 'endDate');
export const skillSchema = z.object({ name: text(100), category: optionalText(100), proficiency: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT']).default('INTERMEDIATE'), sortOrder: order });
export const certificationSchema = dated({ name: text(180), issuingOrganization: text(180), issueDate: day, expiryDate: day.nullable().optional(), credentialId: optionalText(180), credentialUrl: url, sortOrder: order }, 'issueDate', 'expiryDate');
export const achievementSchema = z.object({ title: text(180), description: optionalText(5000), issuer: optionalText(180), achievedAt: day.nullable().optional(), url, sortOrder: order });
export const languageSchema = z.object({ name: text(100), proficiency: z.enum(['BASIC', 'CONVERSATIONAL', 'PROFESSIONAL', 'FLUENT', 'NATIVE']).default('PROFESSIONAL'), sortOrder: order });
export const referenceSchema = z.object({ name: text(160), title: optionalText(160), organization: optionalText(180), email: z.union([z.email(), z.literal('')]).nullable().optional(), phone: z.string().trim().max(32).nullable().optional(), sortOrder: order });
export const sectionsOrderSchema = z.object({ expectedVersion: z.number().int().positive(), sections: z.array(z.object({ type: z.enum(['SUMMARY', 'EDUCATION', 'EXPERIENCE', 'PROJECTS', 'SKILLS', 'CERTIFICATIONS', 'ACHIEVEMENTS', 'LANGUAGES', 'REFERENCES']), visible: z.boolean(), sortOrder: z.number().int().min(0) })).length(9) }).superRefine(({ sections }, ctx) => {
  if (new Set(sections.map((section) => section.type)).size !== 9 || new Set(sections.map((section) => section.sortOrder)).size !== 9) ctx.addIssue({ code: 'custom', message: 'Each section and order must appear exactly once.' });
});
export const entryOrderSchema = z.object({ expectedVersion: z.number().int().positive(), entries: z.array(z.object({ id: z.uuid(), sortOrder: z.number().int().min(0) })).min(1).max(100) }).superRefine(({ entries }, ctx) => {
  if (new Set(entries.map((entry) => entry.id)).size !== entries.length || new Set(entries.map((entry) => entry.sortOrder)).size !== entries.length) ctx.addIssue({ code: 'custom', message: 'Entries and order values must be unique.' });
});
export type CvCollection = 'education' | 'experience' | 'projects' | 'skills' | 'certifications' | 'achievements' | 'languages' | 'references';
export const collectionSchemas = { education: educationSchema, experience: experienceSchema, projects: projectSchema, skills: skillSchema, certifications: certificationSchema, achievements: achievementSchema, languages: languageSchema, references: referenceSchema } as const;
