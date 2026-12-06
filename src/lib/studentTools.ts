import { CVData, CustomFormatConfig, CustomSection } from '@/types/cv';
import { ensureAllSectionsOrdered, resolveFormatConfig } from '@/lib/latexGenerator';

// ============================================================================
// 1. STUDENT ROLE PRESETS & RELEVANT COURSEWORK CHIPS
// ============================================================================

export interface StudentRolePreset {
  id: 'campus-sde' | 'ai-ml-research' | 'hackathon-oss' | 'offcampus-swe';
  label: string;
  badge: string;
  description: string;
}

export const STUDENT_ROLE_PRESETS: StudentRolePreset[] = [
  {
    id: 'campus-sde',
    label: 'Campus Placement (SDE / Core)',
    badge: 'TPO Approved',
    description: 'College emblem ON, Education + Skills + Projects first, crisp 1-page campus format.',
  },
  {
    id: 'offcampus-swe',
    label: 'Off-Campus SWE Intern',
    badge: 'Global ATS',
    description: "Jake's clean 1-page ATS style, emblem OFF, Projects & Experience highlighted.",
  },
  {
    id: 'ai-ml-research',
    label: 'AI / ML & Research Intern',
    badge: 'AI + Academic',
    description: 'Academic serif look, adds Research / Coursework focus & highlights ML projects.',
  },
  {
    id: 'hackathon-oss',
    label: 'Hackathon & Open-Source Builder',
    badge: 'Builder Mode',
    description: 'Projects & Achievements prioritized + adds Positions of Responsibility (IEEE/FOSS/IEDC).',
  },
];

export const CS_COURSEWORK_CHIPS: string[] = [
  'Data Structures & Algorithms',
  'Operating Systems',
  'Database Management Systems (DBMS)',
  'Computer Networks',
  'Object-Oriented Programming (OOP)',
  'Software Engineering',
  'Compiler Design',
  'Computer Architecture',
  'Machine Learning',
  'Deep Learning & NLP',
  'Linear Algebra & Probability',
  'Distributed Systems',
  'Cloud Computing',
  'Cybersecurity & Cryptography',
];

