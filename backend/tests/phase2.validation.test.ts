import { describe, expect, it } from 'vitest';
import { assertCvOwnership, assertExpectedVersion } from '../src/modules/cvs/cv.service.js';
import { entryOrderSchema, educationSchema, sectionsOrderSchema } from '../src/modules/cvs/cv.validation.js';
import { detectImage, profileCompleteness, profilePublicProjection, sanitizeImage } from '../src/modules/profiles/profile.service.js';
import { profileInputSchema } from '../src/modules/profiles/profile.validation.js';

describe('Phase 2 profile and CV validation', () => {
  it('keeps student ID and date of birth outside the selectable public projection', () => {
    const profile = { studentId: 'ASTU-100', university: 'ASTU', dateOfBirth: new Date('2000-01-01'), professionalTitle: 'Engineer', publicFields: ['studentId', 'dateOfBirth', 'professionalTitle'] };
    expect(profilePublicProjection(profile)).toEqual({ professionalTitle: 'Engineer' });
    expect(profileCompleteness(null).percentage).toBe(0);
  });
  it('validates profile dates, IDs, and supported public fields', () => {
    const valid = { studentId: 'ASTU-100', university: 'ASTU', dateOfBirth: '2000-01-01', publicFields: ['university'] };
    expect(profileInputSchema.safeParse(valid).success).toBe(true);
    expect(profileInputSchema.safeParse({ ...valid, dateOfBirth: 'not-a-date' }).success).toBe(false);
    expect(profileInputSchema.safeParse({ ...valid, publicFields: ['dateOfBirth'] }).success).toBe(false);
  });
  it('rejects invalid education date ranges and active entries with end dates', () => {
    const base = { institution: 'ASTU', degree: 'BSc', fieldOfStudy: 'CSE', startDate: '2020-01-01', currentlyStudying: false };
    expect(educationSchema.safeParse({ ...base, endDate: '2019-12-31' }).success).toBe(false);
    expect(educationSchema.safeParse({ ...base, currentlyStudying: true, endDate: '2026-01-01' }).success).toBe(false);
  });
  it('validates all section ordering entries and rejects duplicate positions', () => {
    const sections = ['SUMMARY', 'EDUCATION', 'EXPERIENCE', 'PROJECTS', 'SKILLS', 'CERTIFICATIONS', 'ACHIEVEMENTS', 'LANGUAGES', 'REFERENCES'].map((type, sortOrder) => ({ type, sortOrder, visible: true }));
    expect(sectionsOrderSchema.safeParse({ expectedVersion: 1, sections }).success).toBe(true);
    expect(sectionsOrderSchema.safeParse({ expectedVersion: 1, sections: sections.map((item) => ({ ...item, sortOrder: 0 })) }).success).toBe(false);
    expect(entryOrderSchema.safeParse({ expectedVersion: 1, entries: [{ id: 'c65e998f-d6cb-4d49-9608-29f8d7558c6e', sortOrder: 0 }, { id: 'c65e998f-d6cb-4d49-9608-29f8d7558c6e', sortOrder: 1 }] }).success).toBe(false);
  });
  it('enforces owner and optimistic version checks', () => {
    expect(() => assertCvOwnership('student-a', 'student-b')).toThrow('CV not found.');
    expect(() => assertExpectedVersion(3, 4)).toThrow('This CV changed in another session.');
    expect(() => assertCvOwnership('student-a', 'student-a')).not.toThrow();
  });
  it('accepts supported image signatures and rejects mislabeled content', () => {
    expect(detectImage(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))?.mime).toBe('image/png');
    expect(detectImage(Buffer.from([0xff, 0xd8, 0xff, 0x00]))?.mime).toBe('image/jpeg');
    expect(detectImage(Buffer.from('not an image'))).toBeNull();
  });
  it('rejects files that spoof an image signature but cannot decode', async () => {
    await expect(sanitizeImage(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), 'image/png')).rejects.toThrow('damaged or is not a supported image');
  });
});
