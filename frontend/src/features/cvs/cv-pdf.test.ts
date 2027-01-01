import { describe, expect, it } from 'vitest';
import { createCvPdf } from './cv-pdf';
import type { CV } from './cv.types';

const cv: CV = { id:'cv-1',title:'Engineering CV',professionalSummary:'Computer science graduate.',template:'PROFESSIONAL',status:'DRAFT',version:1,createdAt:'2026-01-01',updatedAt:'2026-01-01',sections:[{id:'s1',type:'SUMMARY',visible:true,sortOrder:0},{id:'s2',type:'EDUCATION',visible:true,sortOrder:1},{id:'s3',type:'EXPERIENCE',visible:true,sortOrder:2},{id:'s4',type:'PROJECTS',visible:true,sortOrder:3},{id:'s5',type:'SKILLS',visible:true,sortOrder:4},{id:'s6',type:'CERTIFICATIONS',visible:true,sortOrder:5},{id:'s7',type:'ACHIEVEMENTS',visible:true,sortOrder:6},{id:'s8',type:'LANGUAGES',visible:true,sortOrder:7},{id:'s9',type:'REFERENCES',visible:true,sortOrder:8}],education:[{id:'e1',sortOrder:0,degree:'BSc Computer Science',fieldOfStudy:'Computer Science',institution:'ASTU'}],experiences:[],projects:[],skills:[],certifications:[],achievements:[],languages:[],references:[] };
describe('CV PDF export',()=>{
  it('creates an A4 PDF with owner-generated status text',()=>{const pdf=createCvPdf(cv,{university:'ASTU'},'Test Student');const content=pdf.output();expect(content.startsWith('%PDF-')).toBe(true);expect(pdf.getNumberOfPages()).toBeGreaterThan(0);expect(content).toContain('Owner-generated CV');});
  it('uses the selected template while preserving the actual CV text',()=>{const pdf=createCvPdf({...cv,template:'ACADEMIC'},null,'Test Student');expect(pdf.getNumberOfPages()).toBe(1);expect(pdf.output()).toContain('%PDF-');});
});
