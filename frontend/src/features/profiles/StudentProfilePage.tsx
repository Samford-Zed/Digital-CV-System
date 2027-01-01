import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Camera, Check, LockKeyhole, Save, ShieldCheck, Trash2, UserRound } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../../lib/api';
import { useAuth } from '../../stores/auth';

const publicOptions = [
  ['university', 'University'], ['faculty', 'Faculty'], ['department', 'Department'], ['program', 'Program'], ['degreeType', 'Degree'], ['graduationYear', 'Graduation year'],
  ['location', 'Location'], ['professionalTitle', 'Professional title'], ['professionalSummary', 'Professional summary'], ['profilePhoto', 'Profile photo'], ['githubUrl', 'GitHub'], ['linkedinUrl', 'LinkedIn'], ['portfolioUrl', 'Portfolio'],
] as const;
type PublicField = typeof publicOptions[number][0];
type Profile = { id: string; studentId: string; university: string; faculty: string | null; department: string | null; program: string | null; degreeType: string | null; graduationYear: number | null; dateOfBirth: string | null; location: string | null; professionalTitle: string | null; professionalSummary: string | null; profilePhoto: string | null; githubUrl: string | null; linkedinUrl: string | null; portfolioUrl: string | null; publicFields: PublicField[] };
type ProfileForm = { studentId:string;university:string;faculty:string;department:string;program:string;degreeType:string;graduationYear:string;dateOfBirth:string;location:string;professionalTitle:string;professionalSummary:string;githubUrl:string;linkedinUrl:string;portfolioUrl:string;publicFields:PublicField[] };
type ProfileEnvelope = { profile: Profile | null; completeness: { percentage: number; missing: string[] } };
const blank: ProfileForm = { studentId: '', university: '', faculty: '', department: '', program: '', degreeType: '', graduationYear: '', dateOfBirth: '', location: '', professionalTitle: '', professionalSummary: '', githubUrl: '', linkedinUrl: '', portfolioUrl: '', publicFields: [] };
function asForm(profile: Profile): ProfileForm { return { studentId: profile.studentId, university: profile.university, faculty: profile.faculty ?? '', department: profile.department ?? '', program: profile.program ?? '', degreeType: profile.degreeType ?? '', graduationYear: profile.graduationYear?.toString() ?? '', dateOfBirth: profile.dateOfBirth?.slice(0, 10) ?? '', location: profile.location ?? '', professionalTitle: profile.professionalTitle ?? '', professionalSummary: profile.professionalSummary ?? '', githubUrl: profile.githubUrl ?? '', linkedinUrl: profile.linkedinUrl ?? '', portfolioUrl: profile.portfolioUrl ?? '', publicFields: profile.publicFields } }
type FieldErrors = Partial<Record<keyof ProfileForm, string>>;
const linkFields = ['githubUrl', 'linkedinUrl', 'portfolioUrl'] as const;
const linkError = 'Enter a full URL starting with https:// or http://, or leave this field blank.';

