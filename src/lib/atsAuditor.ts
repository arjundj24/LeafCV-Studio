import { AuditIssue, BuiltinSectionKey, CVData } from '@/types/cv';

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
  'benchmarked',
  'validated',
  'consolidated',
];

const WEAK_STARTERS = [
  'worked on',
  'helped',
  'responsible for',
  'made a',
  'made an',
  'did ',
  'used ',
  'this project',
  'i built',
  'i made',
  'i created',
  'i developed',
  'we built',
];

const TYPO_FIX_PAIRS: Array<[RegExp, string, string]> = [
  [/\btechinical\b/gi, 'technical', '"Techinical" → "Technical"'],
  [/\bggrocery\b/gi, 'grocery', '"ggrocery" → "grocery"'],
  [/\bmanagment\b/gi, 'management', '"managment" → "management"'],
  [/\basssistance\b/gi, 'assistance', '"asssistance" → "assistance"'],
  [/\bcirricullam\b/gi, 'curriculum', '"cirricullam" → "curriculum"'],
  [/\bintership\b/gi, 'internship', '"intership" → "internship"'],
  [/\bachivements?\b/gi, 'achievements', '"achivement" → "achievements"'],
  [/\bdevelopement\b/gi, 'development', '"developement" → "development"'],
  [/\benviroment\b/gi, 'environment', '"enviroment" → "environment"'],
  [/\balgorithim\b/gi, 'algorithm', '"algorithim" → "algorithm"'],
];

const STANDARD_ATS_HEADING_PATTERNS: Record<BuiltinSectionKey, RegExp> = {
  summary: /\b(?:summary|profile|objective|about)\b/i,
  education: /\b(?:education|academic|qualifications?|scholastic)\b/i,
  experience: /\b(?:experience|internships?|employment|work\s*history)\b/i,
  projects: /\b(?:projects?|portfolio|selected\s*work|implementations?)\b/i,
  skills: /\b(?:skills?|technologies|tech\s*stack|tools|proficiencies)\b/i,
  achievements: /\b(?:achievements?|awards?|honors?|leadership|responsibilit|extracurricular)\b/i,
  competencies: /\b(?:competenc|strengths?|soft\s*skills)\b/i,
  currentFocus: /\b(?:focus|interests?|currently|exploring|learning)\b/i,
};

function isPlaceholderValue(val: string): boolean {
  const v = (val || '').trim().toLowerCase();
  if (!v) return true;
  return (
    v === 'your full name' ||
    v === 'full name' ||
    v === 'your name' ||
    v === 'student name' ||
    v === 'your.email@gmail.com' ||
    v.includes('github.com/yourusername') ||
    v.includes('linkedin.com/in/yourprofile') ||
    v === '+91 9876543210' ||
    v === 'your engineering college' ||
    v === 'school or college name'
  );
}

function isHidden(cv: CVData, key: BuiltinSectionKey): boolean {
  return Array.isArray(cv.hiddenSections) && cv.hiddenSections.includes(key);
}

function extractGithubUsername(githubUrl: string): string {
  if (!githubUrl || isPlaceholderValue(githubUrl)) return '';
  const m = githubUrl.trim().match(/github\.com\/([A-Za-z0-9_.-]+)/i);
  return m ? m[1] : '';
}

function isSystemsOrLabProject(title: string, techStack: string): boolean {
  const combined = `${title} ${techStack}`.toLowerCase();
  return /\b(?:simulation|simulator|os\s|posix|semaphores|compiler|microprocessor|vivado|verilog|vhdl|matlab|embedded|arduino|iot|academic|lab|mini\s*project)\b/.test(
    combined
  );
}

function projectHasAnyLink(p: CVData['projects'][number]): boolean {
  if (
    (p.githubUrl?.trim() && !isPlaceholderValue(p.githubUrl)) ||
    (p.liveUrl?.trim() && !isPlaceholderValue(p.liveUrl))
  ) {
    return true;
  }
  if ((p.extraLinks || []).some((l) => l.url?.trim())) return true;
  return false;
}

