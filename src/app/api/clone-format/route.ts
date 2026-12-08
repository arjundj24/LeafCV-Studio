import { NextRequest, NextResponse } from 'next/server';
import { BuiltinSectionKey, CustomFormatConfig } from '@/types/cv';
import { inspectAndExtractImage, inspectAndExtractPdf, PrecomputedOcrPage } from '@/lib/pdfInspector';
import { BLANK_STUDENT_CV } from '@/lib/sampleData';
import { smartMergeExtractedIntoCv } from '@/lib/cvUpgrader';

export const runtime = 'nodejs';
export const maxDuration = 60;

function detectSectionOrderFromTex(raw: string): BuiltinSectionKey[] {
  const foundOrder: BuiltinSectionKey[] = [];
  const pushUnique = (k: BuiltinSectionKey) => {
    if (!foundOrder.includes(k)) foundOrder.push(k);
  };

  const texSectionRegex = /\\(?:cv)?section\*?\{([^}]+)\}/gi;
  let match: RegExpExecArray | null;
  while ((match = texSectionRegex.exec(raw)) !== null) {
    const title = match[1].toLowerCase();
    if (/summary|profile|objective|about/.test(title) && !/focus/.test(title)) pushUnique('summary');
    else if (/education|academic|qualification/.test(title)) pushUnique('education');
    else if (/experience|internship|employment|work/.test(title)) pushUnique('experience');
    else if (/project/.test(title)) pushUnique('projects');
    else if (/tech.*skill|skill|technolog/.test(title) && !/soft/.test(title)) pushUnique('skills');
    else if (/achievement|leadership|honor|award|responsibility|extracurricular/.test(title)) pushUnique('achievements');
    else if (/soft|competenc/.test(title)) pushUnique('competencies');
    else if (/focus/.test(title)) pushUnique('currentFocus');
  }

  for (const k of [
    'summary',
    'education',
    'experience',
    'projects',
    'skills',
    'achievements',
    'competencies',
    'currentFocus',
  ] as BuiltinSectionKey[]) {
    if (!foundOrder.includes(k)) foundOrder.push(k);
  }
  return foundOrder;
}

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get('content-type') || '';

    // Case A: User pasted raw Overleaf .tex template code!
    if (contentType.includes('application/json')) {
      const body = await req.json();
      const rawTex: string = body.texCode || '';
      if (!rawTex.trim()) {
        return NextResponse.json({ error: 'Paste your Overleaf .tex code first.' }, { status: 400 });
      }

      const lower = rawTex.toLowerCase();
      const hasLogo = lower.includes('\\includegraphics');
      const isTwoCol =
        lower.includes('paracol') ||
        lower.includes('multicols') ||
        lower.includes('twocolumn') ||
        lower.includes('deedy') ||
        (!hasLogo &&
          lower.includes('\\begin{minipage}') &&
          /0\.3\d*\\textwidth/.test(lower) &&
          /0\.6\d*\\textwidth/.test(lower));

      const isCentered = lower.includes('\\begin{center}');
      const isCharter = lower.includes('charter');
      const isSans =
        !isCharter &&
        (lower.includes('opensans') ||
          lower.includes('helvet') ||
          lower.includes('lato') ||
          lower.includes('roboto') ||
          lower.includes('fira') ||
          lower.includes('\\sfdefault') ||
          lower.includes('fontspec'));

      let detectedColor = isSans ? '#1A3688' : '#111827';
      const colorDefs = Array.from(rawTex.matchAll(/\\definecolor\{([^}]+)\}\{HTML\}\{([0-9A-Fa-f]{6})\}/g));
      const preferredDef =
        colorDefs.find((m) => /accent|primary|link|theme|brand|blue|teal|red/i.test(m[1])) ||
        colorDefs.find((m) => !/gray|grey|text|dark|bg|shade|rule/i.test(m[1]));
      if (preferredDef) {
        detectedColor = `#${preferredDef[2].toUpperCase()}`;
      }

      let sectionRule: CustomFormatConfig['sectionRule'] = 'thin-line';
      if (lower.includes('colorbox')) sectionRule = 'shaded-box';
      else if (/rulegray|titlerule\[(?:1\.[89]|[23])pt\]/.test(lower)) sectionRule = 'thick-gray';
      else if (/titlerule\[1\.[45678]pt\]/.test(lower)) sectionRule = 'accent-bar';
      else if (lower.includes('titlerule')) sectionRule = 'thin-line';
      else sectionRule = 'none';

      const sectionOrder = detectSectionOrderFromTex(rawTex);

      const detectedFormat: CustomFormatConfig = {
        layoutColumns: isTwoCol ? 'two-left' : 'single',
        headerAlign: hasLogo ? 'split-logo' : isCentered ? 'center' : 'left',
        fontFamily: isCharter ? 'charter' : isSans ? 'sans' : 'serif',
        accentColor: detectedColor,
        sectionRule,
        density: lower.includes('vspace{-5pt}') || lower.includes('0.5in') ? 'compact' : 'balanced',
        sectionOrder,
      };

      return NextResponse.json({
        sourceType: 'overleaf-tex',
        summary: `Cloned Overleaf .tex style: ${isTwoCol ? '2-Column' : '1-Column'}, ${
          detectedFormat.headerAlign === 'split-logo'
            ? 'Split Header + Logo'
            : detectedFormat.headerAlign === 'center'
            ? 'Centered Header'
            : 'Left Header'
        }, ${isCharter ? 'Charter Serif' : isSans ? 'Modern Sans' : 'Computer Modern Serif'}, Rule: ${sectionRule}, Sections: ${sectionOrder
          .slice(0, 5)
          .join(' → ')}!`,
        detectedFormat,
      });
    }

    // Case B: User uploaded a PDF or Image CV into Custom Format Cloner!
    const formData = await req.formData();
    const files = formData.getAll('file').filter((f): f is File => f instanceof File && f.size > 0);
    if (files.length === 0) {
      return NextResponse.json({ error: 'Upload a reference PDF or CV image to clone its layout.' }, { status: 400 });
    }

    const first = files[0];
    const isImage =
      first.type.startsWith('image/') || /\.(png|jpe?g|webp|bmp)$/i.test(first.name || '');

    let clientOcrPages: PrecomputedOcrPage[] | null = null;
    const ocrPagesJson = formData.get('ocrPages');
    if (typeof ocrPagesJson === 'string' && ocrPagesJson.trim()) {
      try {
        clientOcrPages = JSON.parse(ocrPagesJson);
      } catch {
        clientOcrPages = null;
      }
    }

    const result = isImage
      ? await inspectAndExtractImage(
          await Promise.all(files.map(async (f) => Buffer.from(await f.arrayBuffer()))),
          1,
          clientOcrPages
        )
      : await inspectAndExtractPdf(Buffer.from(await first.arrayBuffer()));
    const fmt = result.detectedFormat;
    const upgraded = smartMergeExtractedIntoCv(BLANK_STUDENT_CV, result.extractedData || {}, result.extractedLogoDataUrl, fmt);
    const upgradedExtracted = {
      fullName: upgraded.basics.fullName,
      collegeOrTitle: upgraded.basics.collegeOrTitle,
      email: upgraded.basics.email,
      secondaryEmail: upgraded.basics.secondaryEmail,
      phone: upgraded.basics.phone,
      location: upgraded.basics.location,
      githubUrl: upgraded.basics.githubUrl,
      linkedinUrl: upgraded.basics.linkedinUrl,
      leetcodeUrl: upgraded.basics.leetcodeUrl,
      portfolioUrl: upgraded.basics.portfolioUrl,
      extraLinks: upgraded.basics.extraLinks,
      summary: upgraded.basics.summary,
      education: upgraded.education,
      experience: upgraded.experience,
      projects: upgraded.projects,
      skills: upgraded.skills,
      achievements: upgraded.achievements,
      softSkills: upgraded.softSkills,
      currentFocus: upgraded.currentFocus,
    };
    const finalFmt = upgraded.customFormat || fmt;

    return NextResponse.json({
      sourceType: isImage ? 'reference-image' : 'reference-pdf',
      summary: `Cloned "${first.name}": ${finalFmt.layoutColumns === 'two-left' ? '2-Column' : '1-Column'}, ${
        finalFmt.headerAlign === 'split-logo'
          ? 'Split Header + Logo'
          : finalFmt.headerAlign === 'center'
          ? 'Centered Header'
          : 'Left Header'
      }, ${finalFmt.fontFamily === 'sans' ? 'Sans-Serif' : 'Serif'}, ${
        finalFmt.headingCase === 'titlecase' ? 'Title-Case Headings' : 'Uppercase Headings'
      }, Sections: ${finalFmt.sectionOrder.slice(0, 5).join(' → ')}${
        result.extractedLogoDataUrl ? ' (+ Extracted College Logo!)' : ''
      }`,
      detectedFormat: finalFmt,
      detectedSectionTitles: result.detectedSectionTitles || {},
      absentBuiltinSections: result.absentBuiltinSections || [],
      extractedLogoDataUrl: result.extractedLogoDataUrl,
      extractedData: upgradedExtracted,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to analyze format.' },
      { status: 500 }
    );
  }
}