function validate(form: ProfileForm): FieldErrors {
  const errors: FieldErrors = {};
  if (!form.studentId.trim()) errors.studentId = 'Enter your student ID.';
  if (!form.university.trim()) errors.university = 'Enter your university.';
  for (const field of linkFields) {
    const value = form[field].trim();
    if (value && (!/^https?:\/\//i.test(value) || !URL.canParse(value))) errors[field] = linkError;
  }
  return errors;
}

function profileErrors(error: unknown): FieldErrors {
  const response = (error as { response?: { data?: { error?: {
    code?: string;
    message?: string;
    details?: { path?: unknown[]; message?: string }[];
  } } } }).response?.data?.error;
  if (response?.code === 'STUDENT_ID_EXISTS') return { studentId: response.message };
  const errors: FieldErrors = {};
  if (!Array.isArray(response?.details)) return errors;
  for (const issue of response.details) {
    const field = issue.path?.[0];
    if (typeof field !== 'string' || !Object.hasOwn(blank, field)) continue;
    const key = field as keyof ProfileForm;
    errors[key] ??= linkFields.some((link) => link === key) ? linkError : issue.message;
  }
  return errors;
}

export function StudentProfilePage() {
  const user = useAuth((state) => state.user); const client = useQueryClient();
  const query = useQuery({ queryKey: ['student-profile'], queryFn: async () => (await api.get<{ data: ProfileEnvelope }>('/profiles/me')).data.data });
  const [form, setForm] = useState<ProfileForm>(blank); const [saving, setSaving] = useState(false); const [photoUrl, setPhotoUrl] = useState(''); const [uploading, setUploading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const profile = query.data?.profile ?? null;
  useEffect(() => { if (profile) setForm(asForm(profile)); }, [profile]);
  useEffect(() => {
    if (!profile?.profilePhoto) { setPhotoUrl(''); return; }
    let url = '';
    void api.get('/profiles/me/photo', { responseType: 'blob' }).then(({ data }) => { url = URL.createObjectURL(data as Blob); setPhotoUrl(url); }).catch(() => setPhotoUrl(''));
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [profile?.profilePhoto]);
  function set<K extends keyof ProfileForm>(key: K, value: ProfileForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => ({ ...current, [key]: undefined }));
  }
  function showErrors(errors: FieldErrors) {
    setFieldErrors(errors);
    const first = Object.keys(errors)[0];
    if (first) requestAnimationFrame(() => document.getElementById(`profile-${first}`)?.focus());
  }
  function togglePublic(field: PublicField) { setForm((current) => ({ ...current, publicFields: current.publicFields.includes(field) ? current.publicFields.filter((item) => item !== field) : [...current.publicFields, field] })); }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const errors = validate(form);
    showErrors(errors);
    if (Object.keys(errors).length) return;
    setSaving(true);
    try {
      const response = await api.put<{ data: ProfileEnvelope }>('/profiles/me', {
        ...form,
        graduationYear: form.graduationYear ? Number(form.graduationYear) : null,
        dateOfBirth: form.dateOfBirth || null,
        githubUrl: form.githubUrl.trim(),
        linkedinUrl: form.linkedinUrl.trim(),
        portfolioUrl: form.portfolioUrl.trim(),
      });
      client.setQueryData(['student-profile'], response.data.data);
      void client.invalidateQueries({ queryKey: ['student-dashboard'] });
      toast.success('Profile saved.');
    } catch (error: unknown) {
      const errors = profileErrors(error);
      if (Object.keys(errors).length) showErrors(errors);
      else toast.error(apiMessage(error, 'Could not save your profile.'));
    } finally {
      setSaving(false);
    }
  }
  async function uploadPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; if (!file) return;
    if (!profile) { toast.error('Save your profile before uploading a photo.'); event.target.value = ''; return; }
    const body = new FormData(); body.append('photo', file); setUploading(true);
    try { const response = await api.post<{ data: { profile: Profile } }>('/profiles/me/photo', body, { headers: { 'Content-Type': 'multipart/form-data' } }); client.setQueryData<ProfileEnvelope>(['student-profile'], (current) => current ? { ...current, profile: response.data.data.profile } : current); toast.success('Profile photo updated.'); }
    catch (error: unknown) { toast.error(apiMessage(error, 'Could not upload this image.')); }
    finally { setUploading(false); event.target.value = ''; }
  }
  async function removePhoto() {
    try { const response = await api.delete<{ data: { profile: Profile } }>('/profiles/me/photo'); client.setQueryData<ProfileEnvelope>(['student-profile'], (current) => current ? { ...current, profile: response.data.data.profile } : current); toast.success('Profile photo removed.'); }
    catch (error: unknown) { toast.error(apiMessage(error, 'Could not remove the photo.')); }
  }

  if (query.isLoading) return <div className="phase-skeleton" aria-label="Loading profile"/>;
  if (query.isError) return <div className="phase-empty"><h2>Profile could not be loaded</h2><p>Check the connection and try again.</p><button className="button button-outline" onClick={() => void query.refetch()}>Retry</button></div>;
  const completeness = query.data?.completeness ?? { percentage: 0, missing: [] };
  return <div className="phase-page">
    <div className="phase-heading"><div><span className="section-kicker">STUDENT PROFILE</span><h1>My Profile</h1><p>Maintain your academic and professional details.</p></div><div className="completion-chip"><strong>{completeness.percentage}%</strong><span>complete</span></div></div>
    <section className="profile-hero panel"><div className="profile-photo">{photoUrl ? <img src={photoUrl} alt={`${user?.firstName ?? 'Student'} profile`}/> : <span>{user?.firstName?.[0]}{user?.lastName?.[0]}</span>}</div><div className="profile-hero-copy"><h2>{user?.firstName} {user?.lastName}</h2><p>{form.professionalTitle || 'Add a professional title'}</p><small><LockKeyhole size={13}/> Your institutional details and date of birth remain private.</small></div><label className="button button-outline photo-picker"><Camera size={16}/>{uploading ? 'Uploading…' : 'Change photo'}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadPhoto} disabled={uploading}/></label>{profile?.profilePhoto&&<button className="icon-button danger-icon" onClick={removePhoto} aria-label="Remove profile photo"><Trash2 size={16}/></button>}</section>
    <form className="phase-page" noValidate onSubmit={(event) => void save(event)}>
    <div className="profile-grid">
      <section className="panel form-panel"><div className="panel-title"><span className="phase-icon"><UserRound size={18}/></span><div><h2>Personal and professional</h2><p>Information used to present your profile.</p></div></div><div className="profile-form-grid">
        <Field label="Student ID" required name="studentId" error={fieldErrors.studentId} value={form.studentId} onChange={(v) => set('studentId', v)}/><Field label="University" required name="university" error={fieldErrors.university} value={form.university} onChange={(v) => set('university', v)}/><Field label="Faculty" name="faculty" error={fieldErrors.faculty} value={form.faculty} onChange={(v) => set('faculty', v)}/><Field label="Department" name="department" error={fieldErrors.department} value={form.department} onChange={(v) => set('department', v)}/><Field label="Academic program" name="program" error={fieldErrors.program} value={form.program} onChange={(v) => set('program', v)}/><Field label="Degree type" name="degreeType" error={fieldErrors.degreeType} value={form.degreeType} onChange={(v) => set('degreeType', v)} placeholder="BSc, MSc…"/><Field label="Graduation year" name="graduationYear" error={fieldErrors.graduationYear} value={form.graduationYear} onChange={(v) => set('graduationYear', v)} type="number"/><Field label="Date of birth (optional, private)" name="dateOfBirth" error={fieldErrors.dateOfBirth} value={form.dateOfBirth} onChange={(v) => set('dateOfBirth', v)} type="date"/><Field label="Location" name="location" error={fieldErrors.location} value={form.location} onChange={(v) => set('location', v)}/><Field label="Professional title" name="professionalTitle" error={fieldErrors.professionalTitle} value={form.professionalTitle} onChange={(v) => set('professionalTitle', v)} placeholder="Software engineering student"/>
      </div><label className="phase-field">Professional summary<textarea id="profile-professionalSummary" aria-invalid={Boolean(fieldErrors.professionalSummary)} aria-describedby={fieldErrors.professionalSummary ? "profile-professionalSummary-error" : undefined} rows={5} maxLength={5000} value={form.professionalSummary} onChange={(event) => set('professionalSummary', event.target.value)} placeholder="Summarize your interests, strengths, and career direction."/>{fieldErrors.professionalSummary && <span className="profile-field-error" id="profile-professionalSummary-error" role="alert">{fieldErrors.professionalSummary}</span>}</label></section>
      <section className="panel form-panel"><div className="panel-title"><span className="phase-icon"><ShieldCheck size={18}/></span><div><h2>Links and privacy</h2><p>Links are optional. Use full URLs, such as https://github.com/your-name.</p></div></div><div className="profile-form-grid"><Field label="GitHub URL" name="githubUrl" error={fieldErrors.githubUrl} value={form.githubUrl} onChange={(v) => set('githubUrl', v)} type="url" placeholder="https://github.com/…"/><Field label="LinkedIn URL" name="linkedinUrl" error={fieldErrors.linkedinUrl} value={form.linkedinUrl} onChange={(v) => set('linkedinUrl', v)} type="url" placeholder="https://linkedin.com/in/…"/><Field label="Portfolio URL" name="portfolioUrl" error={fieldErrors.portfolioUrl} value={form.portfolioUrl} onChange={(v) => set('portfolioUrl', v)} type="url" placeholder="https://…"/></div><div className="privacy-select"><h3>Selectable public fields</h3><p>Student ID and date of birth are always private.</p><div className="public-field-list">{publicOptions.map(([key, label])=><label key={key}><input type="checkbox" checked={form.publicFields.includes(key)} onChange={()=>togglePublic(key)}/><span>{label}</span></label>)}</div></div></section>
    </div>
    {completeness.missing.length>0&&<section className="suggestion-strip"><strong>Profile suggestions</strong><span>{completeness.missing.slice(0,4).join(' · ')}</span></section>}
    <div className="form-actions"><button className="button button-primary" type="submit" disabled={saving}><Save size={16}/>{saving?'Saving…':'Save profile'}</button>{profile&&<span><Check size={15}/> Changes save only when you select Save profile.</span>}</div>
    </form>
  </div>;
}
function Field({ name, label, value, onChange, error, type = 'text', placeholder, required = false }: {
  name: keyof ProfileForm;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  type?: string;
  placeholder?: string;
  required?: boolean;
}) {
  const id = `profile-${name}`;
  return <label className="phase-field">
    <span>{label}{required && <b aria-hidden="true"> *</b>}</span>
    <input id={id} required={required} type={type} value={value} placeholder={placeholder}
      aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined}
      onChange={(event) => onChange(event.target.value)}/>
    {error && <span className="profile-field-error" id={`${id}-error`} role="alert">{error}</span>}
  </label>;
}
function apiMessage(error: unknown, fallback: string) { return (error as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message ?? fallback; }