export function applyStudentRolePreset(cv: CVData, presetId: StudentRolePreset['id']): { nextCv: CVData; summaryNote: string } {
  const existingCustom = [...(cv.customSections || [])];

  if (presetId === 'campus-sde') {
    const baseFmt = resolveFormatConfig({ ...cv, template: 'campus-emblem' });
    const order = ensureAllSectionsOrdered(
      ['summary', 'education', 'skills', 'projects', 'experience', 'achievements', 'competencies', 'currentFocus'],
      existingCustom
    );
    return {
      nextCv: {
        ...cv,
        template: 'custom-studio',
        basics: { ...cv.basics, showLogo: true },
        customFormat: {
          ...baseFmt,
          headerAlign: 'split-logo',
          sectionRule: 'thick-gray',
          sectionOrder: order,
        },
      },
      summaryNote: 'Applied Campus Placement (SDE / Core) layout — Education, Skills & Projects prioritized with college emblem.',
    };
  }

  if (presetId === 'offcampus-swe') {
    const baseFmt = resolveFormatConfig({ ...cv, template: 'jakes-ats' });
    const order = ensureAllSectionsOrdered(
      ['education', 'experience', 'projects', 'skills', 'achievements', 'summary', 'competencies', 'currentFocus'],
      existingCustom
    );
    return {
      nextCv: {
        ...cv,
        template: 'custom-studio',
        basics: { ...cv.basics, showLogo: false },
        customFormat: {
          ...baseFmt,
          headerAlign: 'center',
          fontFamily: 'serif',
          sectionRule: 'thin-line',
          accentColor: '#000000',
          sectionOrder: order,
        },
      },
      summaryNote: "Applied Off-Campus SWE Intern layout — Jake's 1-Page ATS style (no logo, pure black serif rules).",
    };
  }

  if (presetId === 'ai-ml-research') {
    let customList = [...existingCustom];
    const hasResearch = customList.some((c) => /publication|research|paper/i.test(c.heading));
    if (!hasResearch) {
      const researchSec: CustomSection = {
        id: `custom-${Date.now()}`,
        heading: 'Research & Technical Explorations',
        placement: 'main',
        items: [
          {
            id: `item-${Date.now()}`,
            title: 'Independent ML / LLM Experimentation',
            subtitle: 'PyTorch, HuggingFace, Retrieval-Augmented Generation',
            periodOrMeta: '2025 – Present',
            description: '',
            bullets: [
              'Benchmarked transformer inference pipelines and vector-search chunking strategies on technical datasets.',
            ],
          },
        ],
      };
      customList = [...customList, researchSec];
    }
    const baseFmt = resolveFormatConfig({ ...cv, template: 'jakes-ats', customSections: customList });
    const order = ensureAllSectionsOrdered(
      ['summary', 'education', 'projects', 'experience', 'skills', 'achievements', 'competencies', 'currentFocus'],
      customList
    );
    return {
      nextCv: {
        ...cv,
        template: 'custom-studio',
        customSections: customList,
        customFormat: {
          ...baseFmt,
          fontFamily: 'charter',
          sectionRule: 'double-line',
          accentColor: '#1E3A8A',
          sectionOrder: order,
        },
      },
      summaryNote: 'Applied AI / ML & Research Intern layout — Academic Charter font, Double Academic Lines & Research section.',
    };
  }

  // hackathon-oss
  let customList = [...existingCustom];
  const hasPor = customList.some((c) => /responsibility|leadership|community|open.?source|club/i.test(c.heading));
  if (!hasPor) {
    const porSec: CustomSection = {
      id: `custom-${Date.now()}`,
      heading: 'Positions of Responsibility & Communities',
      placement: 'main',
      items: [
        {
          id: `item-${Date.now()}`,
          title: 'Technical Core Member / Open-Source Contributor',
          subtitle: 'College Coding / FOSS / IEEE Student Chapter',
          periodOrMeta: '2024 – Present',
          description: '',
          bullets: [
            'Mentored peers in Git/GitHub workflows, hackathons, and full-stack project sprints.',
          ],
        },
      ],
    };
    customList = [...customList, porSec];
  }
  const baseFmt = resolveFormatConfig({ ...cv, template: 'awesome-cv', customSections: customList });
  const order = ensureAllSectionsOrdered(
    ['summary', 'projects', 'experience', 'achievements', 'skills', 'education', 'competencies', 'currentFocus'],
    customList
  );
  return {
    nextCv: {
      ...cv,
      template: 'custom-studio',
      customSections: customList,
      customFormat: {
        ...baseFmt,
        sectionRule: 'accent-bar',
        accentColor: '#0F766E',
        sectionOrder: order,
      },
    },
    summaryNote: 'Applied Hackathon & Open-Source Builder layout — Projects & Achievements moved to top + Community Leadership section.',
  };
}

// ============================================================================
// 2. JOB DESCRIPTION (JD) ATS KEYWORD MATCHER
// ============================================================================

interface CanonicalKeyword {
  label: string;
  category: 'Languages' | 'Frameworks & Web' | 'AI / Data' | 'Cloud, DevOps & Tools' | 'CS Core & Practices';
  patterns: RegExp[];
}

