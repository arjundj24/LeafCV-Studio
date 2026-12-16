import { BuiltinSectionKey, CustomFormatConfig, CustomSection, CVData, SectionKey } from '@/types/cv';
import { DEFAULT_CUSTOM_FORMAT } from '@/lib/sampleData';

export function escapeLatex(text: string): string {
  if (!text) return '';
  return text
    .replace(/\\/g, '\\textbackslash{}')
    .replace(/&/g, '\\&')
    .replace(/%/g, '\\%')
    .replace(/\$/g, '\\$')
    .replace(/#/g, '\\#')
    .replace(/_/g, '\\_')
    .replace(/\{/g, '\\{')
    .replace(/\}/g, '\\}')
    .replace(/~/g, '\\textasciitilde{}')
    .replace(/\^/g, '\\textasciicircum{}')
    .replace(/–/g, '--')
    .replace(/—/g, '\\textemdash{}')
    .replace(/•/g, '\\textbullet{}');
}

export function cleanUrl(url: string): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('mailto:')) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export function isSectionHidden(cv: CVData, key: BuiltinSectionKey): boolean {
  return Array.isArray(cv.hiddenSections) && cv.hiddenSections.includes(key);
}

const MANDATORY_BUILTIN_ORDER: BuiltinSectionKey[] = [
  'summary',
  'education',
  'experience',
  'projects',
  'skills',
  'achievements',
  'competencies',
  'currentFocus',
];

/**
 * Ensures ALL built-in sections (including Core Competencies & Current Focus) AND any user-created custom sections
 * are always present in `sectionOrder`, even when loading older saved state or switching presets!
 */
export function ensureAllSectionsOrdered(order: SectionKey[], customSections?: CustomSection[]): SectionKey[] {
  const result = [...order];
  for (const bKey of MANDATORY_BUILTIN_ORDER) {
    if (!result.includes(bKey)) {
      result.push(bKey);
    }
  }
  for (const cs of customSections || []) {
    if (!result.includes(cs.id)) {
      const compIdx = result.indexOf('competencies');
      if (compIdx >= 0) {
        result.splice(compIdx, 0, cs.id);
      } else {
        result.push(cs.id);
      }
    }
  }
  return result;
}

export function getSectionHeading(cv: CVData, key: BuiltinSectionKey, fallback: string): string {
  const raw = cv.sectionTitles?.[key];
  if (typeof raw === 'string') return raw;
  return fallback;
}

/**
 * Resolves the effective CustomFormatConfig for ANY chosen preset or Custom Studio!
 */
export function resolveFormatConfig(cv: CVData): CustomFormatConfig {
  const base = cv.customFormat || DEFAULT_CUSTOM_FORMAT;
  const withCustom = (ord: SectionKey[]) => ensureAllSectionsOrdered(ord, cv.customSections);

  const optOverrides: Partial<CustomFormatConfig> = {
    ...(base.ruleThickness ? { ruleThickness: base.ruleThickness } : {}),
    ...(base.headerDivider !== undefined ? { headerDivider: base.headerDivider } : {}),
    ...(base.nameCase ? { nameCase: base.nameCase } : {}),
    ...(base.headingCase ? { headingCase: base.headingCase } : {}),
    ...(base.educationStyle ? { educationStyle: base.educationStyle } : {}),
    ...(base.projectTechStyle ? { projectTechStyle: base.projectTechStyle } : {}),
    ...(base.hideCollegeSubtitle !== undefined ? { hideCollegeSubtitle: base.hideCollegeSubtitle } : {}),
    ...(base.fontSizeScale ? { fontSizeScale: base.fontSizeScale } : {}),
    ...(base.lineSpacing ? { lineSpacing: base.lineSpacing } : {}),
    ...(base.pageMargins ? { pageMargins: base.pageMargins } : {}),
    ...(base.bulletStyle ? { bulletStyle: base.bulletStyle } : {}),
  };

  switch (cv.template) {
    case 'campus-emblem':
      return {
        layoutColumns: 'single',
        headerAlign: 'split-logo',
        fontFamily: 'sans',
        accentColor: '#1A3688',
        sectionRule: 'thick-gray',
        density: 'balanced',
        sectionOrder: withCustom([
          'summary',
          'education',
          'experience',
          'projects',
          'skills',
          'achievements',
          'competencies',
        ]),
        ...optOverrides,
      };
    case 'jakes-ats':
      return {
        layoutColumns: 'single',
        headerAlign: 'center',
        fontFamily: 'serif',
        accentColor: '#000000',
        sectionRule: 'thin-line',
        density: 'compact',
        sectionOrder: withCustom(['education', 'experience', 'projects', 'skills', 'achievements']),
        ...optOverrides,
      };
    case 'iit-placement':
      return {
        layoutColumns: 'single',
        headerAlign: 'split-logo',
        fontFamily: 'sans',
        accentColor: '#0F172A',
        sectionRule: 'shaded-box',
        density: 'compact',
        sectionOrder: withCustom(['education', 'experience', 'projects', 'skills', 'achievements']),
        ...optOverrides,
      };
    case 'deedy-twocol':
      return {
        layoutColumns: 'two-left',
        headerAlign: 'center',
        fontFamily: 'sans',
        accentColor: '#2563EB',
        sectionRule: 'thin-line',
        density: 'compact',
        sectionOrder: withCustom([
          'summary',
          'education',
          'skills',
          'experience',
          'projects',
          'achievements',
          'competencies',
        ]),
        ...optOverrides,
      };
    case 'awesome-cv':
      return {
        layoutColumns: 'single',
        headerAlign: 'left',
        fontFamily: 'sans',
        accentColor: '#DC2626',
        sectionRule: 'accent-bar',
        density: 'balanced',
        sectionOrder: withCustom(['summary', 'experience', 'projects', 'education', 'skills', 'achievements']),
        ...optOverrides,
      };
    case 'custom-studio':
    default:
      return {
        ...base,
        sectionOrder: withCustom(base.sectionOrder),
      };
  }
}

export function generateLatexCode(cv: CVData, hasLogoFile: boolean): string {
  const fmt = resolveFormatConfig(cv);
  const hasUserStyleOverrides =
    Boolean(cv.customFormat?.ruleThickness && cv.customFormat.ruleThickness !== 'medium') ||
    Boolean(cv.customFormat?.headerDivider) ||
    Boolean(cv.customFormat?.fontSizeScale && cv.customFormat.fontSizeScale !== 'normal') ||
    Boolean(cv.customFormat?.lineSpacing && cv.customFormat.lineSpacing !== 'normal') ||
    Boolean(cv.customFormat?.pageMargins && cv.customFormat.pageMargins !== 'standard') ||
    Boolean(cv.customFormat?.bulletStyle && cv.customFormat.bulletStyle !== 'disc');

  if (cv.template === 'jakes-ats' && !hasUserStyleOverrides) {
    return generateJakesAtsLatex(cv);
  }

  if (fmt.layoutColumns === 'two-left' || fmt.layoutColumns === 'two-right') {
    return generateTwoColumnLatex(cv, fmt);
  }
  return generateFlexibleSingleColumnLatex(cv, fmt, hasLogoFile);
}

