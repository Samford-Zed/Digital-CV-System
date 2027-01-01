export type CvStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
export type CvTemplate = 'PROFESSIONAL' | 'MODERN' | 'ACADEMIC';
export type CvSectionType = 'SUMMARY' | 'EDUCATION' | 'EXPERIENCE' | 'PROJECTS' | 'SKILLS' | 'CERTIFICATIONS' | 'ACHIEVEMENTS' | 'LANGUAGES' | 'REFERENCES';
export type CvCollection = 'education' | 'experience' | 'projects' | 'skills' | 'certifications' | 'achievements' | 'languages' | 'references';
export type CvEntry = { id: string; sortOrder: number; [key: string]: unknown };
export type CvSection = { id: string; type: CvSectionType; visible: boolean; sortOrder: number };
export type CV = { id: string; title: string; professionalSummary: string | null; template: CvTemplate; status: CvStatus; version: number; createdAt: string; updatedAt: string; sections: CvSection[]; education: CvEntry[]; experiences: CvEntry[]; projects: CvEntry[]; skills: CvEntry[]; certifications: CvEntry[]; achievements: CvEntry[]; languages: CvEntry[]; references: CvEntry[] };
export type CVListResponse = { items: CV[]; page: number; pageSize: number; total: number; pageCount: number };
export const cvCollections: { key: CvCollection; title: string; cvKey: keyof CV }[] = [
  { key: 'education', title: 'Education', cvKey: 'education' }, { key: 'experience', title: 'Work experience', cvKey: 'experiences' },
  { key: 'projects', title: 'Projects', cvKey: 'projects' }, { key: 'skills', title: 'Skills', cvKey: 'skills' },
  { key: 'certifications', title: 'Certifications', cvKey: 'certifications' }, { key: 'achievements', title: 'Achievements', cvKey: 'achievements' },
  { key: 'languages', title: 'Languages', cvKey: 'languages' }, { key: 'references', title: 'References', cvKey: 'references' },
];
