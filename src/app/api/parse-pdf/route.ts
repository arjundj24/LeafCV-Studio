import { NextRequest, NextResponse } from 'next/server';
import { inspectAndExtractImage, inspectAndExtractPdf, PrecomputedOcrPage } from '@/lib/pdfInspector';
import { BLANK_STUDENT_CV } from '@/lib/sampleData';
import { smartMergeExtractedIntoCv } from '@/lib/cvUpgrader';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const files = formData.getAll('file').filter((f): f is File => f instanceof File && f.size > 0);
    if (files.length === 0) {
      return NextResponse.json({ error: 'No CV file or image uploaded.' }, { status: 400 });
    }

    const imageFiles = files.filter(
      (f) => f.type.startsWith('image/') || /\.(png|jpe?g|webp|bmp)$/i.test(f.name || '')
    );
    const pdfFiles = files.filter(
      (f) => !f.type.startsWith('image/') && !/\.(png|jpe?g|webp|bmp)$/i.test(f.name || '')
    );

    const parsedResults = [];

    for (const pf of pdfFiles) {
      const buffer = Buffer.from(await pf.arrayBuffer());
      parsedResults.push(await inspectAndExtractPdf(buffer));
    }

    if (imageFiles.length > 0) {
      let clientOcrPages: PrecomputedOcrPage[] | null = null;
      const ocrPagesJson = formData.get('ocrPages');
      if (typeof ocrPagesJson === 'string' && ocrPagesJson.trim()) {
        try {
          clientOcrPages = JSON.parse(ocrPagesJson);
        } catch {
          clientOcrPages = null;
        }
      }
      const imageBuffers: Buffer[] = [];
      for (const imgFile of imageFiles) {
        imageBuffers.push(Buffer.from(await imgFile.arrayBuffer()));
      }
      parsedResults.push(await inspectAndExtractImage(imageBuffers, 1, clientOcrPages));
    }

    if (parsedResults.length === 0) {
      return NextResponse.json({ error: 'Could not read any uploaded CV file.' }, { status: 400 });
    }

    // Merge all uploaded CVs/images cleanly AND upgrade to the crisp Overleaf ATS Standard!
    let mergedCv = BLANK_STUDENT_CV;
    let bestFormat = parsedResults[0].detectedFormat;
    let bestLogo = parsedResults[0].extractedLogoDataUrl;
    let totalPages = 0;
    let anyCanva = false;
    const producers: string[] = [];

    for (const r of parsedResults) {
      totalPages += r.pageCount;
      if (r.isCanva) anyCanva = true;
      if (r.producer && !producers.includes(r.producer)) producers.push(r.producer);
      // Prefer Overleaf/non-Canva detected format when multiple PDFs are uploaded together
      if (!r.isCanva && r.detectedFormat) {
        bestFormat = r.detectedFormat;
      }
      if (r.extractedLogoDataUrl && !bestLogo) {
        bestLogo = r.extractedLogoDataUrl;
      }
      mergedCv = smartMergeExtractedIntoCv(mergedCv, r.extractedData || {}, r.extractedLogoDataUrl, bestFormat);
    }

    const upgradedExtracted = {
      fullName: mergedCv.basics.fullName,
      collegeOrTitle: mergedCv.basics.collegeOrTitle,
      email: mergedCv.basics.email,
      secondaryEmail: mergedCv.basics.secondaryEmail,
      phone: mergedCv.basics.phone,
      location: mergedCv.basics.location,
      githubUrl: mergedCv.basics.githubUrl,
      linkedinUrl: mergedCv.basics.linkedinUrl,
      leetcodeUrl: mergedCv.basics.leetcodeUrl,
      portfolioUrl: mergedCv.basics.portfolioUrl,
      extraLinks: mergedCv.basics.extraLinks,
      summary: mergedCv.basics.summary,
      education: mergedCv.education,
      experience: mergedCv.experience,
      projects: mergedCv.projects,
      skills: mergedCv.skills,
      achievements: mergedCv.achievements,
      softSkills: mergedCv.softSkills,
      currentFocus: mergedCv.currentFocus,
    };

    return NextResponse.json({
      pageCount: totalPages,
      fileCount: files.length,
      isCanva: anyCanva,
      isImageOcr: imageFiles.length > 0 && pdfFiles.length === 0,
      producer: producers.join(' + '),
      detectedFormat: mergedCv.customFormat || bestFormat,
      extractedLogoDataUrl: mergedCv.basics.logoDataUrl || bestLogo,
      extracted: upgradedExtracted,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Could not parse uploaded CV file/image.' },
      { status: 500 }
    );
  }
}