function buildHeaderLinksLatex(cv: CVData, cmdName = '\\extlink', sep = ' \\textemdash\\ '): string {
  const b = cv.basics;
  const parts: string[] = [];
  if (b.githubUrl) parts.push(`${cmdName}{${cleanUrl(b.githubUrl)}}{GitHub}`);
  if (b.linkedinUrl) parts.push(`${cmdName}{${cleanUrl(b.linkedinUrl)}}{LinkedIn}`);
  if (b.leetcodeUrl) parts.push(`${cmdName}{${cleanUrl(b.leetcodeUrl)}}{LeetCode}`);
  if (b.portfolioUrl) parts.push(`${cmdName}{${cleanUrl(b.portfolioUrl)}}{Portfolio}`);
  for (const ex of b.extraLinks || []) {
    if (ex.label.trim() && ex.url.trim()) {
      parts.push(`${cmdName}{${cleanUrl(ex.url)}}{${escapeLatex(ex.label.trim())}}`);
    }
  }
  return parts.join(sep);
}

function buildExtraHeaderDetailsLatex(cv: CVData, sep = ' \\textbar\\ '): string {
  const extras = (cv.basics.extraDetails || []).filter((d) => d.label.trim() || d.value.trim());
  if (extras.length === 0) return '';
  return extras
    .map((d) =>
      d.label.trim()
        ? `\\textbf{${escapeLatex(d.label.trim())}:} ${escapeLatex(d.value.trim())}`
        : escapeLatex(d.value.trim())
    )
    .join(sep);
}

function renderCustomSectionSingleColLatex(cs: CustomSection): string {
  const validItems = cs.items.filter(
    (it) => it.title.trim() || it.description.trim() || it.bullets.some((b) => b.trim())
  );
  if (validItems.length === 0) return '';

  const body = validItems
    .map((it) => {
      const rightMetaParts: string[] = [];
      if (it.periodOrMeta?.trim()) rightMetaParts.push(escapeLatex(it.periodOrMeta.trim()));
      if (it.linkUrl?.trim()) {
        const lbl = escapeLatex(it.linkLabel?.trim() || 'Link');
        rightMetaParts.push(`\\extlink{${cleanUrl(it.linkUrl)}}{${lbl}}`);
      }
      const rightSide = rightMetaParts.join(' \\textbar\\ ');
      const titleLine = it.title.trim()
        ? it.subtitle?.trim()
          ? `\\projectitem{${escapeLatex(it.title)}}{${escapeLatex(it.subtitle)}}{\\small ${rightSide}}`
          : `\\vspace{2pt}{\\normalsize\\textbf{${escapeLatex(it.title)}}${rightSide ? ` \\hfill {\\small ${rightSide}}` : ''}}\\par\\vspace{1pt}`
        : '';

      const descBlock = it.description.trim()
        ? `\\begin{adjustwidth}{${it.title.trim() ? '0.15in' : '0in'}}{0in}\n{\\small\\color{TextDark}${escapeLatex(
            it.description
          )}\\par}\n\\end{adjustwidth}`
        : '';

      const cleanBullets = it.bullets.filter((bl) => bl.trim());
      const bulletBlock =
        cleanBullets.length > 0
          ? `\\begin{itemize}[leftmargin=0.22in, topsep=1pt, itemsep=1.5pt, parsep=0pt]\n  \\small\n${cleanBullets
              .map((bl) => `  \\item ${escapeLatex(bl)}`)
              .join('\n')}\n\\end{itemize}`
          : '';

      return [titleLine, descBlock, bulletBlock].filter(Boolean).join('\n');
    })
    .join('\n\\vspace{3pt}\n');

  return `\\section*{${escapeLatex(cs.heading || 'Additional Section')}}\n${body}`;
}

