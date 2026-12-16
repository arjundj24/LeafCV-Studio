import { CVData } from '@/types/cv';
import { BLANK_STUDENT_CV } from '@/lib/sampleData';

// Conservative content merge: do not fabricate skills, dates, degrees or summaries.
// User-entered scalar values win; extracted values only fill blank/starter fields.
export function mergeReferenceContent(prev: CVData, raw: unknown): CVData {
  const ext = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {};
  const basics = { ...prev.basics };
  const stringFields = ['fullName','collegeOrTitle','email','secondaryEmail','phone','location','githubUrl','linkedinUrl','leetcodeUrl','portfolioUrl','summary'] as const;
  for (const key of stringFields) {
    const incoming = ext[key];
    const current = basics[key];
    const placeholder = BLANK_STUDENT_CV.basics[key];
    if (typeof incoming === 'string' && incoming.trim() && incoming !== placeholder && (!current.trim() || current === placeholder)) basics[key] = incoming.trim();
    else if (current === placeholder && placeholder.trim()) basics[key] = '';
  }
  const existingLinks = Array.isArray(basics.extraLinks) ? [...basics.extraLinks] : [];
  if (Array.isArray(ext.extraLinks)) for (const item of ext.extraLinks) {
    if (item && typeof item.url === 'string' && typeof item.label === 'string' && !existingLinks.some(x => x.url.toLowerCase() === item.url.toLowerCase())) existingLinks.push(item);
  }
  basics.extraLinks = existingLinks;
  function mergeRows<T extends {id: string}>(current: T[], defaults: T[], incoming: unknown): T[] {
    const matchesDefault = (x: T) => defaults.some(y => JSON.stringify(x) === JSON.stringify(y));
    const result = current.filter(x => !matchesDefault(x));
    if (!Array.isArray(incoming)) return result;
    const fingerprint = (x: T) => JSON.stringify(Object.fromEntries(Object.entries(x).filter(([key]) => key !== "id")));
    for (const item of incoming) {
      if (!item || typeof item !== 'object' || typeof item.id !== 'string') continue;
      if (!result.some(x => fingerprint(x) === fingerprint(item))) result.push(item);
    }
    return result;
  }
  const fill = (current: string, placeholder: string, value: unknown) => typeof value === 'string' && value.trim() && (!current.trim() || current === placeholder) ? value.trim() : current === placeholder ? '' : current;
  return {
    ...prev, basics,
    education: mergeRows(prev.education, BLANK_STUDENT_CV.education, ext.education),
    experience: mergeRows(prev.experience, BLANK_STUDENT_CV.experience, ext.experience),
    projects: mergeRows(prev.projects, BLANK_STUDENT_CV.projects, ext.projects),
    skills: mergeRows(prev.skills, BLANK_STUDENT_CV.skills, ext.skills),
    achievements: mergeRows(prev.achievements, BLANK_STUDENT_CV.achievements, ext.achievements),
    softSkills: fill(prev.softSkills, BLANK_STUDENT_CV.softSkills, ext.softSkills),
    currentFocus: fill(prev.currentFocus, BLANK_STUDENT_CV.currentFocus, ext.currentFocus),
  };
}
