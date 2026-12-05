export type TemplateId =
  | 'campus-emblem'
  | 'jakes-ats'
  | 'iit-placement'
  | 'deedy-twocol'
  | 'awesome-cv'
  | 'custom-studio';

export type BuiltinSectionKey =
  | 'summary'
  | 'education'
  | 'experience'
  | 'projects'
  | 'skills'
  | 'achievements'
  | 'competencies'
  | 'currentFocus';

// SectionKey can be any built-in section OR a custom user-created section ID like "custom-173..."
export type SectionKey = BuiltinSectionKey | `custom-${string}`;

export interface CustomFormatConfig {
  layoutColumns: 'single' | 'two-left' | 'two-right';
  headerAlign: 'left' | 'center' | 'split-logo';
  fontFamily: 'sans' | 'serif' | 'charter';
  accentColor: string; // Hex e.g. '#1A3688', '#0F766E', '#DC2626', '#000000'
  sectionRule: 'thick-gray' | 'thin-line' | 'accent-bar' | 'shaded-box' | 'none';
  density: 'compact' | 'balanced' | 'spacious';
  sectionOrder: SectionKey[];
  importedCustomTex?: string;
}

export interface ProfileLinkItem {
  id: string;
  label: string;
  url: string;
}

export interface ExtraDetailPair {
  id: string;
  label: string;
  value: string;
}

export interface EducationItem {
  id: string;
  degree: string;
  institution: string;
  period: string;
  score: string;
  details?: string[]; // Optional coursework, honors, thesis, rank, or extra bullets!
}

export interface ProjectItem {
  id: string;
  title: string;
  techStack: string;
  period?: string;
  githubUrl: string;
  liveUrl: string;
  extraLinks?: ProfileLinkItem[];
  bullets: string[];
}

export interface SkillGroup {
  id: string;
  category: string;
  items: string;
}

export interface AchievementItem {
  id: string;
  title: string;
  subtitleOrDate?: string;
  description: string;
  bullets?: string[]; // Optional multi-bullet points under an achievement!
  linkUrl?: string;
}

export interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  period: string;
  location: string;
  linkUrl?: string;
  bullets: string[];
}

export interface CustomSectionEntry {
  id: string;
  title: string; // e.g. "AWS Certified Cloud Practitioner" or "Volunteer Coordinator"
  subtitle?: string; // e.g. "Amazon Web Services" or "NSS Unit"
  periodOrMeta?: string; // e.g. "2026" or "Kerala, India"
  linkLabel?: string; // e.g. "Verify Credential"
  linkUrl?: string;
  description: string; // Paragraph description
  bullets: string[]; // Unlimited bullet list items!
}

export interface CustomSection {
  id: `custom-${string}`;
  heading: string; // User-editable header e.g. "Certifications", "Publications", "Positions of Responsibility", "Extracurriculars", "Languages"
  placement?: 'main' | 'sidebar'; // For 2-column templates
  items: CustomSectionEntry[];
}

export interface CVData {
  template: TemplateId;
  customFormat?: CustomFormatConfig;
  sectionTitles?: Partial<Record<BuiltinSectionKey, string>>; // Optional custom header rename for built-in sections too!
  basics: {
    fullName: string;
    collegeOrTitle: string;
    email: string;
    secondaryEmail: string;
    phone: string;
    location: string;
    githubUrl: string;
    linkedinUrl: string;
    leetcodeUrl: string;
    portfolioUrl: string;
    extraLinks?: ProfileLinkItem[];
    extraDetails?: ExtraDetailPair[]; // e.g. Roll No, DOB, Languages, Citizenship if college format requires it
    showLogo: boolean;
    logoDataUrl: string;
    summary: string;
  };
  education: EducationItem[];
  experience: ExperienceItem[];
  projects: ProjectItem[];
  skills: SkillGroup[];
  achievements: AchievementItem[];
  customSections?: CustomSection[];
  softSkills: string;
  currentFocus: string;
}

export interface AuditIssue {
  id: string;
  severity: 'critical' | 'warning' | 'good';
  category: 'ATS' | 'GitHub' | 'Impact' | 'Formatting' | 'Links';
  title: string;
  detail: string;
  fixAction?: string;
}

export interface GitHubImportedRepo {
  name: string;
  description: string;
  htmlUrl: string;
  homepage: string;
  language: string;
  topics: string[];
  stars: number;
  updatedAt: string;
  suggestedTitle: string;
  suggestedStack: string;
  suggestedBullets: string[];
}

export type ImportedSourceType =
  | 'github'
  | 'leetcode'
  | 'hackerrank'
  | 'codeforces'
  | 'linkedin'
  | 'website';

export interface UniversalImportResult {
  platform: ImportedSourceType;
  platformLabel: string;
  profileUrl: string;
  displayName?: string;
  headlineOrBio?: string;
  location?: string;
  portfolioUrl?: string;
  shouldLinkOnCv: boolean;
  recruiterAdvice: string[];
  statsSummary?: string;
  suggestedAchievements: Array<{
    title: string;
    description: string;
    linkUrl?: string;
  }>;
  suggestedSkills: string[];
  repos?: GitHubImportedRepo[];
}