function generateFlexibleSingleColumnLatex(cv: CVData, fmt: CustomFormatConfig, hasLogoFile: boolean): string {
  const b = cv.basics;
  const hexNoHash = (fmt.accentColor || '#1A3688').replace('#', '').toUpperCase();
  const isIITBoxed = cv.template === 'iit-placement' || fmt.sectionRule === 'shaded-box';

  const fontPkg =
    fmt.fontFamily === 'sans'
      ? '\\usepackage[default,scale=0.95]{opensans}'
      : fmt.fontFamily === 'charter'
      ? '\\usepackage{charter}'
      : '\\usepackage{lmodern}';

  const margin =
    fmt.pageMargins === 'narrow'
      ? '0.45in'
      : fmt.pageMargins === 'wide'
      ? '0.80in'
      : fmt.density === 'compact'
      ? '0.52in'
      : fmt.density === 'spacious'
      ? '0.75in'
      : '0.65in';

  const docFontPt = fmt.fontSizeScale === 'small' ? '9pt' : fmt.fontSizeScale === 'large' ? '11pt' : '10pt';
  const lineSpreadVal =
    fmt.lineSpacing === 'tight'
      ? '0.98'
      : fmt.lineSpacing === 'relaxed'
      ? '1.16'
      : fmt.density === 'compact'
      ? '1.02'
      : fmt.density === 'spacious'
      ? '1.14'
      : '1.07';

  const rulePt =
    fmt.ruleThickness === 'thin'
      ? '0.45pt'
      : fmt.ruleThickness === 'thick'
      ? '2.6pt'
      : fmt.sectionRule === 'thin-line'
      ? '0.8pt'
      : '1.8pt';

  const headingFontCmd =
    fmt.headingCase === 'titlecase' ? '\\large\\bfseries\\color{AccentColor}' : '\\large\\scshape\\bfseries\\color{AccentColor}';

  let sectionTitleFormat = `\\titleformat{\\section}{\\large\\bfseries\\color{AccentColor}}{}{0em}{}[\\vspace{2pt}{\\color{RuleGray}\\titlerule[${rulePt}]}]`;
  if (fmt.sectionRule === 'thin-line') {
    sectionTitleFormat = `\\titleformat{\\section}{${headingFontCmd}}{}{0em}{}[\\vspace{1pt}{\\color{AccentColor}\\titlerule[${rulePt}]}]`;
  } else if (fmt.sectionRule === 'double-line') {
    sectionTitleFormat = `\\titleformat{\\section}{${headingFontCmd}}{}{0em}{}[\\vspace{1pt}{\\color{AccentColor}\\titlerule[0.8pt]}\\vspace{1.6pt}{\\color{AccentColor}\\titlerule[0.8pt]}]`;
  } else if (fmt.sectionRule === 'dashed-line') {
    sectionTitleFormat = `\\titleformat{\\section}{\\large\\bfseries\\color{AccentColor}}{}{0em}{}[\\vspace{2pt}{\\color{AccentColor}\\titlerule*[0.5pc]{\\textbf{.}}}]`;
  } else if (fmt.sectionRule === 'accent-bar') {
    sectionTitleFormat = `\\titleformat{\\section}{\\large\\bfseries\\color{AccentColor}}{}{0em}{}[\\vspace{2pt}{\\color{AccentColor}\\titlerule[${rulePt}]}]`;
  } else if (fmt.sectionRule === 'shaded-box') {
    sectionTitleFormat = `\\titleformat{\\section}{\\normalsize\\bfseries\\color{AccentColor}}{}{0em}{\\colorbox{ShadeBg}}[\\vspace{-2pt}]`;
  } else if (fmt.sectionRule === 'none') {
    sectionTitleFormat = `\\titleformat{\\section}{\\large\\bfseries\\color{AccentColor}}{}{0em}{}`;
  }

  // Keep custom source heading arrangements consistent between editor and LaTeX.
  if (fmt.sectionHeadingLayout === 'centered-lines') {
    // titlesec appends the heading to the final command. Stretch equal leaders on
    // either side so the text remains centered even when its length changes.
    sectionTitleFormat = `\\newcommand{\\leafsectionlines}[1]{\\makebox[\\linewidth]{\\leaders\\hrule height .55ex depth -.4ex\\hfill\\hspace{.7em}#1\\hspace{.7em}\\leaders\\hrule height .55ex depth -.4ex\\hfill}}\n\\titleformat{\\section}[block]{${headingFontCmd}}{}{0em}{\\leafsectionlines}`;
  } else if (fmt.sectionHeadingLayout === 'centered') {
    sectionTitleFormat = `\\titleformat{\\section}[block]{${headingFontCmd}\\filcenter}{}{0em}{}`;
  } else if (fmt.sectionHeadingLayout === 'left-no-rule') {
    sectionTitleFormat = `\\titleformat{\\section}{${headingFontCmd}}{}{0em}{}`;
  } else if (fmt.sectionHeadingLayout === 'left-leading-rule') {
    sectionTitleFormat = `\\titleformat{\\section}{${headingFontCmd}}{}{0em}{\\rule[.4ex]{1.7cm}{.7pt}\\hspace{.7em}}`;
  }

  const contact1: string[] = [];
  if (b.email) contact1.push(`\\extlink{mailto:${b.email.trim()}}{${escapeLatex(b.email.trim())}}`);
  if (b.secondaryEmail) contact1.push(`\\extlink{mailto:${b.secondaryEmail.trim()}}{${escapeLatex(b.secondaryEmail.trim())}}`);
  if (b.phone) contact1.push(escapeLatex(b.phone.trim()));
  if (b.location?.trim()) contact1.push(escapeLatex(b.location.trim()));
  const contact2 = buildHeaderLinksLatex(cv, '\\extlink', ' \\textbar\\ ');
  const extraDetailsTex = buildExtraHeaderDetailsLatex(cv, ' \\textbar\\ ');

  const useLogo =
    fmt.headerAlign === 'split-logo' &&
    hasLogoFile &&
    (cv.template !== 'campus-emblem' || b.showLogo);

  const formatLatexName = (rawName: string) => {
    if (!rawName) return '';
    if (fmt.nameCase === 'titlecase' && rawName === rawName.toUpperCase()) {
      return rawName
        .toLowerCase()
        .replace(/\b([a-z])([a-z]*)/g, (_, f: string, r: string) =>
          r.length === 0 ? f.toUpperCase() : f.toUpperCase() + r
        );
    }
    return rawName;
  };
  const displayLatexName = escapeLatex(formatLatexName(b.fullName));
  const showCollegeSubtitle = Boolean(b.collegeOrTitle && !fmt.hideCollegeSubtitle);

  let headerTex = '';
  if (fmt.headerAlign === 'center' && !useLogo) {
    headerTex = `\\begin{center}
  {\\fontsize{22}{26}\\selectfont\\textbf{\\textcolor{AccentColor}{${displayLatexName}}}}\\\\[4pt]
  ${showCollegeSubtitle ? `{\\normalsize ${escapeLatex(b.collegeOrTitle)}}\\\\[3pt]\n  ` : ''}{\\small ${[
      ...contact1,
      contact2,
    ]
      .filter(Boolean)
      .join(' \\textbar\\ ')}}${extraDetailsTex ? `\\\\[2pt]\n  {\\footnotesize ${extraDetailsTex}}` : ''}
\\end{center}`;
  } else {
    headerTex = `${useLogo ? '\\begin{minipage}[c]{0.74\\textwidth}' : '\\begin{minipage}[c]{\\textwidth}'}
  {\\fontsize{22}{26}\\selectfont\\textbf{${fmt.nameUsesAccent ? `\\textcolor{AccentColor}{${displayLatexName}}` : displayLatexName}}}\\\\[6pt]
  ${showCollegeSubtitle ? `{\\normalsize ${escapeLatex(b.collegeOrTitle)}}\\\\[3pt]\n  ` : ''}{\\small
    ${contact1.join(' \\textemdash\\ ')}${contact2 ? `\\\\[2pt]\n    ${contact2}` : ''}${
      extraDetailsTex ? `\\\\[2pt]\n    {\\footnotesize ${extraDetailsTex}}` : ''
    }
  }
\\end{minipage}${
      useLogo
        ? `%\n\\hfill\n\\begin{minipage}[c]{0.23\\textwidth}\n  \\raggedleft\n  \\IfFileExists{college_logo.png}{\\includegraphics[width=1.32in]{college_logo.png}}{}\n\\end{minipage}`
        : ''
    }`;
  }

  const sectionMap: Record<string, string> = {
    summary:
      !isSectionHidden(cv, 'summary') && b.summary.trim()
        ? `\\section*{${escapeLatex(getSectionHeading(cv, 'summary', 'Summary'))}}\n{\\small ${escapeLatex(b.summary)}\n}`
        : '',

    education:
      !isSectionHidden(cv, 'education') && cv.education.length > 0
        ? isIITBoxed
          ? `\\section*{${escapeLatex(getSectionHeading(cv, 'education', 'Academic Qualifications'))}}
{\\small
\\renewcommand{\\arraystretch}{1.25}
\\begin{tabularx}{\\textwidth}{|l|X|l|r|}
\\hline
\\textbf{Qualification} & \\textbf{Institution / Board} & \\textbf{Year} & \\textbf{CGPA / \\%} \\\\ \\hline
${cv.education
  .map(
    (e) =>
      `${escapeLatex(e.degree)} & ${escapeLatex(e.institution)} & ${escapeLatex(e.period)} & \\textbf{${escapeLatex(e.score)}} \\\\ \\hline`
  )
  .join('\n')}
\\end{tabularx}
${cv.education
  .flatMap((e) =>
    (e.details || [])
      .filter((d) => d.trim())
      .map((d) => `\\vspace{2pt}\\noindent\\textbf{${escapeLatex(e.degree)}:} ${escapeLatex(d)}\\par`)
  )
  .join('\n')}
}`
          : `\\section*{${escapeLatex(getSectionHeading(cv, 'education', 'Education'))}}
{\\small
${cv.education
  .map((e) => {
    const extraBullets = (e.details || []).filter((d) => d.trim());
    const bulletTex =
      extraBullets.length > 0
        ? `\n\\begin{itemize}[leftmargin=0.22in, topsep=1pt, itemsep=1pt, parsep=0pt]\n${extraBullets
            .map((d) => `  \\item ${escapeLatex(d)}`)
            .join('\n')}\n\\end{itemize}`
        : '';
    if (fmt.dateGutter) {
      return `\\begin{tabularx}{\\textwidth}{@{} >{\\raggedleft\\arraybackslash}p{.20\\textwidth} @{}p{.03\\textwidth} X @{}}
{\\footnotesize ${escapeLatex(e.period)}} & & \\textbf{${escapeLatex(e.institution)}}${e.degree?.trim() ? `, ${escapeLatex(e.degree)}` : ''}${e.score?.trim() ? ` \\textbar\\ ${escapeLatex(e.score)}` : ''}${bulletTex} \\\\[4pt]
\\end{tabularx}`;
    }
    return fmt.educationStyle === 'stacked'
      ? `\\noindent\\textbf{${escapeLatex(e.institution)}} \\hfill ${escapeLatex(e.period)}\\\\[1pt]
${escapeLatex(e.degree)}${e.score?.trim() ? ` \\textemdash\\ \\textbf{${escapeLatex(e.score)}}` : ''}\\par\\vspace{3pt}${bulletTex}`
      : `\\begin{tabularx}{\\textwidth}{@{} l >{\\raggedleft\\arraybackslash}X @{}}
  \\textbf{${escapeLatex(e.degree)}} & ${escapeLatex(e.institution)} \\textbar\\ ${escapeLatex(
          e.period
        )} \\textbar\\ \\textbf{${escapeLatex(e.score)}} \\\\[2pt]
\\end{tabularx}${bulletTex}`;
  })
  .join('\n')}
}`
        : '',

    experience:
      !isSectionHidden(cv, 'experience') && cv.experience.length > 0
        ? `\\section*{${escapeLatex(getSectionHeading(cv, 'experience', 'Experience'))}}\n` +
          cv.experience
            .map((ex) => {
              const bullets = ex.bullets
                .filter((bl) => bl.trim())
                .map((bl) => `  \\item ${escapeLatex(bl)}`)
                .join('\n');
              if (fmt.dateGutter) {
                const details = `${escapeLatex(ex.role)}${ex.company ? `, ${escapeLatex(ex.company)}` : ''}${ex.location ? ` -- ${escapeLatex(ex.location)}` : ''}${ex.linkUrl ? ` \\extlink{${cleanUrl(ex.linkUrl)}}{Link}` : ''}`;
                return `\\begin{tabularx}{\\textwidth}{@{} >{\\raggedleft\\arraybackslash}p{.20\\textwidth} @{}p{.03\\textwidth} X @{}}
{\\footnotesize ${escapeLatex(ex.period)}} & & \\textbf{${details}}${bullets ? `\n\\begin{itemize}[leftmargin=0.22in, topsep=1pt, itemsep=1.5pt, parsep=0pt]\n\\small\n${bullets}\n\\end{itemize}` : ''} \\\\[4pt]
\\end{tabularx}`;
              }
              const rightParts = [
                ex.period ? escapeLatex(ex.period) : '',
                ex.linkUrl ? `\\extlink{${cleanUrl(ex.linkUrl)}}{Link}` : '',
              ].filter(Boolean);
              return `\\projectitem{${escapeLatex(ex.role)} -- ${escapeLatex(ex.company)}}{${escapeLatex(
                ex.location
              )}}{\\small ${rightParts.join(' \\textbar\\ ')}}${
                bullets
                  ? `\n\\begin{itemize}[leftmargin=0.22in, topsep=1pt, itemsep=1.5pt, parsep=0pt]\n  \\small\n${bullets}\n\\end{itemize}`
                  : ''
              }`;
            })
            .join('\n\\vspace{4pt}\n')
        : '',

    projects:
      !isSectionHidden(cv, 'projects') && cv.projects.length > 0
        ? `\\section*{${escapeLatex(getSectionHeading(cv, 'projects', 'Projects'))}}\n` +
          cv.projects
            .map((p) => {
              const links: string[] = [];
              if (p.period?.trim()) links.push(escapeLatex(p.period.trim()));
              if (p.liveUrl) links.push(`\\extlink{${cleanUrl(p.liveUrl)}}{Live Demo}`);
              if (p.githubUrl) links.push(`\\extlink{${cleanUrl(p.githubUrl)}}{GitHub}`);
              for (const exL of p.extraLinks || []) {
                if (exL.label.trim() && exL.url.trim()) {
                  links.push(`\\extlink{${cleanUrl(exL.url)}}{${escapeLatex(exL.label.trim())}}`);
                }
              }
              const bulletItems = p.bullets.filter((bl) => bl.trim()).map((bl) => `  \\item ${escapeLatex(bl)}`);
              if (fmt.projectTechStyle === 'tools-bullet' && p.techStack?.trim()) {
                bulletItems.push(`  \\item Tools Used: ${escapeLatex(p.techStack.trim())}`);
              }
              const bullets = bulletItems.join('\n');
              const headerLine =
                fmt.projectTechStyle === 'tools-bullet' || !p.techStack?.trim()
                  ? `\\vspace{2pt}\n{\\normalsize\\textbf{${escapeLatex(p.title)}}${
                      links.length ? ` \\hfill {\\small ${links.join(' \\textbar\\ ')}}` : ''
                    }}\\par\n\\vspace{1.5pt}`
                  : `\\projectitem{${escapeLatex(p.title)}}{${escapeLatex(p.techStack)}}{\\small ${links.join(
                      ' \\textbar\\ '
                    )}}`;
              return `${headerLine}${
                bullets
                  ? `\n\\begin{itemize}[leftmargin=0.22in, topsep=1pt, itemsep=1.5pt, parsep=0pt]\n  \\small\n${bullets}\n\\end{itemize}`
                  : ''
              }`;
            })
            .join('\n\\vspace{4pt}\n')
        : '',

    skills:
      !isSectionHidden(cv, 'skills') && cv.skills.length > 0
        ? `\\section*{${escapeLatex(getSectionHeading(cv, 'skills', 'Technical Skills'))}}
{\\small
\\begin{tabularx}{\\textwidth}{@{} l X @{}}
${cv.skills.map((s) => `  \\textbf{${escapeLatex(s.category)}:} & ${escapeLatex(s.items)} \\\\[2.5pt]`).join('\n')}
\\end{tabularx}
}`
        : '',

    achievements:
      !isSectionHidden(cv, 'achievements') && cv.achievements.length > 0
        ? fmt.bulletStyle === 'circle'
          ? `\\section*{${escapeLatex(getSectionHeading(cv, 'achievements', 'Achievements & Leadership'))}}\n\\begin{itemize}[leftmargin=0.22in, topsep=1pt, itemsep=2pt, parsep=0pt]\n  \\small\n${cv.achievements
              .map((a) => {
                const linkSuffix = a.linkUrl ? ` (\\extlink{${cleanUrl(a.linkUrl)}}{Link})` : '';
                const dateMeta = a.subtitleOrDate?.trim() ? ` (${escapeLatex(a.subtitleOrDate.trim())})` : '';
                const descPart = a.description?.trim() ? `: ${escapeLatex(a.description.trim())}` : '';
                return `  \\item \\textbf{${escapeLatex(a.title)}}${dateMeta}${descPart}${linkSuffix}`;
              })
              .join('\n')}\n\\end{itemize}`
          : `\\section*{${escapeLatex(getSectionHeading(cv, 'achievements', 'Achievements & Leadership'))}}\n` +
            cv.achievements
              .map((a) => {
                const linkSuffix = a.linkUrl ? ` (\\extlink{${cleanUrl(a.linkUrl)}}{Link})` : '';
                const dateMeta = a.subtitleOrDate?.trim()
                  ? ` \\hfill {\\small\\textit{${escapeLatex(a.subtitleOrDate.trim())}}}`
                  : '';
                const subBullets = (a.bullets || []).filter((bItem) => bItem.trim());
                const subBulletTex =
                  subBullets.length > 0
                    ? `\n\\begin{itemize}[leftmargin=0.22in, topsep=1pt, itemsep=1pt, parsep=0pt]\n  \\small\n${subBullets
                        .map((bItem) => `  \\item ${escapeLatex(bItem)}`)
                        .join('\n')}\n\\end{itemize}`
                    : '';
                return `\\achievementitem{${escapeLatex(a.title)}${dateMeta}}{%
  ${escapeLatex(a.description)}${linkSuffix}
}${subBulletTex}`;
              })
              .join('\n')
        : '',

    competencies:
      !isSectionHidden(cv, 'competencies') && cv.softSkills.trim()
        ? `\\section*{${escapeLatex(getSectionHeading(cv, 'competencies', 'Core Competencies'))}}\n{\\small ${escapeLatex(
            cv.softSkills
          )}\n}`
        : '',

    currentFocus:
      !isSectionHidden(cv, 'currentFocus') && cv.currentFocus.trim()
        ? `\\section*{${escapeLatex(getSectionHeading(cv, 'currentFocus', 'Current Focus'))}}\n{\\small ${escapeLatex(
            cv.currentFocus
          )}\n}`
        : '',
  };

  for (const cs of cv.customSections || []) {
    sectionMap[cs.id] = renderCustomSectionSingleColLatex(cs);
  }

  const orderedBody = fmt.sectionOrder
    .map((key) => sectionMap[key])
    .filter(Boolean)
    .join('\n\n');

  const bulletLatexLabel =
    fmt.bulletStyle === 'circle'
      ? '$\\circ$'
      : fmt.bulletStyle === 'dash'
      ? '\\textendash'
      : fmt.bulletStyle === 'arrow'
      ? '$\\triangleright$'
      : fmt.bulletStyle === 'square'
      ? '\\rule[0.3ex]{0.5ex}{0.5ex}'
      : '\\textbullet';

  return `% =============================================================================
% Generated by LeafCV — Universal Overleaf LaTeX Studio
% Format Mode: ${cv.template.toUpperCase()} (100% ATS-Parseable Pure LaTeX)
% =============================================================================

\\documentclass[${docFontPt}, a4paper]{article}

\\usepackage[utf8]{inputenc}
\\usepackage[T1]{fontenc}
${fontPkg}
\\usepackage[a4paper, left=${margin}, right=${margin}, top=0.52in, bottom=0.58in]{geometry}
\\usepackage{graphicx}
\\usepackage{xcolor}
\\usepackage{titlesec}
\\usepackage{enumitem}
\\usepackage{tabularx}
\\usepackage{fancyhdr}
\\usepackage{changepage}
\\usepackage[hidelinks]{hyperref}

\\definecolor{AccentColor}{HTML}{${hexNoHash}}
\\definecolor{RuleGray}{HTML}{CCCCCC}
\\definecolor{ShadeBg}{HTML}{EEF2FF}
\\definecolor{TextDark}{HTML}{141414}

\\color{TextDark}
\\setlength{\\parindent}{0pt}
\\linespread{${lineSpreadVal}}
\\setlist[itemize]{label=${bulletLatexLabel}}

\\pagestyle{fancy}
\\fancyhf{}
\\renewcommand{\\headrulewidth}{0pt}
\\fancyfoot[C]{\\small\\thepage}

${sectionTitleFormat}
\\titlespacing*{\\section}{0pt}{${fmt.density === 'compact' ? '8pt' : '12pt'}}{${fmt.density === 'compact' ? '4pt' : '6pt'}}

\\newcommand{\\extlink}[2]{\\href{#1}{\\textcolor{AccentColor}{#2}}}

\\newcommand{\\projectitem}[3]{%
  \\vspace{2pt}
  {\\normalsize\\textbf{#1}${` `} \\textbar\\ \\textit{#2} \\hfill #3}\\par
  \\vspace{1.5pt}
}

\\newcommand{\\achievementitem}[2]{%
  \\vspace{2.5pt}
  {\\normalsize\\textbf{#1}}\\par
  \\vspace{1pt}
  \\begin{adjustwidth}{0.15in}{0in}
  {\\small\\color{TextDark}#2\\par}
  \\end{adjustwidth}
  \\vspace{2pt}
}

\\begin{document}

${headerTex}${fmt.headerDivider ? '\n\\vspace{6pt}{\\color{RuleGray}\\hrule height 1.2pt}\\vspace{2pt}' : ''}

\\vspace{4pt}

${orderedBody}

\\end{document}
`;
}

