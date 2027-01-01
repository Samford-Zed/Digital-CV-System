import { jsPDF } from 'jspdf';
import type { CV, CvCollection, CvEntry } from './cv.types';

function asText(value: unknown) { if (Array.isArray(value)) return value.map(String).join(' · '); return value == null ? '' : String(value); }
function entryLine(collection: CvCollection, entry: CvEntry) {
  const main: Record<CvCollection, string> = { education: 'degree', experience: 'position', projects: 'title', skills: 'name', certifications: 'name', achievements: 'title', languages: 'name', references: 'name' };
  const secondary: Record<CvCollection, string[]> = { education: ['fieldOfStudy', 'institution'], experience: ['company', 'location'], projects: ['technologies', 'individualContribution', 'description'], skills: ['category', 'proficiency'], certifications: ['issuingOrganization', 'issueDate', 'credentialId'], achievements: ['issuer', 'description', 'achievedAt'], languages: ['proficiency'], references: ['title', 'organization', 'email', 'phone'] };
  return [asText(entry[main[collection]]), ...secondary[collection].map((key) => asText(entry[key])).filter(Boolean)].filter(Boolean);
}
export function createCvPdf(cv: CV, profile: { professionalTitle?: string | null; university?: string } | null, ownerName: string) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: false });
  const margin = 18; const width = 174; let y = 20;
  const modern = cv.template === 'MODERN'; const accent: [number, number, number] = modern ? [37, 99, 235] : cv.template === 'ACADEMIC' ? [15, 23, 42] : [31, 75, 148];
  const ensure = (height: number) => { if (y + height > 274) { doc.addPage(); y = 20; } };
  const wrapped = (value: string, fontSize: number, lineHeight: number, indent = 0) => {
    doc.setFontSize(fontSize); const lines = doc.splitTextToSize(value, width - indent); ensure(lines.length * lineHeight + 1); doc.text(lines, margin + indent, y); y += lines.length * lineHeight;
  };
  doc.setTextColor(...accent); doc.setFont('helvetica', 'bold'); doc.setFontSize(22); wrapped(ownerName, 22, 8);
  if (profile?.professionalTitle) { doc.setTextColor(70, 84, 104); doc.setFont('helvetica', 'normal'); wrapped(profile.professionalTitle, 11, 5); }
  if (profile?.university) { doc.setTextColor(95, 105, 120); wrapped(profile.university, 9, 4.5); }
  y += 2; doc.setDrawColor(...accent); doc.setLineWidth(0.7); doc.line(margin, y, margin + width, y); y += 8;
  const sections = [...cv.sections].sort((a, b) => a.sortOrder - b.sortOrder).filter((section) => section.visible);
  for (const section of sections) {
    const title = section.type === 'SUMMARY' ? 'PROFILE' : section.type;
    const collection = ({ EDUCATION: 'education', EXPERIENCE: 'experience', PROJECTS: 'projects', SKILLS: 'skills', CERTIFICATIONS: 'certifications', ACHIEVEMENTS: 'achievements', LANGUAGES: 'languages', REFERENCES: 'references' } as const)[section.type as Exclude<typeof section.type, 'SUMMARY'>];
    const entries = collection ? cv[collection === 'experience' ? 'experiences' : collection] : [];
    if (section.type !== 'SUMMARY' && entries.length === 0) continue;
    ensure(12); doc.setTextColor(...accent); doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.text(title, margin, y); y += 6;
    if (section.type === 'SUMMARY') { if (cv.professionalSummary) { doc.setTextColor(47, 57, 72); doc.setFont('helvetica', 'normal'); wrapped(cv.professionalSummary, 9.5, 4.8); } }
    else if (collection) for (const entry of entries as CvEntry[]) {
      const lines = entryLine(collection, entry); if (!lines.length) continue;
      ensure(13); doc.setTextColor(31, 41, 55); doc.setFont('helvetica', 'bold'); wrapped(lines[0] ?? '', 9.5, 4.8);
      const details = lines.slice(1).join(' · '); if (details) { doc.setFont('helvetica', 'normal'); doc.setTextColor(79, 91, 108); wrapped(details, 8.8, 4.4, 2); }
      y += 2;
    }
    y += 2;
  }
  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) { doc.setPage(page); doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(108, 120, 139); doc.text('Owner-generated CV · Not independently verified', margin, 287); doc.text(`${page} / ${pages}`, 192, 287, { align: 'right' }); }
  return doc;
}
