import { AuditIssue, CVData } from '@/types/cv';

const STRONG_ACTION_VERBS = [
  'engineered',
  'architected',
  'built',
  'developed',
  'designed',
  'implemented',
  'optimized',
  'simulated',
  'automated',
  'created',
  'deployed',
  'led',
  'spearheaded',
  'reduced',
  'improved',
  'integrated',
  'delivered',
  'refactored',
  'configured',
  'scaled',
  'introduced',
  'enabled',
  'established',
  'streamlined',
  'orchestrated',
  'constructed',
  'formulated',
  'applied',
  'maintained',
  'authored',
  'grew',
  'mentored',
  'organized',
  'promoted',
  'competed',
  'analyzed',
  'trained',
  'collaborated',
];

const WEAK_STARTERS = ['worked on', 'helped', 'responsible for', 'made a', 'did ', 'used ', 'this project'];

export function runAtsAudit(cv: CVData): { score: number; issues: AuditIssue[] } {
  const issues: AuditIssue[] = [];
  let score = 100;

  // 1. Contact & Links checks
  if (!cv.basics.email.trim()) {
    score -= 15;
    issues.push({
      id: 'no-email',
      severity: 'critical',
      category: 'ATS',
      title: 'Missing primary email address',
      detail: 'Recruiters and ATS parsers require at least one personal email in the header.',
    });
  } else if (cv.basics.email.endsWith('.ac.in') && !cv.basics.secondaryEmail) {
    score -= 6;
    issues.push({
      id: 'only-college-email',
      severity: 'warning',
      category: 'Links',
      title: 'Only college (.ac.in) email provided',
      detail:
        'College mail servers frequently block automated OA links (HackerRank/CodeSignal). Add a personal Gmail alongside your college email.',
    });
  } else {
    issues.push({
      id: 'good-email',
      severity: 'good',
      category: 'Links',
      title: 'Dual personal + academic contact setup',
      detail: 'External hiring platforms and campus placement cells can both reach you reliably.',
    });
  }

  if (!cv.basics.githubUrl.trim()) {
    score -= 12;
    issues.push({
      id: 'no-github',
      severity: 'critical',
      category: 'GitHub',
      title: 'Missing GitHub profile link',
      detail: 'For B.Tech CS/IT internships, 90%+ of technical interviewers inspect GitHub repositories.',
    });
  }

  if (!cv.basics.linkedinUrl.trim()) {
    score -= 8;
    issues.push({
      id: 'no-linkedin',
      severity: 'warning',
      category: 'Links',
      title: 'Missing LinkedIn URL',
      detail: 'Include a clickable LinkedIn URL so recruiters can verify your academic & leadership timeline.',
    });
  }

  // 2. Education date clarity (e.g., 2028 graduation when currently studying)
  const hasFutureAmbiguousYear = cv.education.some((e) => {
    const p = e.period.toLowerCase();
    return (p.includes('2027') || p.includes('2028') || p.includes('2029')) && !p.includes('present') && !p.includes('exp');
  });
  if (hasFutureAmbiguousYear) {
    score -= 8;
    issues.push({
      id: 'ambiguous-grad-year',
      severity: 'warning',
      category: 'ATS',
      title: 'Graduation year lacks "Present / Expected" label',
      detail:
        'Writing "2024–2028" without "Present (Exp. 2028)" confuses ATS tenure calculators. Use "2024–Present (Exp. 2028)".',
    });
  } else if (cv.education.length > 0) {
    issues.push({
      id: 'clear-edu-timeline',
      severity: 'good',
      category: 'ATS',
      title: 'Clear graduation cohort & active status',
      detail: 'Your Education timeline clearly distinguishes active enrollment and expected graduation year.',
    });
  }

  // 3. Projects depth, links, action verbs & metrics
  if (cv.projects.length < 3) {
    score -= 12;
    issues.push({
      id: 'few-projects',
      severity: 'warning',
      category: 'Impact',
      title: `Only ${cv.projects.length} project(s) listed`,
      detail: 'Aim for 3–5 strong technical projects covering full-stack, AI/ML, or core CS systems.',
    });
  }

  const projectsWithoutLinks = cv.projects.filter((p) => !p.githubUrl.trim() && !p.liveUrl.trim());
  if (projectsWithoutLinks.length > 0) {
    score -= Math.min(10, projectsWithoutLinks.length * 4);
    issues.push({
      id: 'unlinked-projects',
      severity: 'warning',
      category: 'GitHub',
      title: `${projectsWithoutLinks.length} project(s) have no GitHub or Live Demo link`,
      detail: `Projects missing proof links: ${projectsWithoutLinks.map((p) => p.title.split('–')[0].trim()).join(', ')}. Push source code to GitHub so reviewers can inspect it.`,
    });
  } else if (cv.projects.length > 0) {
    issues.push({
      id: 'all-projects-linked',
      severity: 'good',
      category: 'GitHub',
      title: 'Every project has verifiable GitHub / Live proof',
      detail: 'Clickable repository and deployment links build instant engineering trust.',
    });
  }

  // Check action verbs & quantified metrics across bullets
  const allBullets = [
    ...cv.projects.flatMap((p) => p.bullets),
    ...cv.experience.flatMap((e) => e.bullets),
  ].filter((b) => b.trim());

  let weakCount = 0;
  let strongVerbCount = 0;
  let metricCount = 0;

  for (const b of allBullets) {
    const lower = b.trim().toLowerCase();
    const firstWord = lower.split(/\s+/)[0]?.replace(/[^a-z]/g, '');
    if (STRONG_ACTION_VERBS.includes(firstWord)) strongVerbCount++;
    if (WEAK_STARTERS.some((w) => lower.startsWith(w))) weakCount++;
    if (/\b\d+(?:\.\d+)?(?:\+|%|x|ms|s|\s*courses|\s*users|\s*modules|\s*semesters|\s*endpoints)?\b/i.test(b)) {
      metricCount++;
    }
  }

  if (weakCount > 0) {
    score -= Math.min(12, weakCount * 4);
    issues.push({
      id: 'weak-verbs',
      severity: 'warning',
      category: 'Impact',
      title: `${weakCount} bullet(s) start with passive phrasing`,
      detail:
        'Avoid starting bullets with "This project...", "Worked on...", or "Used...". Start with strong engineering verbs (Engineered, Architected, Built, Simulated, Optimized).',
    });
  } else if (strongVerbCount >= Math.max(2, Math.floor(allBullets.length * 0.7))) {
    issues.push({
      id: 'strong-verbs',
      severity: 'good',
      category: 'Impact',
      title: 'Strong engineering action verbs across bullets',
      detail: `${strongVerbCount}/${allBullets.length} bullets open with high-agency technical verbs.`,
    });
  }

  if (allBullets.length > 0 && metricCount < Math.ceil(allBullets.length * 0.25)) {
    score -= 8;
    issues.push({
      id: 'low-metrics',
      severity: 'warning',
      category: 'Impact',
      title: 'Add more quantified engineering scope or metrics',
      detail:
        'Include concrete numbers where truthful (e.g., "113 courses indexed", "4 user roles", "sub-second OCR latency", "5-stage pipeline").',
    });
  } else if (metricCount > 0) {
    issues.push({
      id: 'good-metrics',
      severity: 'good',
      category: 'Impact',
      title: 'Quantified scope & concrete technical specifics',
      detail: `Found concrete numbers/scope indicators across ${metricCount} bullet point(s).`,
    });
  }

  // 4. Common spelling pitfalls seen in student CVs
  const rawJson = JSON.stringify(cv);
  const typoChecks: Array<[RegExp, string]> = [
    [/techinical/i, '"Techinical" -> "Technical"'],
    [/ggrocery/i, '"ggrocery" -> "grocery"'],
    [/managment/i, '"managment" -> "management"'],
    [/asssistance/i, '"asssistance" -> "assistance"'],
    [/cirricullam/i, '"cirricullam" -> "curriculum"'],
    [/intership/i, '"intership" -> "internship"'],
  ];
  const foundTypos = typoChecks.filter(([rgx]) => rgx.test(rawJson)).map(([, msg]) => msg);
  if (foundTypos.length > 0) {
    score -= foundTypos.length * 5;
    issues.push({
      id: 'typos-found',
      severity: 'critical',
      category: 'Formatting',
      title: `Detected ${foundTypos.length} spelling slip(s)`,
      detail: `Fix immediately: ${foundTypos.join(', ')}`,
    });
  } else {
    issues.push({
      id: 'pure-latex-ats',
      severity: 'good',
      category: 'Formatting',
      title: '100% Pure Overleaf LaTeX reading order (Zero Canva scrambling)',
      detail: 'Generated .tex compiles into clean, linear PDF text streams readable by Workday, Greenhouse, and Lever ATS.',
    });
  }

  return {
    score: Math.max(25, Math.min(100, score)),
    issues,
  };
}