function renderCustomSectionTwoColLatex(cs: CustomSection): string {
  const validItems = cs.items.filter(
    (it) => it.title.trim() || it.description.trim() || it.bullets.some((b) => b.trim())
  );
  if (validItems.length === 0) return '';

  const itemsTex = validItems
    .map((it) => {
      const linkPart = it.linkUrl?.trim()
        ? `\\extlink{${cleanUrl(it.linkUrl)}}{${escapeLatex(it.linkLabel?.trim() || 'Link')}}`
        : '';
      const meta = [it.periodOrMeta?.trim() ? escapeLatex(it.periodOrMeta.trim()) : '', linkPart]
        .filter(Boolean)
        .join(' \\textbar\\ ');
      const header = it.title.trim()
        ? `\\textbf{${escapeLatex(it.title)}}${it.subtitle?.trim() ? ` \\textbar\\ \\textit{\\footnotesize ${escapeLatex(it.subtitle)}}` : ''}${
            meta ? ` \\hfill {\\footnotesize ${meta}}` : ''
          }\\\\`
        : '';
      const desc = it.description.trim() ? `{\\footnotesize ${escapeLatex(it.description)}}\\\\` : '';
      const cleanB = it.bullets.filter((bl) => bl.trim());
      const bullets =
        cleanB.length > 0
          ? `\\begin{itemize}[leftmargin=0.18in, topsep=1pt, itemsep=1pt]\n\\footnotesize\n${cleanB
              .map((bl) => `  \\item ${escapeLatex(bl)}`)
              .join('\n')}\n\\end{itemize}`
          : '';
      return `${header}\n${desc}\n${bullets}\\vspace{4pt}`;
    })
    .join('\n');

  return `\\section*{${escapeLatex(cs.heading || 'Additional Section')}}\n${itemsTex}`;
}

