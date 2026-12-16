/** Lightweight, transparent keyword matching; no CV data is sent to a search service. */
const STOP = new Set(['a','an','the','for','to','and','or','of','in','my','me','i','want','need','with','cv','cvs','resume','resumes','template','templates','format','formats']);
const SYNONYMS: Record<string, string[]> = {
  college: ['college','student','campus','university','academic','graduate','fresher','entry-level'],
  student: ['student','college','campus','university','academic','graduate','fresher','entry-level'],
  fresher: ['student','graduate','fresher','entry-level','college'],
  software: ['software','developer','engineering','engineer','technology'],
  developer: ['software','developer','engineering','engineer','technology'],
  engineer: ['engineering','engineer','software','developer'],
  ats: ['ats','simple','minimal','single-column'],
};
export function formatMatches(query: string, fields: string[]): boolean {
  const tokens = query.toLowerCase().match(/[a-z0-9-]+/g)?.filter(t => !STOP.has(t)) || [];
  if (!tokens.length) return true;
  const haystack = fields.join(' ').toLowerCase();
  return tokens.every(token => (SYNONYMS[token] || [token]).some(term => haystack.includes(term)));
}