const TECH_KEYWORD_DICTIONARY: CanonicalKeyword[] = [
  // Languages
  { label: 'Python', category: 'Languages', patterns: [/\bpython\b/i] },
  { label: 'JavaScript', category: 'Languages', patterns: [/\bjavascript\b|\bjs\b|\bes6\b/i] },
  { label: 'TypeScript', category: 'Languages', patterns: [/\btypescript\b|\bts\b/i] },
  { label: 'Java', category: 'Languages', patterns: [/\bjava\b/i] },
  { label: 'C++', category: 'Languages', patterns: [/\bc\+\+|cpp\b/i] },
  { label: 'C', category: 'Languages', patterns: [/\bc programming\b|\bansi c\b|\bc\/c\+\+|\bin c\b/i] },
  { label: 'Go', category: 'Languages', patterns: [/\bgolang\b|\bgo language\b/i] },
  { label: 'Rust', category: 'Languages', patterns: [/\brust\b/i] },
  { label: 'SQL', category: 'Languages', patterns: [/\bsql\b/i] },
  { label: 'Bash / Shell', category: 'Languages', patterns: [/\bbash\b|\bshell script/i] },
  { label: 'HTML/CSS', category: 'Languages', patterns: [/\bhtml5?\b|\bcss3?\b/i] },

  // Frameworks & Web
  { label: 'React', category: 'Frameworks & Web', patterns: [/\breact(?:\.js|js)?\b/i] },
  { label: 'Next.js', category: 'Frameworks & Web', patterns: [/\bnext(?:\.js|js)?\b/i] },
  { label: 'Node.js', category: 'Frameworks & Web', patterns: [/\bnode(?:\.js|js)?\b/i] },
  { label: 'Express.js', category: 'Frameworks & Web', patterns: [/\bexpress(?:\.js|js)?\b/i] },
  { label: 'FastAPI', category: 'Frameworks & Web', patterns: [/\bfastapi\b/i] },
  { label: 'Django', category: 'Frameworks & Web', patterns: [/\bdjango\b/i] },
  { label: 'Flask', category: 'Frameworks & Web', patterns: [/\bflask\b/i] },
  { label: 'Spring Boot', category: 'Frameworks & Web', patterns: [/\bspring(?:\s*boot)?\b/i] },
  { label: 'Tailwind CSS', category: 'Frameworks & Web', patterns: [/\btailwind(?:css)?\b/i] },
  { label: 'REST APIs', category: 'Frameworks & Web', patterns: [/\brest(?:ful)?\s*api/i, /\bapi design\b/i] },
  { label: 'GraphQL', category: 'Frameworks & Web', patterns: [/\bgraphql\b/i] },
  { label: 'WebSockets', category: 'Frameworks & Web', patterns: [/\bwebsockets?\b|\bsocket\.io\b/i] },

  // AI / Data
  { label: 'Machine Learning', category: 'AI / Data', patterns: [/\bmachine learning\b|\bml\b/i] },
  { label: 'Deep Learning', category: 'AI / Data', patterns: [/\bdeep learning\b|\bneural network/i] },
  { label: 'PyTorch', category: 'AI / Data', patterns: [/\bpytorch\b/i] },
  { label: 'TensorFlow', category: 'AI / Data', patterns: [/\btensorflow\b/i] },
  { label: 'Scikit-Learn', category: 'AI / Data', patterns: [/\bscikit[\s-]?learn\b|\bsklearn\b/i] },
  { label: 'LLMs / GenAI', category: 'AI / Data', patterns: [/\bllms?\b|\bgenerative ai\b|\bgenai\b|\blarge language model/i] },
  { label: 'RAG', category: 'AI / Data', patterns: [/\brag\b|\bretrieval[\s-]augmented/i] },
  { label: 'LangChain', category: 'AI / Data', patterns: [/\blangchain\b|\blanggraph\b/i] },
  { label: 'NLP', category: 'AI / Data', patterns: [/\bnlp\b|\bnatural language processing\b/i] },
  { label: 'Computer Vision', category: 'AI / Data', patterns: [/\bcomputer vision\b|\bopencv\b|\bocr\b/i] },
  { label: 'Pandas / NumPy', category: 'AI / Data', patterns: [/\bpandas\b|\bnumpy\b/i] },

  // Cloud, Databases, DevOps & Tools
  { label: 'PostgreSQL', category: 'Cloud, DevOps & Tools', patterns: [/\bpostgres(?:ql)?\b/i] },
  { label: 'MySQL', category: 'Cloud, DevOps & Tools', patterns: [/\bmysql\b/i] },
  { label: 'MongoDB', category: 'Cloud, DevOps & Tools', patterns: [/\bmongodb\b|\bmongoose\b/i] },
  { label: 'Redis', category: 'Cloud, DevOps & Tools', patterns: [/\bredis\b/i] },
  { label: 'Docker', category: 'Cloud, DevOps & Tools', patterns: [/\bdocker\b|\bcontainerization\b/i] },
  { label: 'Kubernetes', category: 'Cloud, DevOps & Tools', patterns: [/\bkubernetes\b|\bk8s\b/i] },
  { label: 'AWS', category: 'Cloud, DevOps & Tools', patterns: [/\baws\b|\bamazon web services\b|\bs3\b|\bec2\b|\blambda\b/i] },
  { label: 'GCP', category: 'Cloud, DevOps & Tools', patterns: [/\bgcp\b|\bgoogle cloud\b/i] },
  { label: 'Azure', category: 'Cloud, DevOps & Tools', patterns: [/\bazure\b/i] },
  { label: 'Git / GitHub', category: 'Cloud, DevOps & Tools', patterns: [/\bgit\b|\bgithub\b|\bversion control\b/i] },
  { label: 'CI/CD', category: 'Cloud, DevOps & Tools', patterns: [/\bci\/cd\b|\bgithub actions\b|\bjenkins\b/i] },
  { label: 'Linux', category: 'Cloud, DevOps & Tools', patterns: [/\blinux\b|\bunix\b|\bubuntu\b/i] },

  // CS Core & Engineering Practices
  { label: 'Data Structures & Algorithms', category: 'CS Core & Practices', patterns: [/\bdata structures\b|\balgorithms\b|\bdsa\b/i] },
  { label: 'OOP', category: 'CS Core & Practices', patterns: [/\boop\b|\boops\b|\bobject[\s-]oriented/i] },
  { label: 'System Design', category: 'CS Core & Practices', patterns: [/\bsystem design\b|\bscalab(?:le|ility)\b|\bdistributed systems\b/i] },
  { label: 'Microservices', category: 'CS Core & Practices', patterns: [/\bmicroservices?\b/i] },
  { label: 'Unit & Automated Testing', category: 'CS Core & Practices', patterns: [/\bunit test|\bpytest\b|\bjest\b|\bplaywright\b|\btdd\b|\btesting\b/i] },
  { label: 'Agile / Scrum', category: 'CS Core & Practices', patterns: [/\bagile\b|\bscrum\b/i] },
];