function generateTwoColumnLatex(cv: CVData, fmt: CustomFormatConfig): string {
  const b = cv.basics;
  const hexNoHash = (fmt.accentColor || '#2563EB').replace('#', '').toUpperCase();
  const links = buildHeaderLinksLatex(cv, '\\extlink', ' \\textbar\\ ');
  const extraHeader = buildExtraHeaderDetailsLatex(cv, ' \\textbar\\ ');

  const sidebarCustom = (cv.customSections || [])
    .filter((cs) => cs.placement === 'sidebar')
    .map(renderCustomSectionTwoColLatex)
    .filter(Boolean)
    .join('\n\n');

  const mainCustom = (cv.customSections || [])
    .filter((cs) => cs.placement !== 'sidebar')
    .map(renderCustomSectionTwoColLatex)
    .filter(Boolean)
    .join('\n\n');

  const usePillSkills = fmt.skillDisplayStyle === 'pills';
  const pillSkillTokens = Array.from(
    new Set(
      cv.skills
        .flatMap((s) => s.items.split(/\s*[,•|]\s*/))
        .map((tok) => tok.trim())
        .filter(Boolean)
    )
  ).slice(0, 14);

  const eduBlockTex =
    !isSectionHidden(cv, 'education') && cv.education.length > 0
      ? `\\section*{${escapeLatex(getSectionHeading(cv, 'education', 'Education'))}}
${cv.education
  .map((e) => {
    const det = (e.details || [])
      .filter((d) => d.trim())
      .map((d) => `\\\\{\\scriptsize $\\bullet$ ${escapeLatex(d)}}`)
      .join('');
    return `\\textbf{${escapeLatex(e.institution)}}${
      usePillSkills ? `, \\textit{${escapeLatex(e.degree)}}\\\\` : `\\\\\n\\textit{\\small ${escapeLatex(e.degree)}}\\\\`
    }
{\\footnotesize ${escapeLatex(e.period)}${e.score?.trim() ? ` \\textbar\\ \\textbf{${escapeLatex(e.score)}}` : ''}}${det}\\\\[6pt]`;
  })
  .join('\n')}`
      : '';

  const sidebarTex = `% --- SIDEBAR COLUMN ---
${usePillSkills ? '' : `${eduBlockTex}\n\n`}${
    !isSectionHidden(cv, 'skills') && cv.skills.length > 0
      ? `\\section*{${escapeLatex(getSectionHeading(cv, 'skills', 'Skills'))}}
${
  usePillSkills
    ? pillSkillTokens
        .map((tok) => `\\fboxsep=4pt\\fboxrule=0.6pt\\fcolorbox{TextDark}{white}{\\footnotesize ${escapeLatex(tok)}}\\\\[4pt]`)
        .join('\n')
    : cv.skills
        .map(
          (s) =>
            `\\textbf{\\small ${escapeLatex(s.category)}}\\\\
{\\footnotesize ${escapeLatex(s.items)}}\\\\[5pt]`
        )
        .join('\n')
}`
      : ''
  }

${
  !isSectionHidden(cv, 'competencies') && cv.softSkills.trim()
    ? `\\section*{${escapeLatex(getSectionHeading(cv, 'competencies', 'Competencies'))}}\n{\\footnotesize ${escapeLatex(
        cv.softSkills
      )}}\\\\[6pt]`
    : ''
}
${sidebarCustom}`;

  const mainColTex = `% --- MAIN COLUMN ---
${!isSectionHidden(cv, 'summary') && b.summary.trim() ? `\\section*{${escapeLatex(getSectionHeading(cv, 'summary', 'Profile'))}}\n{\\small ${escapeLatex(b.summary)}}\n` : ''}
${usePillSkills ? `${eduBlockTex}\n` : ''}${
  !isSectionHidden(cv, 'experience') && cv.experience.length > 0
    ? `\\section*{${escapeLatex(getSectionHeading(cv, 'experience', 'Experience'))}}\n` +
      cv.experience
        .map(
          (ex) => `\\textbf{${escapeLatex(ex.role)}} \\textbar\\ \\textit{${escapeLatex(
            ex.company
          )}} \\hfill {\\footnotesize ${escapeLatex(ex.period)}}
\\begin{itemize}[leftmargin=0.18in, topsep=1pt, itemsep=1pt]
\\footnotesize
${ex.bullets
  .filter((bl) => bl.trim())
  .map((bl) => `  \\item ${escapeLatex(bl)}`)
  .join('\n')}
\\end{itemize}\\vspace{3pt}`
        )
        .join('\n')
    : ''
}
${
  cv.projects.length > 0
    ? `\\section*{${escapeLatex(getSectionHeading(cv, 'projects', 'Projects'))}}\n` +
      cv.projects
        .map((p) => {
          const rLinks: string[] = [];
          if (p.period?.trim()) rLinks.push(escapeLatex(p.period.trim()));
          if (p.liveUrl) rLinks.push(`\\extlink{${cleanUrl(p.liveUrl)}}{Live}`);
          if (p.githubUrl) rLinks.push(`\\extlink{${cleanUrl(p.githubUrl)}}{GitHub}`);
          for (const exL of p.extraLinks || []) {
            if (exL.label.trim() && exL.url.trim()) {
              rLinks.push(`\\extlink{${cleanUrl(exL.url)}}{${escapeLatex(exL.label.trim())}}`);
            }
          }
          return `\\textbf{${escapeLatex(p.title)}} \\textbar\\ {\\footnotesize\\textit{${escapeLatex(
            p.techStack
          )}}} \\hfill {\\footnotesize ${rLinks.join(' \\textbar\\ ')}}
\\begin{itemize}[leftmargin=0.18in, topsep=1pt, itemsep=1pt]
\\footnotesize
${p.bullets
  .filter(Boolean)
  .map((bl) => `  \\item ${escapeLatex(bl)}`)
  .join('\n')}
\\end{itemize}\\vspace{4pt}`;
        })
        .join('\n')
    : ''
}

${
  cv.achievements.length > 0
    ? `\\section*{${escapeLatex(
        getSectionHeading(cv, 'achievements', 'Achievements')
      )}}\n\\begin{itemize}[leftmargin=0.18in, topsep=1pt, itemsep=2pt]\n\\footnotesize\n` +
      cv.achievements
        .map((a) => {
          const sub = (a.bullets || [])
            .filter((bl) => bl.trim())
            .map((bl) => ` ${escapeLatex(bl)}`)
            .join(' ');
          return `  \\item \\textbf{${escapeLatex(a.title)}${
            a.subtitleOrDate ? ` (${escapeLatex(a.subtitleOrDate)})` : ''
          }:} ${escapeLatex(a.description)}${sub}`;
        })
        .join('\n') +
      `\n\\end{itemize}`
    : ''
}
${
  !isSectionHidden(cv, 'currentFocus') && cv.currentFocus.trim()
    ? `\\section*{${escapeLatex(
        getSectionHeading(cv, 'currentFocus', 'Current Focus')
      )}}\n{\\footnotesize ${escapeLatex(cv.currentFocus)}}\n`
    : ''
}
${mainCustom}`;

  const leftFirst = fmt.layoutColumns === 'two-left';

  return `% =============================================================================
% Generated by LeafCV — Deedy / Modern 2-Column Overleaf Resume
% Compiler: pdfLaTeX / XeLaTeX (Uses paracol for clean 2-column page flow)
% =============================================================================

\\documentclass[10pt, a4paper]{article}
\\usepackage[utf8]{inputenc}
\\usepackage[T1]{fontenc}
\\usepackage[default,scale=0.92]{opensans}
\\usepackage[a4paper, margin=0.48in]{geometry}
\\usepackage{xcolor}
\\usepackage{paracol}
\\usepackage{titlesec}
\\usepackage{enumitem}
\\usepackage[hidelinks]{hyperref}

\\definecolor{AccentColor}{HTML}{${hexNoHash}}
\\definecolor{TextDark}{HTML}{18181B}
\\color{TextDark}
\\setlength{\\parindent}{0pt}
\\pagestyle{empty}

\\titleformat{\\section}{\\normalsize\\bfseries\\uppercase\\color{AccentColor}}{}{0em}{}[\\vspace{1pt}{\\color{AccentColor}\\titlerule[0.8pt]}]
\\titlespacing*{\\section}{0pt}{8pt}{4pt}
\\newcommand{\\extlink}[2]{\\href{#1}{\\textcolor{AccentColor}{#2}}}

\\begin{document}

\\begin{center}
  {\\fontsize{22}{26}\\selectfont\\textbf{\\textcolor{AccentColor}{${escapeLatex(b.fullName)}}}}\\\\[3pt]
  {\\small ${escapeLatex(b.collegeOrTitle)}}\\\\[2pt]
  {\\footnotesize ${[b.email, b.phone, b.location, links].filter(Boolean).join(' \\textbar\\ ')}}${
    extraHeader ? `\\\\[2pt]\n  {\\scriptsize ${extraHeader}}` : ''
  }
\\end{center}
\\vspace{4pt}

\\columnratio{${leftFirst ? '0.32, 0.68' : '0.68, 0.32'}}
\\setlength{\\columnsep}{0.24in}
\\begin{paracol}{2}
${leftFirst ? sidebarTex : mainColTex}
\\switchcolumn
${leftFirst ? mainColTex : sidebarTex}
\\end{paracol}

\\end{document}
`;
}

