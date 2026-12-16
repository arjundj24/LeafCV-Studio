import { NextRequest, NextResponse } from 'next/server';
import { inspectAndExtractPdf } from '@/lib/pdfInspector';

export const runtime = 'nodejs';
export const maxDuration = 60;

// Reviewed upstream examples only. Never accept an arbitrary fetch URL from the browser.
const EXAMPLES: Record<string, string> = {
  classic: 'Classic', ember: 'Ember', engineeringclassic: 'Engineeringclassic',
  engineeringresumes: 'Engineeringresumes', harvard: 'Harvard', ink: 'Ink',
  moderncv: 'Moderncv', opal: 'Opal', sb2nov: 'Sb2nov',
};
const MAX_BYTES = 4 * 1024 * 1024;

export async function POST(req: NextRequest) {
  try {
    const body: unknown = await req.json();
    const id = body && typeof body === 'object' ? (body as Record<string, unknown>).id : null;
    if (typeof id !== 'string' || !Object.prototype.hasOwnProperty.call(EXAMPLES, id)) {
      return NextResponse.json({ error: 'This source format is not supported yet.' }, { status: 400 });
    }
    const filename = `John_Doe_${EXAMPLES[id]}Theme_CV.pdf`;
    const response = await fetch(`https://raw.githubusercontent.com/rendercv/rendercv/main/examples/${filename}`, {
      signal: AbortSignal.timeout(15000), next: { revalidate: 3600 }, redirect: 'error',
    });
    if (!response.ok || !response.body) throw new Error('Could not fetch this example from RenderCV.');
    const contentLength = Number(response.headers.get('content-length') || 0);
    if (contentLength > MAX_BYTES) throw new Error('The example PDF is too large to analyze.');
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let bytes = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_BYTES) { await reader.cancel(); throw new Error('The example PDF is too large to analyze.'); }
      chunks.push(value);
    }
    const buffer = Buffer.concat(chunks.map(chunk => Buffer.from(chunk)));
    if (buffer.subarray(0, 5).toString() !== '%PDF-') throw new Error('The upstream example is not a valid PDF.');
    const result = await inspectAndExtractPdf(buffer);
    if (!result.detectedFormat) throw new Error('Could not identify this example format.');
    // Reviewed against these specific RenderCV example PDFs: the general PDF
    // name detector mistakes some centered headers for left-aligned ones.
    // This correction belongs to this source adapter, not the universal cloner.
    const centeredExamples = new Set(['classic', 'ember', 'engineeringresumes', 'harvard', 'opal', 'sb2nov']);
    const headingLayouts = {
      ember: 'centered', opal: 'centered', harvard: 'centered-lines',
      ink: 'left-no-rule', moderncv: 'left-leading-rule',
    } as const;
    const sectionHeadingLayout = headingLayouts[id as keyof typeof headingLayouts];
    // Explicit allowlist: never forward extracted text, arbitrary custom sections,
    // images, imported LaTeX, or future fields added to the generic inspector.
    const source = result.detectedFormat;
    const knownSections = new Set(['summary', 'education', 'experience', 'projects', 'skills', 'achievements', 'competencies', 'currentFocus']);
    const detectedFormat = {
      layoutColumns: source.layoutColumns,
      fontFamily: source.fontFamily,
      accentColor: /^#[0-9a-f]{6}$/i.test(source.accentColor) ? source.accentColor : '#000000',
      sectionRule: source.sectionRule,
      nameCase: source.nameCase,
      bulletStyle: source.bulletStyle,
      educationStyle: source.educationStyle,
      projectTechStyle: source.projectTechStyle,
      hideCollegeSubtitle: source.hideCollegeSubtitle,
      density: source.density,
      sectionOrder: source.sectionOrder.filter(section => knownSections.has(section)),
      headerAlign: centeredExamples.has(id) ? 'center' as const : 'left' as const,
      sectionHeadingLayout,
      dateGutter: id === 'moderncv',
      nameUsesAccent: ['ink', 'moderncv', 'engineeringclassic'].includes(id),
      headingCase: 'titlecase' as const,
      ruleThickness: 'thin' as const,
    };
    // Never return extracted resume data, links, photos or names.
    return NextResponse.json({ detectedFormat });
  } catch {
    return NextResponse.json({ error: 'Could not analyze the source format. Please try again later.' }, { status: 502 });
  }
}