export interface JdMatchReport {
  matchPercent: number;
  matched: { label: string; category: string }[];
  missing: { label: string; category: string }[];
  totalDetectedInJd: number;
}

export function serializeCvPlainText(cv: CVData): string {
  const parts: string[] = [
    cv.basics.fullName,
    cv.basics.collegeOrTitle,
    cv.basics.summary,
    ...(cv.education || []).flatMap((e) => [e.degree, e.institution, e.score, ...(e.details || [])]),
    ...(cv.experience || []).flatMap((ex) => [ex.role, ex.company, ...ex.bullets]),
    ...(cv.projects || []).flatMap((p) => [p.title, p.techStack, ...p.bullets]),
    ...(cv.skills || []).flatMap((s) => [s.category, s.items]),
    ...(cv.achievements || []).flatMap((a) => [a.title, a.description]),
    cv.softSkills || '',
    cv.currentFocus || '',
    ...(cv.customSections || []).flatMap((cs) => [
      cs.heading,
      ...cs.items.flatMap((it) => [it.title, it.subtitle || '', it.description || '', ...it.bullets]),
    ]),
  ];
  return parts.join(' \n ');
}

export function analyzeJdMatch(cv: CVData, jdText: string): JdMatchReport {
  if (!jdText.trim()) {
    return { matchPercent: 0, matched: [], missing: [], totalDetectedInJd: 0 };
  }
  const cvCorpus = serializeCvPlainText(cv);
  const matched: { label: string; category: string }[] = [];
  const missing: { label: string; category: string }[] = [];

  for (const kw of TECH_KEYWORD_DICTIONARY) {
    const inJd = kw.patterns.some((rx) => rx.test(jdText));
    if (!inJd) continue;
    const inCv = kw.patterns.some((rx) => rx.test(cvCorpus));
    if (inCv) {
      matched.push({ label: kw.label, category: kw.category });
    } else {
      missing.push({ label: kw.label, category: kw.category });
    }
  }

  const total = matched.length + missing.length;
  const matchPercent = total === 0 ? 100 : Math.round((matched.length / total) * 100);
  return {
    matchPercent,
    matched,
    missing,
    totalDetectedInJd: total,
  };
}

// ============================================================================
// 3. BULLET POINT WEAK-TO-STRONG STUDENT COACH (INSTANT XYZ HELPER)
// ============================================================================