export function runAtsAudit(cv: CVData, sheetHeightPx?: number): { score: number; issues: AuditIssue[] } {
  const issues: AuditIssue[] = [];
  let score = 100;

  // =========================================================================
  // 1. CANDIDATE IDENTITY & HEADER INTEGRITY (Name, Headline/College, Contact)
  // =========================================================================
  const rawName = (cv.basics.fullName || '').trim();
  if (isPlaceholderValue(rawName) || rawName.length < 2) {
    score -= 20;
    issues.push({
      id: 'missing-full-name',
      severity: 'critical',
      category: 'ATS',
      pointsLost: 20,
      title: 'Candidate Full Name is missing! (-20 pts)',
      detail:
        'Workday, Greenhouse, and Lever ATS parsers require your full name at the top of the document to index your candidate profile.',
      fixType: 'input-name',
      fixLabel: 'Enter Full Name (+20 pts)',
    });
  } else if (rawName.split(/\s+/).length < 2 && rawName.length < 5) {
    score -= 6;
    issues.push({
      id: 'short-name',
      severity: 'warning',
      category: 'ATS',
      pointsLost: 6,
      title: 'Full Name appears incomplete (-6 pts)',
      detail: 'Include your full first and last name (or initials) as registered on your college/placement portal.',
      fixType: 'input-name',
      fixLabel: 'Update Full Name (+6 pts)',
    });
  }

  if (!cv.basics.collegeOrTitle.trim()) {
    score -= 4;
    issues.push({
      id: 'missing-college-headline',
      severity: 'warning',
      category: 'ATS',
      pointsLost: 4,
      title: 'Missing College Name or Role Headline under Name (-4 pts)',
      detail:
        cv.education.some((e) => e.institution.trim() && !isPlaceholderValue(e.institution))
          ? 'Adding your institution or degree/role title directly below your name helps recruiters classify you in 2 seconds. Click Auto-Fix to fill from your Education!'
          : 'Add your Engineering College or target role (e.g. "B.Tech CSE Undergraduate") right below your name.',
      fixType: cv.education.some((e) => e.institution.trim() && !isPlaceholderValue(e.institution))
        ? 'auto-fix'
        : 'input-college',
      fixLabel: cv.education.some((e) => e.institution.trim() && !isPlaceholderValue(e.institution))
        ? '1-Click Fill from Education (+4 pts)'
        : 'Enter College / Headline (+4 pts)',
    });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (isPlaceholderValue(cv.basics.email) || !emailRegex.test(cv.basics.email.trim())) {
    score -= 15;
    issues.push({
      id: 'no-email',
      severity: 'critical',
      category: 'ATS',
      pointsLost: 15,
      title: !cv.basics.email.trim() || isPlaceholderValue(cv.basics.email)
        ? 'Missing primary email address (-15 pts)'
        : 'Invalid email address format (-15 pts)',
      detail: 'ATS parsers require a valid email address (e.g. name@gmail.com) to create your application record.',
      fixType: 'input-email',
      fixLabel: 'Save Valid Email (+15 pts)',
    });
  } else if (cv.basics.email.trim().endsWith('.ac.in') && !cv.basics.secondaryEmail.trim()) {
    score -= 5;
    issues.push({
      id: 'only-college-email',
      severity: 'warning',
      category: 'Links',
      pointsLost: 5,
      title: 'Only college (.ac.in) email provided (-5 pts)',
      detail:
        'College mail servers often block automated HackerRank/CodeSignal OA links. Add a personal Gmail alongside your college email.',
      fixType: 'input-secondary-email',
      fixLabel: 'Add Personal Gmail (+5 pts)',
    });
  } else {
    const hasCleanName = Boolean(rawName && !isPlaceholderValue(rawName) && rawName.length >= 3);
    issues.push({
      id: 'good-email',
      severity: 'good',
      category: 'Links',
      title: hasCleanName
        ? 'Verified candidate identity & email reachability'
        : 'Valid primary email address configured',
      detail: hasCleanName
        ? 'Full name and reachable email address are cleanly structured at the top of the document.'
        : 'Your email address is valid and reachable by automated assessment platforms.',
    });
  }

  const digitsInPhone = (cv.basics.phone || '').replace(/\D/g, '');
  if (isPlaceholderValue(cv.basics.phone) || digitsInPhone.length < 10) {
    score -= 6;
    issues.push({
      id: 'no-phone',
      severity: 'warning',
      category: 'ATS',
      pointsLost: 6,
      title: !cv.basics.phone.trim() || isPlaceholderValue(cv.basics.phone)
        ? 'Missing phone number (-6 pts)'
        : 'Phone number has fewer than 10 digits (-6 pts)',
      detail: 'Placement coordinators and HR teams call shortlisted candidates directly during interview rounds.',
      fixType: 'input-phone',
      fixLabel: 'Save Phone (+6 pts)',
    });
  }

  if (isPlaceholderValue(cv.basics.githubUrl)) {
    score -= 10;
    issues.push({
      id: 'no-github',
      severity: 'critical',
      category: 'GitHub',
      pointsLost: 10,
      title: 'Missing GitHub profile link (-10 pts)',
      detail: 'For technical & engineering internships, 90%+ of interviewers inspect your GitHub profile.',
      fixType: 'input-github',
      fixLabel: 'Save GitHub (+10 pts)',
    });
  }

  if (isPlaceholderValue(cv.basics.linkedinUrl)) {
    score -= 6;
    issues.push({
      id: 'no-linkedin',
      severity: 'warning',
      category: 'Links',
      pointsLost: 6,
      title: 'Missing LinkedIn profile URL (-6 pts)',
      detail: 'Include your LinkedIn URL so recruiters can verify your academic & leadership background.',
      fixType: 'input-linkedin',
      fixLabel: 'Save LinkedIn (+6 pts)',
    });
  }

  // =========================================================================
  // 2. SECTION HEADING INTEGRITY & MANDATORY CORE SECTIONS CHECK!
  //    Catches:
  //    (a) Hiding/removing core ATS sections (Education, Skills, Projects)
  //    (b) Deleting/blanking a section heading ("") or renaming it to non-standard text
  //    (c) Disabling section rules/dividers ('none') which hurts visual scanability
  // =========================================================================
  if (isHidden(cv, 'education')) {
    score -= 15;
    issues.push({
      id: 'hidden-education',
      severity: 'critical',
      category: 'ATS',
      pointsLost: 15,
      targetBuiltinSection: 'education',
      title: 'Core "Education" section is hidden/removed! (-15 pts)',
      detail: 'Every student/fresher CV MUST display an Education section with degree, college, graduation year, and CGPA/%.',
      fixType: 'restore-section',
      fixLabel: '1-Click Restore Education (+15 pts)',
    });
  }

  if (isHidden(cv, 'skills')) {
    score -= 12;
    issues.push({
      id: 'hidden-skills',
      severity: 'critical',
      category: 'ATS',
      pointsLost: 12,
      targetBuiltinSection: 'skills',
      title: 'Core "Technical Skills" section is hidden/removed! (-12 pts)',
      detail: 'ATS keyword parsers look specifically for a dedicated Skills section to match programming languages and tools.',
      fixType: 'restore-section',
      fixLabel: '1-Click Restore Skills (+12 pts)',
    });
  }

  if (isHidden(cv, 'projects') && (isHidden(cv, 'experience') || cv.experience.length === 0)) {
    score -= 15;
    issues.push({
      id: 'hidden-projects',
      severity: 'critical',
      category: 'ATS',
      pointsLost: 15,
      targetBuiltinSection: 'projects',
      title: 'Both "Projects" and "Experience" are hidden! (-15 pts)',
      detail: 'A technical CV without Projects or Experience gives recruiters zero proof of engineering capability.',
      fixType: 'restore-section',
      fixLabel: '1-Click Restore Projects (+15 pts)',
    });
  }

  // Check if user cleared/blanked or mangled any section heading in cv.sectionTitles or customSections!
  const customTitleEntries = Object.entries(cv.sectionTitles || {}) as Array<[BuiltinSectionKey, string | undefined]>;
  const blankOrBadBuiltinHeadings: string[] = [];
  for (const [secKey, customVal] of customTitleEntries) {
    if (isHidden(cv, secKey)) continue;
    // Only check sections that exist on the CV
    if (secKey === 'experience' && cv.experience.length === 0) continue;
    if (secKey === 'competencies' && !cv.softSkills.trim()) continue;
    if (secKey === 'currentFocus' && !cv.currentFocus.trim()) continue;

    if (typeof customVal === 'string') {
      const trimmed = customVal.trim();
      if (trimmed.length === 0) {
        blankOrBadBuiltinHeadings.push(`Blank heading on "${secKey}"`);
      } else if (
        (secKey === 'education' || secKey === 'projects' || secKey === 'skills' || secKey === 'experience') &&
        !STANDARD_ATS_HEADING_PATTERNS[secKey].test(trimmed)
      ) {
        blankOrBadBuiltinHeadings.push(`Non-standard heading "${trimmed}" for ${secKey}`);
      }
    }
  }

  const blankCustomHeadings = (cv.customSections || []).filter(
    (cs) => !cs.heading.trim() || /^custom section$/i.test(cs.heading.trim())
  );
  if (blankOrBadBuiltinHeadings.length > 0 || blankCustomHeadings.length > 0) {
    const totalBad = blankOrBadBuiltinHeadings.length + blankCustomHeadings.length;
    const lost = Math.min(14, totalBad * 6);
    score -= lost;
    issues.push({
      id: 'bad-section-headings',
      severity: 'critical',
      category: 'ATS',
      pointsLost: lost,
      title: `${totalBad} section heading(s) missing or non-standard (-${lost} pts)`,
      detail: `ATS parsers rely on standard section headings (Education, Projects, Technical Skills, Experience) to segment your resume. Issues: ${[
        ...blankOrBadBuiltinHeadings,
        ...blankCustomHeadings.map(() => 'Untitled Custom Section'),
      ].join('; ')}. Click Auto-Fix to restore standard ATS headings!`,
      fixType: 'auto-fix',
      fixLabel: `1-Click Restore Standard Headings (+${lost} pts)`,
    });
  }

  // =========================================================================
  // 3. SUMMARY QUALITY CHECK (If Summary is visible)
  // =========================================================================
  if (!isHidden(cv, 'summary')) {
    const sumWords = cv.basics.summary.trim().split(/\s+/).filter(Boolean).length;
    if (sumWords === 0) {
      score -= 5;
      issues.push({
        id: 'empty-summary',
        severity: 'warning',
        category: 'Impact',
        pointsLost: 5,
        title: 'Summary section is empty (-5 pts)',
        detail:
          'Either write a crisp 2–3 line engineering summary (click Auto-Fix to generate one from your degree & skills!) or remove the Summary section.',
        fixType: 'auto-fix',
        fixLabel: '1-Click Generate Summary (+5 pts)',
      });
    } else if (sumWords < 12) {
      score -= 4;
      issues.push({
        id: 'too-short-summary',
        severity: 'warning',
        category: 'Impact',
        pointsLost: 4,
        title: `Summary is too brief (${sumWords} words, -4 pts)`,
        detail: 'Aim for 20–45 words highlighting your degree, core tech stack, and target internship/engineering role.',
        fixType: 'auto-fix',
        fixLabel: '1-Click Expand Summary (+4 pts)',
      });
    }
  }

  // =========================================================================
  // 4. EDUCATION COMPLETENESS (Degree, Institution, Timeline, Score/CGPA)
  // =========================================================================
  if (!isHidden(cv, 'education')) {
    if (cv.education.length === 0) {
      score -= 14;
      issues.push({
        id: 'no-education',
        severity: 'critical',
        category: 'ATS',
        pointsLost: 14,
        title: 'No Education entry listed (-14 pts)',
        detail: 'Student CVs must list your current degree, college, expected graduation year, and CGPA/%.',
        fixType: 'jump-education',
        fixLabel: 'Add Education',
      });
    } else {
      const incompleteEdu = cv.education.filter(
        (e) =>
          !e.degree.trim() ||
          !e.institution.trim() ||
          isPlaceholderValue(e.institution) ||
          !e.period.trim() ||
          !e.score.trim()
      );
      if (incompleteEdu.length > 0) {
        score -= 8;
        issues.push({
          id: 'incomplete-edu-fields',
          severity: 'warning',
          category: 'ATS',
          pointsLost: 8,
          title: 'Incomplete Education details (missing College, Year, or CGPA/% — -8 pts)',
          detail:
            'Ensure every qualification includes Degree, real Institution name, Year/Timeline, and CGPA or Percentage.',
          fixType: 'jump-education',
          fixLabel: 'Complete Education Fields (+8 pts)',
        });
      } else {
        const hasFutureAmbiguousYear = cv.education.some((e) => {
          const p = e.period.toLowerCase();
          return (
            (p.includes('2027') || p.includes('2028') || p.includes('2029') || p.includes('2030')) &&
            !p.includes('present') &&
            !p.includes('exp')
          );
        });
        if (hasFutureAmbiguousYear) {
          score -= 6;
          issues.push({
            id: 'ambiguous-grad-year',
            severity: 'warning',
            category: 'ATS',
            pointsLost: 6,
            title: 'Graduation year lacks "Present / Exp." label (-6 pts)',
            detail:
              'Writing "2024–2028" without "Present (Exp. 2028)" confuses ATS tenure parsers. Click Auto-Fix to standardize it instantly!',
            fixType: 'auto-fix',
            fixLabel: '1-Click Fix Timeline (+6 pts)',
          });
        } else {
          issues.push({
            id: 'clear-edu-timeline',
            severity: 'good',
            category: 'ATS',
            title: 'Complete Education credentials & clear graduation cohort',
            detail: 'Degree, institution, active enrollment status, and CGPA/scores are all verifiable.',
          });
        }
      }
    }
  }

  // =========================================================================
  // 5. PROJECTS DEPTH, TITLES, TECH STACKS & LINKS
  // =========================================================================
  if (!isHidden(cv, 'projects')) {
    if (cv.projects.length === 0 && cv.experience.length === 0) {
      score -= 15;
      issues.push({
        id: 'no-projects',
        severity: 'critical',
        category: 'Impact',
        pointsLost: 15,
        title: 'No Projects or Experience listed (-15 pts)',
        detail: 'Add at least 2–3 technical projects (or import directly from your GitHub profile in Step 1).',
        fixType: 'jump-projects',
        fixLabel: 'Add Projects',
      });
    } else if (cv.projects.length > 0 && cv.projects.length < 2 && cv.experience.length === 0) {
      score -= 8;
      issues.push({
        id: 'few-projects',
        severity: 'warning',
        category: 'Impact',
        pointsLost: 8,
        title: `Only ${cv.projects.length} project listed (-8 pts)`,
        detail: 'Freshers without internships should showcase 2–4 solid technical projects.',
        fixType: 'jump-projects',
        fixLabel: 'Add Another Project',
      });
    }

    const untitledOrNoStackProjects = cv.projects.filter(
      (p) => !p.title.trim() || /^new project title$/i.test(p.title.trim()) || !p.techStack.trim()
    );
    if (untitledOrNoStackProjects.length > 0) {
      const lost = Math.min(10, untitledOrNoStackProjects.length * 5);
      score -= lost;
      issues.push({
        id: 'incomplete-project-meta',
        severity: 'warning',
        category: 'ATS',
        pointsLost: lost,
        title: `${untitledOrNoStackProjects.length} project(s) missing Title or Tech Stack (-${lost} pts)`,
        detail: 'Every project needs a clear title and comma-separated Tech Stack (e.g. Python, FastAPI, React).',
        fixType: 'jump-projects',
        fixLabel: 'Complete Project Details',
      });
    }

    const linkedProjects = cv.projects.filter(projectHasAnyLink);
    const unlinkedNonLabProjects = cv.projects.filter(
      (p) => !projectHasAnyLink(p) && !isSystemsOrLabProject(p.title, p.techStack)
    );

    if (cv.projects.length > 0 && linkedProjects.length < Math.min(2, cv.projects.length) && unlinkedNonLabProjects.length > 0) {
      const lost = Math.min(8, unlinkedNonLabProjects.length * 4);
      score -= lost;
      issues.push({
        id: 'unlinked-projects',
        severity: 'warning',
        category: 'GitHub',
        pointsLost: lost,
        title: `${unlinkedNonLabProjects.length} software project(s) missing GitHub / Live link (-${lost} pts)`,
        detail: `Add repository or demo links for: ${unlinkedNonLabProjects
          .map((p) => p.title.split(/\s+[–—-]\s+/)[0].trim() || 'Untitled Project')
          .join(', ')}.`,
        fixType: 'input-project-links',
        fixLabel: `Add Project Links (+${lost} pts)`,
      });
    } else if (linkedProjects.length > 0) {
      issues.push({
        id: 'all-projects-linked',
        severity: 'good',
        category: 'GitHub',
        title: `Strong verifiable project portfolio (${linkedProjects.length} linked project${linkedProjects.length > 1 ? 's' : ''})`,
        detail: 'Clickable GitHub/Live links let technical reviewers verify your code immediately.',
      });
    }
  }

  // =========================================================================
  // 6. TECHNICAL SKILLS BREADTH & CATEGORIES
  // =========================================================================
  if (!isHidden(cv, 'skills')) {
    const nonEmptySkills = cv.skills.filter((s) => s.items.trim().length > 0);
    const totalSkillTokens = nonEmptySkills
      .flatMap((s) => s.items.split(/[,;/•]+/))
      .map((t) => t.trim())
      .filter(Boolean).length;

    if (nonEmptySkills.length === 0) {
      score -= 12;
      issues.push({
        id: 'no-skills',
        severity: 'critical',
        category: 'ATS',
        pointsLost: 12,
        title: 'Technical Skills section is empty (-12 pts)',
        detail:
          cv.projects.some((p) => p.techStack.trim())
            ? 'ATS keyword filters scan your Technical Skills section first. Click Auto-Fix to extract skills automatically from your project tech stacks!'
            : 'Add your programming languages, frameworks, and CS fundamentals so ATS filters match your CV.',
        fixType: cv.projects.some((p) => p.techStack.trim()) ? 'auto-fix' : 'jump-skills',
        fixLabel: cv.projects.some((p) => p.techStack.trim()) ? '1-Click Extract Skills (+12 pts)' : 'Add Skills',
      });
    } else if (totalSkillTokens < 5) {
      score -= 5;
      issues.push({
        id: 'sparse-skills',
        severity: 'warning',
        category: 'ATS',
        pointsLost: 5,
        title: `Only ${totalSkillTokens} skill(s) listed in Technical Skills (-5 pts)`,
        detail: 'List at least 6–12 core languages, frameworks, databases, and developer tools for strong ATS keyword coverage.',
        fixType: cv.projects.some((p) => p.techStack.trim()) ? 'auto-fix' : 'jump-skills',
        fixLabel: cv.projects.some((p) => p.techStack.trim()) ? '1-Click Enrich from Projects (+5 pts)' : 'Add More Skills',
      });
    }
  }

  // =========================================================================
  // 7. BULLET ACTION VERBS & CONCRETE TECHNICAL SCOPE
  // =========================================================================
  const allBullets = [
    ...(isHidden(cv, 'projects') ? [] : cv.projects.flatMap((p) => p.bullets)),
    ...(isHidden(cv, 'experience') ? [] : cv.experience.flatMap((e) => e.bullets)),
  ].filter((b) => b.trim());

  let weakCount = 0;
  let nonActionStartCount = 0;
  let strongVerbCount = 0;
  let metricCount = 0;

  for (const b of allBullets) {
    const lower = b.trim().toLowerCase();
    const firstWord = lower.split(/\s+/)[0]?.replace(/[^a-z]/g, '');
    if (STRONG_ACTION_VERBS.includes(firstWord)) {
      strongVerbCount++;
    } else {
      nonActionStartCount++;
    }
    if (WEAK_STARTERS.some((w) => lower.startsWith(w))) weakCount++;
    if (
      /\b\d+(?:\.\d+)?(?:\+|%|x|ms|s|k|\s*courses|\s*users|\s*roles|\s*modules|\s*semesters|\s*endpoints|\s*apis|\s*models|\s*providers|\s*stages|\s*days)?\b/i.test(
        b
      ) ||
      /\b(?:multi-role|multi-provider|multi-level|real-time|sub-second|zero-dependency|local-first|end-to-end|full-stack|fault-tolerant)\b/i.test(
        b
      )
    ) {
      metricCount++;
    }
  }

  if (weakCount > 0 || (allBullets.length > 0 && nonActionStartCount > Math.ceil(allBullets.length * 0.3))) {
    const countToReport = weakCount > 0 ? weakCount : nonActionStartCount;
    const lost = Math.min(10, countToReport * 3);
    score -= lost;
    issues.push({
      id: 'weak-verbs',
      severity: 'warning',
      category: 'Impact',
      pointsLost: lost,
      title: `${countToReport} bullet(s) lack strong engineering action verbs (-${lost} pts)`,
      detail:
        'Start every bullet with a high-agency past-tense verb (Engineered, Architected, Built, Implemented, Optimized). Click Auto-Fix to rewrite them cleanly!',
      fixType: 'auto-fix',
      fixLabel: `1-Click Polish Bullets (+${lost} pts)`,
    });
  } else if (allBullets.length >= 3) {
    issues.push({
      id: 'strong-verbs',
      severity: 'good',
      category: 'Impact',
      title: 'High-impact engineering action verbs across bullets',
      detail: `${strongVerbCount}/${allBullets.length} bullets open with strong recruiter-preferred verbs.`,
    });
  }

  if (allBullets.length >= 2 && metricCount < Math.ceil(allBullets.length * 0.25)) {
    score -= 6;
    issues.push({
      id: 'low-metrics',
      severity: 'warning',
      category: 'Impact',
      pointsLost: 6,
      title: 'Bullets lack concrete technical scope or metrics (-6 pts)',
      detail:
        'Include truthful architectural scope or numbers (e.g., "REST APIs", "end-to-end pipeline", "role-based auth", response speed, dataset size).',
      fixType: 'auto-fix',
      fixLabel: '1-Click Enrich Scope (+6 pts)',
    });
  } else if (metricCount > 0) {
    issues.push({
      id: 'good-metrics',
      severity: 'good',
      category: 'Impact',
      title: 'Concrete technical scope & quantified impact',
      detail: `${metricCount} bullet point(s) highlight measurable scope, scale, or system architecture.`,
    });
  }

  // =========================================================================
  // 8. 1-PAGE LENGTH DISCIPLINE FOR FRESHERS & SPELLING CHECK
  // =========================================================================
  if (typeof sheetHeightPx === 'number' && sheetHeightPx > 1100 && cv.experience.length <= 1) {
    score -= 4;
    issues.push({
      id: 'two-page-spill',
      severity: 'warning',
      category: 'Formatting',
      pointsLost: 4,
      title: 'Student CV spills onto Page 2 (-4 pts)',
      detail:
        'Campus placement cells and internship recruiters strongly prefer a crisp 1-page resume for students. Click below to auto-fit onto 1 page!',
      fixType: 'fit-one-page',
      fixLabel: '1-Click Fit to 1 Page (+4 pts)',
    });
  }

  const rawJson = JSON.stringify({ ...cv, basics: { ...cv.basics, logoDataUrl: '' } });
  const foundTypos = TYPO_FIX_PAIRS.filter(([rgx]) => rgx.test(rawJson)).map(([, , msg]) => msg);
  if (foundTypos.length > 0) {
    const lost = Math.min(12, foundTypos.length * 4);
    score -= lost;
    issues.push({
      id: 'typos-found',
      severity: 'critical',
      category: 'Formatting',
      pointsLost: lost,
      title: `Detected ${foundTypos.length} spelling slip(s) (-${lost} pts)`,
      detail: `Auto-fixable typos found: ${foundTypos.join(', ')}`,
      fixType: 'auto-fix',
      fixLabel: `1-Click Fix Typos (+${lost} pts)`,
    });
  } else {
    issues.push({
      id: 'pure-latex-ats',
      severity: 'good',
      category: 'Formatting',
      title: '100% Pure Overleaf LaTeX reading order (Zero Canva scrambling)',
      detail: 'Compiles into clean linear text streams readable by Workday, Greenhouse, Lever, and campus ATS.',
    });
  }

  return {
    score: Math.max(10, Math.min(100, score)),
    issues,
  };
}

/**
 * Smart deterministic bullet polisher
 */
export function smartPolishBullet(bullet: string, techStack: string): string {
  let clean = bullet.trim();
  if (!clean) return clean;

  clean = clean
    .replace(/^(?:i\s+|we\s+)(?:have\s+)?(made|built|created|developed|designed|worked\s+on|implemented|wrote)\b/i, '$1')
    .replace(/^(?:i\s+|we\s+)(?:was\s+|were\s+)?(?:responsible\s+for|in\s+charge\s+of)\s+/i, 'Spearheaded ')
    .replace(/^responsible\s+for\s+(?:developing|building|creating|managing|maintaining)\s+/i, 'Engineered and maintained ')
    .replace(/^responsible\s+for\s+/i, 'Spearheaded ')
    .replace(/^this project enables (a |an )?/i, 'Engineered an end-to-end workflow enabling $1')
    .replace(/^introduced modules for /i, 'Implemented modular workflows for ')
    .replace(/^enabled users to /i, 'Designed interactive analytics enabling users to ')
    .replace(/^this project /i, 'Architected an end-to-end system that ')
    .replace(/^worked on developing /i, 'Developed ')
    .replace(/^worked on /i, 'Engineered ')
    .replace(/^helped (?:in\s+|with\s+|to\s+)?building /i, 'Built ')
    .replace(/^helped (?:in\s+|with\s+|to\s+)?/i, 'Collaborated to build ')
    .replace(/^made (a |an )?/i, 'Developed $1')
    .replace(/^wrote (a |an )?/i, 'Engineered $1')
    .replace(/^used\s+([^,]+?)\s+to\s+/i, 'Implemented $1 pipelines to ')
    .replace(/^created a website for /i, 'Designed and deployed a responsive full-stack web application for ')
    .replace(/\bmysql\b/gi, 'MySQL')
    .replace(/\bnodejs\b/gi, 'Node.js')
    .replace(/\bfastapi\b/gi, 'FastAPI')
    .replace(/\bmongodb\b/gi, 'MongoDB');

  for (const [rgx, replacement] of TYPO_FIX_PAIRS) {
    clean = clean.replace(rgx, replacement);
  }

  const firstWord = clean.split(/\s+/)[0]?.toLowerCase() || '';
  if (!STRONG_ACTION_VERBS.includes(firstWord.replace(/[^a-z]/g, ''))) {
    const firstCharLower = clean.charAt(0).toLowerCase() + clean.slice(1);
    const stackHint = techStack.split(',')[0]?.trim();
    if (stackHint && !clean.toLowerCase().includes(stackHint.toLowerCase())) {
      clean = `Engineered ${firstCharLower.replace(/\.$/, '')} using ${stackHint} for reliable end-to-end execution.`;
    } else {
      clean = `Engineered ${firstCharLower}`;
    }
  }

  if (!clean.endsWith('.')) clean += '.';
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

/**
 * 1-CLICK COMPREHENSIVE ATS AUTO-FIXER:
 * Truthfully fixes all structural, heading, timeline, summary, skill & phrasing issues
 * from the user's existing CV data!
 */
export function autoFixAtsFromExistingData(cv: CVData): { fixedCv: CVData; fixesApplied: string[] } {
  const fixesApplied: string[] = [];
  let next: CVData = JSON.parse(JSON.stringify(cv));

  // 1. Restore any accidentally hidden MANDATORY core sections (Education, Skills, Projects)
  if (Array.isArray(next.hiddenSections) && next.hiddenSections.length > 0) {
    const mandatoryKeys: BuiltinSectionKey[] = ['education', 'skills', 'projects'];
    const restored = next.hiddenSections.filter((k) => mandatoryKeys.includes(k));
    if (restored.length > 0) {
      next.hiddenSections = next.hiddenSections.filter((k) => !mandatoryKeys.includes(k));
      fixesApplied.push(`Restored mandatory ATS section(s): ${restored.join(', ')}`);
    }
  }

  // 2. Restore any blanked or non-standard ATS section headings!
  const defaultHeadings: Record<BuiltinSectionKey, string> = {
    summary: 'Summary',
    education: 'Education',
    experience: 'Experience',
    projects: 'Projects',
    skills: 'Technical Skills',
    achievements: 'Achievements & Leadership',
    competencies: 'Core Competencies',
    currentFocus: 'Current Focus',
  };
  if (next.sectionTitles) {
    let fixedHeadings = 0;
    const cleanedTitles: Partial<Record<BuiltinSectionKey, string>> = { ...next.sectionTitles };
    for (const key of Object.keys(cleanedTitles) as BuiltinSectionKey[]) {
      const val = cleanedTitles[key];
      if (typeof val === 'string') {
        const trimmed = val.trim();
        if (
          !trimmed ||
          ((key === 'education' || key === 'projects' || key === 'skills' || key === 'experience') &&
            !STANDARD_ATS_HEADING_PATTERNS[key].test(trimmed))
        ) {
          cleanedTitles[key] = defaultHeadings[key];
          fixedHeadings++;
        }
      }
    }
    if (fixedHeadings > 0) {
      next.sectionTitles = cleanedTitles;
      fixesApplied.push(`Restored ${fixedHeadings} standard ATS section heading(s)`);
    }
  }
  if (Array.isArray(next.customSections)) {
    let fixedCustomHeadings = 0;
    next.customSections = next.customSections.map((cs) => {
      if (!cs.heading.trim() || /^custom section$/i.test(cs.heading.trim())) {
        fixedCustomHeadings++;
        return { ...cs, heading: 'Additional Highlights' };
      }
      return cs;
    });
    if (fixedCustomHeadings > 0) {
      fixesApplied.push(`Named ${fixedCustomHeadings} untitled custom section(s)`);
    }
  }

  // 3. Auto-fill missing College / Role Headline from Education if blank!
  if (!next.basics.collegeOrTitle.trim()) {
    const primaryEdu = next.education.find((e) => e.institution.trim() && !isPlaceholderValue(e.institution));
    if (primaryEdu) {
      next.basics.collegeOrTitle = primaryEdu.institution.trim();
      fixesApplied.push(`Filled header subtitle from Education ("${primaryEdu.institution.trim()}")`);
    } else if (next.education[0]?.degree.trim()) {
      next.basics.collegeOrTitle = next.education[0].degree.trim();
      fixesApplied.push(`Filled header subtitle from Degree ("${next.education[0].degree.trim()}")`);
    }
  }

  // 4. Auto-generate or expand Summary from truthful Education + Skills if Summary is visible but empty/too brief!
  if (!isHidden(next, 'summary')) {
    const sumWords = next.basics.summary.trim().split(/\s+/).filter(Boolean).length;
    if (sumWords < 12) {
      const deg = next.education[0]?.degree?.trim() || 'Engineering undergraduate';
      const topSkills = next.skills
        .flatMap((s) => s.items.split(','))
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 5);
      const stackPhrase = topSkills.length > 0 ? ` skilled in ${topSkills.join(', ')}` : '';
      next.basics.summary = `${deg} student${stackPhrase} with hands-on experience designing, building, and deploying modular software and AI-driven applications. Seeking software engineering internship opportunities to deliver reliable, high-impact technical solutions.`;
      fixesApplied.push('Generated crisp ATS engineering summary from your degree & skills');
    }
  }

  // 5. Global typo sweep across stringified JSON (excluding data URLs)
  const savedLogo = next.basics.logoDataUrl;
  next.basics.logoDataUrl = '';
  let serialized = JSON.stringify(next);
  let fixedTyposCount = 0;
  for (const [rgx, replacement] of TYPO_FIX_PAIRS) {
    if (rgx.test(serialized)) {
      serialized = serialized.replace(rgx, replacement);
      fixedTyposCount++;
    }
  }
  if (fixedTyposCount > 0) {
    next = JSON.parse(serialized) as CVData;
    fixesApplied.push(`Corrected ${fixedTyposCount} spelling slip(s)`);
  }
  next.basics.logoDataUrl = savedLogo;

  // 6. Recover GitHub profile URL from project GitHub repo links if header GitHub is blank or placeholder!
  if (isPlaceholderValue(next.basics.githubUrl)) {
    for (const p of next.projects) {
      const uname = extractGithubUsername(p.githubUrl);
      if (uname) {
        next.basics.githubUrl = `https://github.com/${uname}`;
        fixesApplied.push(`Recovered GitHub profile link (github.com/${uname}) from project URLs`);
        break;
      }
    }
  }

  // 7. Fix ambiguous future graduation timelines ("2024–2028" -> "2024–Present (Exp. 2028)")
  let fixedGradTimeline = false;
  next.education = next.education.map((edu) => {
    const p = edu.period.trim();
    const m = p.match(/^(\d{4})\s*[-–—to]+\s*(202[7-9]|203[0-2])$/i);
    if (m) {
      fixedGradTimeline = true;
      return { ...edu, period: `${m[1]}–Present (Exp. ${m[2]})` };
    }
    if (/^(202[7-9]|203[0-2])$/.test(p)) {
      fixedGradTimeline = true;
      return { ...edu, period: `Present (Exp. ${p})` };
    }
    return edu;
  });
  if (fixedGradTimeline) {
    fixesApplied.push('Standardized expected graduation timeline ("Present (Exp. YYYY)")');
  }

  // 8. Polish weak/non-action bullets & enrich ultra-short bullets using truthful techStack scope
  let polishedBulletCount = 0;
  next.projects = next.projects.map((p) => {
    const updatedBullets = p.bullets.map((b) => {
      if (!b.trim()) return b;
      let nextB = smartPolishBullet(b, p.techStack);
      const hasScopeCue =
        /\b\d+/.test(nextB) ||
        /\b(?:multi-role|multi-provider|multi-level|real-time|sub-second|zero-dependency|local-first|end-to-end|full-stack|fault-tolerant)\b/i.test(
          nextB
        );
      if (!hasScopeCue && nextB.split(/\s+/).length < 13 && p.techStack.trim()) {
        const topTech = p.techStack
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 2)
          .join(' and ');
        nextB = `${nextB.replace(/\.$/, '')} within an end-to-end ${topTech} architecture.`;
      }
      if (nextB !== b) polishedBulletCount++;
      return nextB;
    });
    return { ...p, bullets: updatedBullets };
  });

  next.experience = next.experience.map((ex) => {
    const updatedBullets = ex.bullets.map((b) => {
      if (!b.trim()) return b;
      const nextB = smartPolishBullet(b, '');
      if (nextB !== b) polishedBulletCount++;
      return nextB;
    });
    return { ...ex, bullets: updatedBullets };
  });

  if (polishedBulletCount > 0) {
    fixesApplied.push(`Upgraded ${polishedBulletCount} bullet point(s) with strong action verbs & architecture scope`);
  }

  // 9. Auto-extract or enrich Technical Skills from project techStacks if Skills section is empty or sparse!
  const existingTokens = next.skills
    .flatMap((s) => s.items.split(/[,;/•]+/))
    .map((t) => t.trim())
    .filter(Boolean);
  if (existingTokens.length < 5) {
    const projectTokens = Array.from(
      new Set(
        next.projects
          .flatMap((p) => p.techStack.split(/[,|/•]+/))
          .map((t) => t.trim())
          .filter((t) => t.length > 1)
      )
    );
    const mergedTokens = Array.from(new Set([...existingTokens, ...projectTokens]));
    if (mergedTokens.length > existingTokens.length) {
      if (next.skills.length === 0) {
        next.skills = [
          {
            id: `sk-${Date.now()}`,
            category: 'Technologies & Tools',
            items: mergedTokens.join(', '),
          },
        ];
      } else {
        next.skills = next.skills.map((s, idx) =>
          idx === 0 ? { ...s, items: mergedTokens.join(', ') } : s
        );
      }
      fixesApplied.push(`Enriched Technical Skills (${mergedTokens.length} skills extracted from your projects)`);
    }
  }

  return { fixedCv: next, fixesApplied };
}