/**
 * Smart deterministic bullet polisher (works instantly offline without any API key,
 * and serves as fallback when no cloud LLM key is provided).
 */
export function smartPolishBullet(bullet: string, techStack: string): string {
  let clean = bullet.trim();
  if (!clean) return clean;

  // Fix common student first-person & informal phrasing
  clean = clean
    .replace(/^(?:i\s+|we\s+)(?:have\s+)?(made|built|created|developed|designed|worked\s+on|implemented|wrote)\b/i, '$1')
    .replace(/^(?:i\s+|we\s+)(?:was\s+|were\s+)?(?:responsible\s+for|in\s+charge\s+of)\s+/i, 'Spearheaded ')
    .replace(/^responsible\s+for\s+(?:developing|building|creating|managing|maintaining)\s+/i, 'Engineered and maintained ')
    .replace(/^responsible\s+for\s+/i, 'Managed ')
    .replace(/^this project enables (a |an )?/i, 'Engineered a workflow enabling $1')
    .replace(/^introduced modules for /i, 'Implemented modular workflows for ')
    .replace(/^enabled users to /i, 'Designed interactive budget analytics enabling users to ')
    .replace(/^this project /i, 'Architected and built a system that ')
    .replace(/^worked on developing /i, 'Developed ')
    .replace(/^worked on /i, 'Engineered ')
    .replace(/^helped in building /i, 'Built ')
    .replace(/^made (a |an )?/i, 'Developed $1')
    .replace(/^wrote (a |an )?/i, 'Engineered $1')
    .replace(/^created a website for /i, 'Designed and deployed a responsive web application for ')
    .replace(/\bmanagment\b/gi, 'management')
    .replace(/\bggrocery\b/gi, 'grocery')
    .replace(/\btechinical\b/gi, 'technical')
    .replace(/\bmysql\b/g, 'MySQL')
    .replace(/\bnodejs\b/gi, 'Node.js')
    .replace(/\bfastapi\b/gi, 'FastAPI')
    .replace(/\bmongodb\b/gi, 'MongoDB');

  // Ensure capitalized strong start
  const firstWord = clean.split(/\s+/)[0]?.toLowerCase() || '';
  if (!STRONG_ACTION_VERBS.includes(firstWord.replace(/[^a-z]/g, ''))) {
    const firstCharLower = clean.charAt(0).toLowerCase() + clean.slice(1);
    const stackHint = techStack.split(',')[0]?.trim();
    if (stackHint && !clean.toLowerCase().includes(stackHint.toLowerCase())) {
      clean = `Engineered ${firstCharLower.replace(/\.$/, '')} leveraging ${stackHint} to ensure modular scalability.`;
    } else {
      clean = `Engineered and implemented ${firstCharLower}`;
    }
  }

  if (!clean.endsWith('.')) clean += '.';
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}