function generateJakesAtsLatex(cv: CVData): string {
  const b = cv.basics;
  const headerLinks: string[] = [];
  if (b.phone) headerLinks.push(escapeLatex(b.phone));
  if (b.email) headerLinks.push(`\\href{mailto:${b.email.trim()}}{\\underline{${escapeLatex(b.email.trim())}}}`);
  if (b.linkedinUrl) headerLinks.push(`\\href{${cleanUrl(b.linkedinUrl)}}{\\underline{LinkedIn}}`);
  if (b.githubUrl) headerLinks.push(`\\href{${cleanUrl(b.githubUrl)}}{\\underline{GitHub}}`);
  if (b.leetcodeUrl) headerLinks.push(`\\href{${cleanUrl(b.leetcodeUrl)}}{\\underline{LeetCode}}`);
  if (b.portfolioUrl) headerLinks.push(`\\href{${cleanUrl(b.portfolioUrl)}}{\\underline{Portfolio}}`);
  for (const exLink of b.extraLinks || []) {
    if (exLink.url.trim() && exLink.label.trim()) {
      headerLinks.push(`\\href{${cleanUrl(exLink.url)}}{\\underline{${escapeLatex(exLink.label.trim())}}}`);
    }
  }
  const extraDetailsTex = buildExtraHeaderDetailsLatex(cv, ' $|$ ');

  const eduItems = cv.education
    .map((e) => {
      const detBullets = (e.details || [])
        .filter((d) => d.trim())
        .map((d) => `        \\resumeItem{${escapeLatex(d)}}`)
        .join('\n');
      return `    \\resumeSubheading
      {${escapeLatex(e.institution)}}{${escapeLatex(e.period)}}
      {${escapeLatex(e.degree)}}{${escapeLatex(e.score)}}${
        detBullets ? `\n      \\resumeItemListStart\n${detBullets}\n      \\resumeItemListEnd` : ''
      }`;
    })
    .join('\n');

  const expItems = cv.experience
    .map((ex) => {
      const bullets = ex.bullets
        .filter((bl) => bl.trim())
        .map((bl) => `        \\resumeItem{${escapeLatex(bl)}}`)
        .join('\n');
      return `    \\resumeSubheading
      {${escapeLatex(ex.role)}}{${escapeLatex(ex.period)}}
      {${escapeLatex(ex.company)}}{${escapeLatex(ex.location)}}
      \\resumeItemListStart
${bullets}
      \\resumeItemListEnd`;
    })
    .join('\n');

  const projItems = cv.projects
    .map((p) => {
      const rightLinks: string[] = [];
      if (p.period?.trim()) rightLinks.push(escapeLatex(p.period.trim()));
      if (p.liveUrl) rightLinks.push(`\\href{${cleanUrl(p.liveUrl)}}{\\underline{Live}}`);
      if (p.githubUrl) rightLinks.push(`\\href{${cleanUrl(p.githubUrl)}}{\\underline{GitHub}}`);
      for (const exL of p.extraLinks || []) {
        if (exL.label.trim() && exL.url.trim()) {
          rightLinks.push(`\\href{${cleanUrl(exL.url)}}{\\underline{${escapeLatex(exL.label.trim())}}}`);
        }
      }
      const bullets = p.bullets
        .filter((bl) => bl.trim())
        .map((bl) => `        \\resumeItem{${escapeLatex(bl)}}`)
        .join('\n');
      return `      \\resumeProjectHeading
          {\\textbf{${escapeLatex(p.title)}} $|$ \\emph{${escapeLatex(p.techStack)}}}{${rightLinks.join(' $|$ ')}}
          \\resumeItemListStart
${bullets}
          \\resumeItemListEnd`;
    })
    .join('\n');

  const skillLines = cv.skills
    .map((s) => `     \\textbf{${escapeLatex(s.category)}}{: ${escapeLatex(s.items)}} \\\\`)
    .join('\n');

  const achItems = cv.achievements
    .map((a) => {
      const subText = (a.bullets || [])
        .filter((bl) => bl.trim())
        .map((bl) => ` ${escapeLatex(bl)}`)
        .join(' ');
      return `      \\resumeItem{\\textbf{${escapeLatex(a.title)}${
        a.subtitleOrDate ? ` (${escapeLatex(a.subtitleOrDate)})` : ''
      }:} ${escapeLatex(a.description)}${subText}}`;
    })
    .join('\n');

  const customSectionsTex = (cv.customSections || [])
    .map((cs) => {
      const valid = cs.items.filter(
        (it) => it.title.trim() || it.description.trim() || it.bullets.some((bItem) => bItem.trim())
      );
      if (valid.length === 0) return '';
      const entries = valid
        .map((it) => {
          const rightSide = [
            it.periodOrMeta?.trim() ? escapeLatex(it.periodOrMeta.trim()) : '',
            it.linkUrl?.trim()
              ? `\\href{${cleanUrl(it.linkUrl)}}{\\underline{${escapeLatex(it.linkLabel?.trim() || 'Link')}}}`
              : '',
          ]
            .filter(Boolean)
            .join(' $|$ ');
          const subHeading = it.title.trim()
            ? `      \\resumeProjectHeading\n          {\\textbf{${escapeLatex(it.title)}}${
                it.subtitle?.trim() ? ` $|$ \\emph{${escapeLatex(it.subtitle)}}` : ''
              }}{${rightSide}}`
            : '';
          const allBullets = [
            it.description.trim() ? it.description.trim() : '',
            ...it.bullets.filter((bl) => bl.trim()),
          ].filter(Boolean);
          const listTex =
            allBullets.length > 0
              ? `\n          \\resumeItemListStart\n${allBullets
                  .map((bl) => `            \\resumeItem{${escapeLatex(bl)}}`)
                  .join('\n')}\n          \\resumeItemListEnd`
              : '';
          return `${subHeading}${listTex}`;
        })
        .join('\n');
      return `\\section{${escapeLatex(cs.heading || 'Additional Section')}}\n    \\resumeSubHeadingListStart\n${entries}\n    \\resumeSubHeadingListEnd\n`;
    })
    .filter(Boolean)
    .join('\n');

  return `% =============================================================================
% Generated by LeafCV — Industry 1-Page ATS Standard (Jake's Resume Style)
% =============================================================================

\\documentclass[letterpaper,10pt]{article}
\\usepackage{latexsym}
\\usepackage[empty]{fullpage}
\\usepackage{titlesec}
\\usepackage{marvosym}
\\usepackage[usenames,dvipsnames]{color}
\\usepackage{enumitem}
\\usepackage[hidelinks]{hyperref}
\\usepackage{fancyhdr}
\\usepackage[english]{babel}
\\usepackage{tabularx}

\\pagestyle{fancy}
\\fancyhf{}
\\fancyfoot{}
\\renewcommand{\\headrulewidth}{0pt}
\\renewcommand{\\footrulewidth}{0pt}

\\addtolength{\\oddsidemargin}{-0.5in}
\\addtolength{\\evensidemargin}{-0.5in}
\\addtolength{\\textwidth}{1in}
\\addtolength{\\topmargin}{-.55in}
\\addtolength{\\textheight}{1.1in}

\\urlstyle{same}
\\raggedbottom
\\raggedright
\\setlength{\\tabcolsep}{0in}

\\titleformat{\\section}{
  \\vspace{-5pt}\\scshape\\raggedright\\large
}{}{0em}{}[\\color{black}\\titlerule \\vspace{-5pt}]

\\newcommand{\\resumeItem}[1]{\\item\\small{{#1 \\vspace{-2pt}}}}
\\newcommand{\\resumeSubheading}[4]{
  \\vspace{-2pt}\\item
    \\begin{tabular*}{0.97\\textwidth}[t]{l@{\\extracolsep{\\fill}}r}
      \\textbf{#1} & #2 \\\\
      \\textit{\\small#3} & \\textit{\\small #4} \\\\
    \\end{tabular*}\\vspace{-7pt}
}
\\newcommand{\\resumeProjectHeading}[2]{
    \\item
    \\begin{tabular*}{0.97\\textwidth}{l@{\\extracolsep{\\fill}}r}
      \\small#1 & #2 \\\\
    \\end{tabular*}\\vspace{-7pt}
}
\\renewcommand\\labelitemii{$\\vcenter{\\hbox{\\tiny$\\bullet$}}$}
\\newcommand{\\resumeSubHeadingListStart}{\\begin{itemize}[leftmargin=0.15in, label={}]}
\\newcommand{\\resumeSubHeadingListEnd}{\\end{itemize}}
\\newcommand{\\resumeItemListStart}{\\begin{itemize}}
\\newcommand{\\resumeItemListEnd}{\\end{itemize}\\vspace{-5pt}}

\\begin{document}

\\begin{center}
    \\textbf{\\Huge \\scshape ${escapeLatex(b.fullName)}} \\\\ \\vspace{2pt}
    \\small ${headerLinks.join(' $|$ ')}${extraDetailsTex ? ` \\\\ \\vspace{1pt} \\footnotesize ${extraDetailsTex}` : ''}
\\end{center}

${
  cv.education.length > 0
    ? `\\section{${escapeLatex(getSectionHeading(cv, 'education', 'Education'))}}\n  \\resumeSubHeadingListStart\n${eduItems}\n  \\resumeSubHeadingListEnd\n`
    : ''
}
${
  cv.experience.length > 0
    ? `\\section{${escapeLatex(getSectionHeading(cv, 'experience', 'Experience'))}}\n  \\resumeSubHeadingListStart\n${expItems}\n  \\resumeSubHeadingListEnd\n`
    : ''
}
${
  cv.projects.length > 0
    ? `\\section{${escapeLatex(getSectionHeading(cv, 'projects', 'Projects'))}}\n    \\resumeSubHeadingListStart\n${projItems}\n    \\resumeSubHeadingListEnd\n`
    : ''
}
${
  cv.skills.length > 0
    ? `\\section{${escapeLatex(getSectionHeading(cv, 'skills', 'Technical Skills'))}}\n \\begin{itemize}[leftmargin=0.15in, label={}]\n    \\small{\\item{\n${skillLines}\n    }}\n \\end{itemize}\n`
    : ''
}
${
  cv.achievements.length > 0
    ? `\\section{${escapeLatex(getSectionHeading(cv, 'achievements', 'Leadership & Achievements'))}}\n  \\resumeItemListStart\n${achItems}\n  \\resumeItemListEnd\n`
    : ''
}
${
  !isSectionHidden(cv, 'competencies') && cv.softSkills.trim()
    ? `\\section{${escapeLatex(getSectionHeading(cv, 'competencies', 'Core Competencies'))}}\n \\begin{itemize}[leftmargin=0.15in, label={}]\n    \\small{\\item{${escapeLatex(
        cv.softSkills
      )}}}\n \\end{itemize}\n`
    : ''
}
${
  !isSectionHidden(cv, 'currentFocus') && cv.currentFocus.trim()
    ? `\\section{${escapeLatex(getSectionHeading(cv, 'currentFocus', 'Current Focus'))}}\n \\begin{itemize}[leftmargin=0.15in, label={}]\n    \\small{\\item{${escapeLatex(
        cv.currentFocus
      )}}}\n \\end{itemize}\n`
    : ''
}
${customSectionsTex}
\\end{document}
`;
}