export interface BulletCoachFeedback {
  isStrong: boolean;
  issue?: string;
  upgradedSuggestion?: string;
}

const WEAK_PREFIX_MAP: { regex: RegExp; reason: string; replacement: string }[] = [
  { regex: /^worked on\s+/i, reason: 'Starts with passive "Worked on"', replacement: 'Engineered ' },
  { regex: /^helped (?:to\s+|in\s+|with\s+)?/i, reason: 'Starts with vague "Helped"', replacement: 'Collaborated to build ' },
  { regex: /^made (?:a\s+|an\s+|the\s+)?/i, reason: 'Informal starter "Made a"', replacement: 'Developed a ' },
  { regex: /^responsible for\s+/i, reason: 'Passive job-duty phrasing "Responsible for"', replacement: 'Spearheaded ' },
  { regex: /^used\s+([^,]+?)\s+to\s+/i, reason: 'Starts with tool instead of action verb', replacement: 'Implemented $1 workflows to ' },
  { regex: /^this project (?:is|was|uses)\s+/i, reason: 'Describes project instead of YOUR engineering action', replacement: 'Architected a solution that ' },
  { regex: /^i (?:built|made|created|developed|wrote)\s+/i, reason: 'Avoid first-person "I" on ATS resumes', replacement: 'Engineered ' },
  { regex: /^created (?:a\s+|an\s+)?simple\s+/i, reason: 'Avoid underselling your work as "simple"', replacement: 'Built a lightweight ' },
];

const ACTION_VERB_START = /^(?:Engineered|Architected|Built|Developed|Designed|Implemented|Optimized|Simulated|Automated|Created|Deployed|Led|Spearheaded|Reduced|Improved|Integrated|Delivered|Refactored|Configured|Scaled|Streamlined|Orchestrated|Constructed|Benchmarked|Authored|Mentored|Analyzed|Trained|Collaborated)\b/;

export function evaluateStudentBullet(bullet: string, contextTechStack?: string): BulletCoachFeedback {
  const trimmed = bullet.trim();
  if (!trimmed || trimmed.length < 8) return { isStrong: true };

  // 1. Check weak openings
  for (const rule of WEAK_PREFIX_MAP) {
    if (rule.regex.test(trimmed)) {
      let fixed = trimmed.replace(rule.regex, rule.replacement);
      fixed = fixed.charAt(0).toUpperCase() + fixed.slice(1);
      if (!/[.!?]$/.test(fixed)) fixed += '.';
      return {
        isStrong: false,
        issue: `${rule.reason} — Recruiters scan the first word for a strong engineering verb.`,
        upgradedSuggestion: fixed,
      };
    }
  }

  // 2. Check missing action verb at start
  if (!ACTION_VERB_START.test(trimmed)) {
    const cleanRest = trimmed.charAt(0).toLowerCase() + trimmed.slice(1);
    let fixed = `Engineered ${cleanRest}`;
    if (!/[.!?]$/.test(fixed)) fixed += '.';
    return {
      isStrong: false,
      issue: 'Tip: Start with a strong past-tense action verb (Engineered, Built, Optimized, Implemented).',
      upgradedSuggestion: fixed,
    };
  }

  // 3. Check very short bullet without measurable scope or tech detail
  if (trimmed.split(/\s+/).length < 9 && !/\d/.test(trimmed)) {
    const techHint = contextTechStack ? ` using ${contextTechStack.split(',').slice(0, 2).join(' and').trim()}` : '';
    const baseNoDot = trimmed.replace(/[.!?]+$/, '');
    return {
      isStrong: false,
      issue: 'Short bullet — add HOW you built it + measurable impact (e.g., latency, accuracy, users, endpoints).',
      upgradedSuggestion: `${baseNoDot}${techHint} to improve reliability, response speed, and end-user workflow.`,
    };
  }

  return { isStrong: true };
}

// ============================================================================
// 4. AUTO-FIT TO 1 PAGE HELPER
// ============================================================================

export function computeOnePageFitPatch(): Partial<CustomFormatConfig> {
  return {
    pageMargins: 'narrow',
    lineSpacing: 'tight',
    fontSizeScale: 'small',
    density: 'compact',
    ruleThickness: 'thin',
  };
}
