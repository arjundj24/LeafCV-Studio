'use client';

import React, { useState, useMemo, useEffect } from 'react';
import JSZip from 'jszip';
import {
  FileCode2,
  Eye,
  Sparkles,
  Download,
  ShieldCheck,
  Plus,
  Trash2,
  Upload,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Copy,
  Printer,
  Wand2,
  ArrowRight,
  ArrowLeft,
  User,
  GraduationCap,
  FolderGit2,
  Wrench,
  Award,
  RefreshCw,
  KeyRound,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Link2,
  Sliders,
  ArrowUp,
  ArrowDown,
  Briefcase,
  Layers,
  Target,
  PenLine,
} from 'lucide-react';
import {
  BuiltinSectionKey,
  CustomFormatConfig,
  CustomSection,
  CVData,
  ProjectItem,
  SectionKey,
  TemplateId,
  UniversalImportResult,
} from '@/types/cv';
import { SAMPLE_ARJUN_CV, BLANK_STUDENT_CV, DEFAULT_CUSTOM_FORMAT } from '@/lib/sampleData';
import { ensureAllSectionsOrdered, generateLatexCode, getSectionHeading } from '@/lib/latexGenerator';
import { runAtsAudit } from '@/lib/atsAuditor';
import { mergeProjectLists, smartMergeExtractedIntoCv, upgradeCvToAtsStandard } from '@/lib/cvUpgrader';
import CVPreviewSheet, { PreviewFocusSection } from '@/components/CVPreviewSheet';

type MainStep = 'setup' | 'edit' | 'export';
type EditorSection =
  | 'basics'
  | 'education'
  | 'experience'
  | 'projects'
  | 'skills'
  | 'achievements'
  | 'competencies'
  | `custom-${string}`;

export default function LeafCVStudio() {
  const [cv, setCv] = useState<CVData>(BLANK_STUDENT_CV);
  const [step, setStep] = useState<MainStep>('setup');
  const [section, setSection] = useState<EditorSection>('basics');
  const [showLatexModal, setShowLatexModal] = useState(false);
  const [previewZoom, setPreviewZoom] = useState<number>(0.78);
  const [copiedTex, setCopiedTex] = useState(false);

  // Universal Link Importer State (GitHub, LinkedIn, LeetCode, HackerRank, Codeforces, Portfolio...)
  const [importUrl, setImportUrl] = useState('');
  const [linkedinTextPaste, setLinkedinTextPaste] = useState('');
  const [importLoading, setImportLoading] = useState(false);
  const [importError, setImportError] = useState('');
  const [importResult, setImportResult] = useState<UniversalImportResult | null>(null);
  const [importedSources, setImportedSources] = useState<Array<{ label: string; url: string; summary: string }>>([]);
  const [selectedRepoNames, setSelectedRepoNames] = useState<Record<string, boolean>>({});

  // PDF Import State
  const [pdfStatus, setPdfStatus] = useState<{
    loading: boolean;
    message: string;
    isCanva?: boolean;
    error?: string;
  }>({ loading: false, message: '' });
  const [importedFiles, setImportedFiles] = useState<Array<{ name: string; summary: string }>>([]);
  const [reposAddedSuccess, setReposAddedSuccess] = useState<string>('');

  // AI Polisher State
  const [showAiDrawer, setShowAiDrawer] = useState(false);
  const [aiProvider, setAiProvider] = useState<'groq' | 'gemini'>('groq');
  const [aiKey, setAiKey] = useState('');
  const [aiKeySavedBanner, setAiKeySavedBanner] = useState('');
  const [serverAiStatus, setServerAiStatus] = useState<{ groq: boolean; gemini: boolean }>({
    groq: false,
    gemini: false,
  });
  const [polishingKey, setPolishingKey] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState('');

  // Custom Format Cloner State ("Bring Any CV Format")
  const [cloneTexInput, setCloneTexInput] = useState('');
  const [cloneStatus, setCloneStatus] = useState('');
  const [cloningFormat, setCloningFormat] = useState(false);
  const [clonedPdfPayload, setClonedPdfPayload] = useState<{
    extractedData?: Record<string, unknown>;
    extractedLogoDataUrl?: string;
    fileName?: string;
  } | null>(null);
  const [showLiveFormatDrawer, setShowLiveFormatDrawer] = useState(false);
  const [showCustomSetupPreview, setShowCustomSetupPreview] = useState(true);
  const [hasExplicitCustomFormat, setHasExplicitCustomFormat] = useState(false);
  const [hasUserUploadedCv, setHasUserUploadedCv] = useState(false);

  // Add New Custom Section Modal State
  const [showAddSectionModal, setShowAddSectionModal] = useState(false);
  const [newSectionTitle, setNewSectionTitle] = useState('');
  const [newSectionPlacement, setNewSectionPlacement] = useState<'main' | 'sidebar'>('main');

  const rawCustomFmt: CustomFormatConfig = cv.customFormat || DEFAULT_CUSTOM_FORMAT;
  const effectiveSectionOrder = ensureAllSectionsOrdered(rawCustomFmt.sectionOrder, cv.customSections);
  const customFmt: CustomFormatConfig = { ...rawCustomFmt, sectionOrder: effectiveSectionOrder };

  const getSectionLabelByKey = (key: SectionKey): string => {
    if (key.startsWith('custom-')) {
      const found = (cv.customSections || []).find((cs) => cs.id === key);
      return found?.heading || 'Custom Section';
    }
    if (key === 'competencies') return getSectionHeading(cv, 'competencies', 'Core Competencies');
    if (key === 'currentFocus') return getSectionHeading(cv, 'currentFocus', 'Current Focus');
    return key;
  };

  const updateCustomFmt = (patch: Partial<CustomFormatConfig>) => {
    setHasExplicitCustomFormat(true);
    setCv((prev) => ({
      ...prev,
      template: 'custom-studio',
      customFormat: { ...(prev.customFormat || DEFAULT_CUSTOM_FORMAT), ...patch },
    }));
  };

  const moveSectionOrder = (key: SectionKey, dir: -1 | 1) => {
    const order = [...effectiveSectionOrder];
    const idx = order.indexOf(key);
    if (idx < 0) return;
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= order.length) return;
    [order[idx], order[swapIdx]] = [order[swapIdx], order[idx]];
    updateCustomFmt({ sectionOrder: order });
  };

  const handleAddCustomSection = (presetName?: string) => {
    const title = (presetName ?? newSectionTitle).trim() || 'Additional Details';
    const newId = `custom-${Date.now()}` as const;
    const created: CustomSection = {
      id: newId,
      heading: title,
      placement: newSectionPlacement,
      items: [
        {
          id: `item-${Date.now()}`,
          title: '',
          subtitle: '',
          periodOrMeta: '',
          linkLabel: '',
          linkUrl: '',
          description: '',
          bullets: [''],
        },
      ],
    };
    setCv((prev) => {
      const prevFmt = prev.customFormat || DEFAULT_CUSTOM_FORMAT;
      const updatedOrder = ensureAllSectionsOrdered(prevFmt.sectionOrder, [...(prev.customSections || []), created]);
      return {
        ...prev,
        customSections: [...(prev.customSections || []), created],
        customFormat: { ...prevFmt, sectionOrder: updatedOrder },
      };
    });
    setNewSectionTitle('');
    setShowAddSectionModal(false);
    setSection(newId);
    showToast(`Added "${title}" section!`);
  };

  const handleDeleteCustomSection = (secId: `custom-${string}`) => {
    setCv((prev) => {
      const nextCustom = (prev.customSections || []).filter((cs) => cs.id !== secId);
      const prevFmt = prev.customFormat || DEFAULT_CUSTOM_FORMAT;
      return {
        ...prev,
        customSections: nextCustom,
        customFormat: {
          ...prevFmt,
          sectionOrder: prevFmt.sectionOrder.filter((k) => k !== secId),
        },
      };
    });
    setSection('achievements');
    showToast('Removed custom section.');
  };

  const updateBuiltinSectionTitle = (key: BuiltinSectionKey, newTitle: string) => {
    setCv((prev) => ({
      ...prev,
      sectionTitles: {
        ...(prev.sectionTitles || {}),
        [key]: newTitle,
      },
    }));
  };

  // Helper to apply extracted PDF content + logo cleanly onto CV state:
  // - If this is the FIRST uploaded CV in a fresh session (before any previous CV upload), only preserve user-imported profile links, GitHub repos ("gh-"), and profile achievements ("ach-imp-") — never let default sample rows pollute the uploaded CV!
  // - If the user uploads a SECOND CV (e.g. adding both old Canva CV and Overleaf CV sequentially!), smartly MERGE & DEDUPLICATE both CVs without losing links, dual emails, higher CGPA, or projects!
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const applyExtractedPdfDataToCv = (ext: any, logoDataUrl?: string, alsoFormat?: CustomFormatConfig) => {
    if (alsoFormat) setHasExplicitCustomFormat(true);
    const hadPreviousCvUpload = hasUserUploadedCv;
    const hadImportedLinks = importedSources.length > 0;
    setHasUserUploadedCv(true);

    setCv((prev) => {
      const startingCv: CVData = hadPreviousCvUpload
        ? prev
        : {
            ...BLANK_STUDENT_CV,
            template: prev.template,
            customFormat: prev.customFormat,
            customSections: prev.customSections,
            sectionTitles: prev.sectionTitles,
            basics: {
              ...BLANK_STUDENT_CV.basics,
              fullName:
                hadImportedLinks && prev.basics.fullName !== 'YOUR FULL NAME'
                  ? prev.basics.fullName
                  : BLANK_STUDENT_CV.basics.fullName,
              githubUrl:
                hadImportedLinks && !prev.basics.githubUrl.includes('yourusername') ? prev.basics.githubUrl : '',
              linkedinUrl:
                hadImportedLinks && !prev.basics.linkedinUrl.includes('yourprofile') ? prev.basics.linkedinUrl : '',
              leetcodeUrl: hadImportedLinks ? prev.basics.leetcodeUrl : '',
              portfolioUrl: hadImportedLinks ? prev.basics.portfolioUrl : '',
              extraLinks: hadImportedLinks ? prev.basics.extraLinks || [] : [],
            },
            projects: prev.projects.filter((p) => p.id.startsWith('gh-')),
            achievements: prev.achievements.filter((a) => a.id.startsWith('ach-imp-')),
          };

      return smartMergeExtractedIntoCv(startingCv, ext || {}, logoDataUrl, alsoFormat);
    });
  };

  const handleCloneFromPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.target;
    const files = Array.from(inputEl.files || []);
    if (files.length === 0) return;
    setCloningFormat(true);
    setClonedPdfPayload(null);
    const isImg = files[0].type.startsWith('image/') || /\.(png|jpe?g|webp|bmp)$/i.test(files[0].name);
    setCloneStatus(
      isImg
        ? 'Running OCR & inspecting reference CV image layout, section order & style...'
        : 'Inspecting reference CV layout, fonts, colors & section order...'
    );
    try {
      const fd = new FormData();
      for (const f of files) fd.append('file', f);
      const res = await fetch('/api/clone-format', { method: 'POST', body: fd });
      const data = await res.json();
      if (res.ok && data.detectedFormat) {
        setHasExplicitCustomFormat(true);
        // Option A ("Upload Reference Format PDF / Image") ALWAYS clones ONLY the visual format/style first,
        // so uploading a third-party template (e.g. Alex Morgan) NEVER overwrites your name or CV data!
        setCv((prev) => ({
          ...prev,
          template: 'custom-studio',
          customFormat: data.detectedFormat,
        }));
        if (data.extractedData) {
          setClonedPdfPayload({
            extractedData: data.extractedData,
            extractedLogoDataUrl: data.extractedLogoDataUrl,
            fileName: files[0].name,
          });
        }
        setCloneStatus(data.summary);
        showToast('Cloned CV visual format into Custom Format Studio!');
      } else {
        setCloneStatus(data.error || 'Could not clone format.');
      }
    } finally {
      setCloningFormat(false);
      inputEl.value = '';
    }
  };

  const handleCloneFromTex = async () => {
    if (!cloneTexInput.trim()) {
      setCloneStatus('Please paste your Overleaf .tex code into Option B first.');
      return;
    }
    setCloningFormat(true);
    try {
      const res = await fetch('/api/clone-format', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ texCode: cloneTexInput }),
      });
      const data = await res.json();
      if (res.ok && data.detectedFormat) {
        setHasExplicitCustomFormat(true);
        setCv((prev) => ({
          ...prev,
          template: 'custom-studio',
          customFormat: data.detectedFormat,
        }));
        setCloneStatus(data.summary);
        showToast('Matched Overleaf .tex format!');
      } else {
        setCloneStatus(data.error || 'Could not match .tex style.');
      }
    } catch {
      setCloneStatus('Network error while analyzing .tex code.');
    } finally {
      setCloningFormat(false);
    }
  };

  useEffect(() => {
    try {
      const saved = localStorage.getItem('leafcv_state_v2');
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<CVData>;
        if (parsed?.basics?.fullName) {
          const mergedCustomSections = Array.isArray(parsed.customSections) ? parsed.customSections : [];
          const baseFmt: CustomFormatConfig = {
            ...DEFAULT_CUSTOM_FORMAT,
            ...(parsed.customFormat || {}),
          };
          const migratedOrder = ensureAllSectionsOrdered(
            Array.isArray(baseFmt.sectionOrder) ? baseFmt.sectionOrder : DEFAULT_CUSTOM_FORMAT.sectionOrder,
            mergedCustomSections
          );
          const isArjunSample =
            parsed.basics.fullName.trim().toLowerCase() === SAMPLE_ARJUN_CV.basics.fullName.trim().toLowerCase();
          setCv({
            ...SAMPLE_ARJUN_CV,
            ...parsed,
            experience: Array.isArray(parsed.experience) ? parsed.experience : [],
            customSections: mergedCustomSections,
            sectionTitles: parsed.sectionTitles || {},
            softSkills:
              typeof parsed.softSkills === 'string' && parsed.softSkills.trim()
                ? parsed.softSkills
                : isArjunSample
                ? SAMPLE_ARJUN_CV.softSkills
                : parsed.softSkills ?? '',
            currentFocus:
              typeof parsed.currentFocus === 'string' && parsed.currentFocus.trim()
                ? parsed.currentFocus
                : isArjunSample
                ? SAMPLE_ARJUN_CV.currentFocus
                : parsed.currentFocus ?? '',
            customFormat: {
              ...baseFmt,
              sectionOrder: migratedOrder,
            },
          });
        }
      }
      const savedKey = localStorage.getItem('leafcv_ai_key');
      if (savedKey) {
        setAiKey(savedKey);
        setAiKeySavedBanner('Personal API key saved in this browser.');
      }
      const savedProv = localStorage.getItem('leafcv_ai_provider');
      if (savedProv === 'groq' || savedProv === 'gemini') setAiProvider(savedProv);
    } catch {
      // ignore
    }

    fetch('/api/ai-polish')
      .then((r) => r.json())
      .then((st) => {
        setServerAiStatus({
          groq: Boolean(st?.serverGroqConfigured),
          gemini: Boolean(st?.serverGeminiConfigured),
        });
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('leafcv_state_v2', JSON.stringify(cv));
    } catch {
      // ignore
    }
  }, [cv]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3200);
  };

  const hasLogo = Boolean(
    cv.basics.logoDataUrl &&
      (cv.basics.showLogo ||
        cv.template === 'iit-placement' ||
        (cv.template === 'custom-studio' && customFmt.headerAlign === 'split-logo'))
  );
  const latexCode = useMemo(() => generateLatexCode(cv, hasLogo), [cv, hasLogo]);
  const audit = useMemo(() => runAtsAudit(cv), [cv]);

  // --- Export Actions ---
  const handleCopyLatex = async () => {
    await navigator.clipboard.writeText(latexCode);
    setCopiedTex(true);
    showToast('Copied Overleaf main.tex to clipboard!');
    setTimeout(() => setCopiedTex(false), 2000);
  };

  const handleDownloadTex = () => {
    const blob = new Blob([latexCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'main.tex';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Downloaded main.tex!');
  };

  const handleDownloadOverleafZip = async () => {
    const zip = new JSZip();
    zip.file('main.tex', latexCode);

    if (hasLogo && cv.basics.logoDataUrl) {
      try {
        const res = await fetch(cv.basics.logoDataUrl);
        const blob = await res.blob();
        zip.file('college_logo.png', blob);
      } catch {
        // continue
      }
    }

    const readme = `# Overleaf Quickstart (Generated by LeafCV)\n\n1. Go to https://www.overleaf.com/project\n2. Click **New Project -> Upload Project**\n3. Select this ZIP file.\n4. Overleaf will automatically compile \`main.tex\` into an ATS-friendly PDF!\n`;
    zip.file('README_OVERLEAF.md', readme);

    const content = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(content);
    const a = document.createElement('a');
    a.href = url;
    const safeName = (cv.basics.fullName || 'Resume').trim().replace(/\s+/g, '_');
    a.download = `${safeName}_Overleaf_CV.zip`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Downloaded Overleaf Project .ZIP!');
  };

  const handlePrintPdf = () => {
    setShowLatexModal(false);
    setTimeout(() => window.print(), 120);
  };

  // --- Universal Profile Link Importer ---
  const handleUniversalImport = async () => {
    if (!importUrl.trim()) return;
    setImportLoading(true);
    setImportError('');
    setImportResult(null);
    setReposAddedSuccess('');

    try {
      const res = await fetch('/api/import-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: importUrl.trim(), pastedText: linkedinTextPaste }),
      });
      const data: UniversalImportResult & { error?: string } = await res.json();
      if (!res.ok || data.error) {
        setImportError(data.error || 'Could not import from that link.');
        setImportLoading(false);
        return;
      }

      setImportResult(data);

      // Pre-select top 4 technical repos if GitHub (skipping personal portfolio/profile repos by default!)
      if (data.repos && data.repos.length > 0) {
        const initSel: Record<string, boolean> = {};
        const nonPortfolioRepos = data.repos.filter((r) => !/portfolio|first-project|hello-world/i.test(r.name));
        (nonPortfolioRepos.length > 0 ? nonPortfolioRepos : data.repos).slice(0, 4).forEach((r) => {
          initSel[r.name] = true;
        });
        setSelectedRepoNames(initSel);
      }

      // Auto-sync smart header fields & achievements when recommended!
      setCv((prev) => {
        // Guard against leaking the default SAMPLE_ARJUN_CV or BLANK_STUDENT_CV placeholders when a different user pastes their own GitHub/LinkedIn/LeetCode link!
        const isStillUntouchedArjunSample =
          !hasUserUploadedCv &&
          importedSources.length === 0 &&
          prev.basics.fullName.trim().toUpperCase() === 'ARJUN DEV J' &&
          !data.profileUrl.toLowerCase().includes('arjundj24') &&
          !data.profileUrl.toLowerCase().includes('arjun-dev-j');

        const baseCv: CVData = isStillUntouchedArjunSample
          ? {
              ...BLANK_STUDENT_CV,
              template: prev.template,
              customFormat: prev.customFormat,
              customSections: prev.customSections,
              sectionTitles: prev.sectionTitles,
              basics: {
                ...BLANK_STUDENT_CV.basics,
                fullName: '',
                email: '',
                secondaryEmail: '',
                phone: '',
                location: '',
                githubUrl: '',
                linkedinUrl: '',
                leetcodeUrl: '',
                portfolioUrl: '',
              },
              education: [],
              projects: [],
              skills: [],
              achievements: [],
              softSkills: '',
              currentFocus: '',
            }
          : prev;

        const nextBasics = { ...baseCv.basics };
        if (data.displayName && (nextBasics.fullName === 'YOUR FULL NAME' || !nextBasics.fullName.trim())) {
          nextBasics.fullName = data.displayName.toUpperCase();
        }
        if (data.headlineOrBio && data.platform === 'linkedin' && linkedinTextPaste.trim()) {
          nextBasics.summary = data.headlineOrBio;
        }
        if (data.portfolioUrl && !nextBasics.portfolioUrl.trim()) {
          nextBasics.portfolioUrl = data.portfolioUrl;
        }

        if (data.shouldLinkOnCv) {
          if (data.platform === 'github') nextBasics.githubUrl = data.profileUrl;
          else if (data.platform === 'linkedin') nextBasics.linkedinUrl = data.profileUrl;
          else if (data.platform === 'leetcode') nextBasics.leetcodeUrl = data.profileUrl;
          else if (data.platform === 'website' && data.platformLabel === 'Portfolio') nextBasics.portfolioUrl = data.profileUrl;
          else {
            const existing = nextBasics.extraLinks || [];
            if (!existing.some((l) => l.url === data.profileUrl)) {
              nextBasics.extraLinks = [
                ...existing,
                { id: `link-${Date.now()}`, label: data.platformLabel, url: data.profileUrl },
              ];
            }
          }
        }

        // Remove starter sample placeholder achievement if still untouched when importing real profile data
        const nextAchievements = baseCv.achievements.filter((a) => a.id !== 'ach-b1');
        for (const ach of data.suggestedAchievements) {
          if (!nextAchievements.some((a) => a.title === ach.title)) {
            nextAchievements.unshift({
              id: `ach-imp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              title: ach.title,
              description: ach.description,
              linkUrl: ach.linkUrl,
            });
          }
        }

        return {
          ...baseCv,
          basics: nextBasics,
          achievements: nextAchievements,
        };
      });

      setImportedSources((prev) => [
        { label: data.platformLabel, url: data.profileUrl, summary: data.statsSummary || 'Connected' },
        ...prev.filter((p) => p.url !== data.profileUrl),
      ]);

      // Clear URL input box automatically so user can immediately paste another profile link right away!
      setImportUrl('');
      setLinkedinTextPaste('');

      showToast(`Added ${data.platformLabel} — paste another link or upload CVs whenever ready!`);
    } catch {
      setImportError('Network error while fetching profile link.');
    } finally {
      setImportLoading(false);
    }
  };

  const handleForceAddHeaderLink = (resData: UniversalImportResult) => {
    setCv((prev) => {
      const nextBasics = { ...prev.basics };
      if (resData.platform === 'leetcode') nextBasics.leetcodeUrl = resData.profileUrl;
      else {
        const existing = nextBasics.extraLinks || [];
        if (!existing.some((l) => l.url === resData.profileUrl)) {
          nextBasics.extraLinks = [
            ...existing,
            { id: `link-${Date.now()}`, label: resData.platformLabel, url: resData.profileUrl },
          ];
        }
      }
      return { ...prev, basics: nextBasics };
    });
    showToast(`Added ${resData.platformLabel} link to your CV header!`);
  };

  const handleImportSelectedRepos = () => {
    const ghRepos = importResult?.repos || [];
    const chosen = ghRepos.filter((r) => selectedRepoNames[r.name]);
    if (chosen.length === 0) return;

    const newProjects: ProjectItem[] = chosen.map((r) => ({
      id: `gh-${r.name}-${Date.now()}`,
      title: r.suggestedTitle,
      techStack: r.suggestedStack,
      githubUrl: r.htmlUrl,
      liveUrl: r.homepage || '',
      bullets: r.suggestedBullets,
    }));

    setCv((prev) => {
      const merged = {
        ...prev,
        projects: mergeProjectLists(prev.projects, newProjects),
      };
      return upgradeCvToAtsStandard(merged).upgradedCv;
    });
    setReposAddedSuccess(
      `Added ${newProjects.length} GitHub project${newProjects.length > 1 ? 's' : ''} (${newProjects
        .map((p) => p.title.split('–')[0].trim())
        .join(', ')})! You can keep adding more links or upload old CVs on the right before continuing.`
    );
    showToast(`Added ${newProjects.length} GitHub project(s) — stay in Step 1 to add more links/CVs or click Continue!`);
  };

  // --- Lenient PDF + Image OCR Upload Parser ---
  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.target;
    const files = Array.from(inputEl.files || []);
    if (files.length === 0) return;
    const isImg = files[0].type.startsWith('image/') || /\.(png|jpe?g|webp|bmp)$/i.test(files[0].name);
    setPdfStatus({
      loading: true,
      message: isImg
        ? `Running spatial OCR on ${files.length} CV image${files.length > 1 ? 's' : ''} & reconstructing sections...`
        : 'Reconstructing visual reading order & extracting all CV sections...',
    });

    try {
      const formData = new FormData();
      for (const f of files) formData.append('file', f);
      const res = await fetch('/api/parse-pdf', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) {
        setPdfStatus({ loading: false, message: '', error: data.error || 'Failed to parse CV file/image.' });
        return;
      }

      const ext = data.extracted || {};
      applyExtractedPdfDataToCv(
        ext,
        data.extractedLogoDataUrl,
        // Only apply the uploaded PDF's visual format if the user has NOT already cloned/customized a reference format!
        cv.template === 'custom-studio' && !hasExplicitCustomFormat && data.detectedFormat
          ? data.detectedFormat
          : undefined
      );

      const counts: string[] = [];
      if (ext.summary) counts.push('summary');
      if (ext.education?.length) counts.push(`${ext.education.length} education`);
      if (ext.experience?.length) counts.push(`${ext.experience.length} experience`);
      if (ext.projects?.length) counts.push(`${ext.projects.length} projects`);
      if (ext.skills?.length) counts.push(`${ext.skills.length} skill groups`);
      if (ext.achievements?.length) counts.push(`${ext.achievements.length} achievements`);
      if (ext.softSkills) counts.push('core competencies');
      if (ext.currentFocus) counts.push('current focus');
      if (data.extractedLogoDataUrl) counts.push('college logo');

      const labelNames = files.map((f) => f.name).join(', ');
      setImportedFiles((prev) => {
        const next = [...prev];
        for (const f of files) {
          if (!next.some((item) => item.name === f.name)) {
            next.push({
              name: f.name,
              summary: counts.slice(0, 4).join(', ') || 'contact details',
            });
          }
        }
        return next;
      });

      const wasSequentialMerge = (hasUserUploadedCv || importedSources.length > 0) && files.length === 1;
      setPdfStatus({
        loading: false,
        isCanva: false,
        message:
          files.length > 1
            ? `Smart-Merged & Deduplicated ${files.length} CVs (${labelNames}) into ONE unified Overleaf ATS CV: ${
                counts.length ? counts.join(', ') : 'contact details'
              }! Upload another CV or add profile links on the left before continuing.`
            : wasSequentialMerge
            ? `Merged & Deduplicated ${labelNames} with your current CV & links (${
                counts.length ? counts.join(', ') : 'contact details'
              }) — you can keep adding more CVs/links or click Continue below!`
            : data.isImageOcr
            ? `Extracted & Auto-Upgraded CV from image (${labelNames}) via Spatial OCR (${
                counts.length ? counts.join(', ') : 'contact details'
              })! Add more CVs or profile links, then click Continue.`
            : data.isCanva
            ? `Imported & Auto-Upgraded ${labelNames} (${
                counts.length ? counts.join(', ') : 'contact details'
              }) to 100% Overleaf ATS quality! Add more CVs or profile links, then click Continue.`
            : `Imported & Standardized ${labelNames} (${
                counts.length ? counts.join(', ') : 'contact details'
              })! You can upload another CV or add profile links on the left before continuing.`,
      });
      showToast(
        files.length > 1 || wasSequentialMerge
          ? `Merged & deduplicated ${labelNames} cleanly!`
          : 'Imported & upgraded CV to Overleaf ATS standard!'
      );
    } catch {
      setPdfStatus({ loading: false, message: '', error: 'Could not parse uploaded CV file or image.' });
    } finally {
      inputEl.value = '';
    }
  };

  // --- Logo Upload ---
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCv((prev) => ({
          ...prev,
          basics: { ...prev.basics, showLogo: true, logoDataUrl: reader.result as string },
        }));
        showToast('Updated college logo!');
      }
    };
    reader.readAsDataURL(file);
  };

  // --- AI Bullet Polish ---
  const handlePolishBullet = async (projId: string, bulletIdx: number) => {
    const proj = cv.projects.find((p) => p.id === projId);
    if (!proj) return;
    const rawBullet = proj.bullets[bulletIdx];
    if (!rawBullet.trim()) return;

    const keyId = `${projId}-${bulletIdx}`;
    setPolishingKey(keyId);
    try {
      const res = await fetch('/api/ai-polish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bullet: rawBullet,
          techStack: proj.techStack,
          apiKey: aiKey,
          provider: aiProvider,
        }),
      });
      const data = await res.json();
      if (data.polished) {
        setCv((prev) => ({
          ...prev,
          projects: prev.projects.map((p) =>
            p.id === projId
              ? { ...p, bullets: p.bullets.map((b, i) => (i === bulletIdx ? data.polished : b)) }
              : p
          ),
        }));
        showToast('Rewrote bullet into crisp engineering style!');
      }
    } finally {
      setPolishingKey(null);
    }
  };

  const handlePreviewSelectSection = (sec: PreviewFocusSection) => {
    if (sec === 'currentFocus' || sec === 'competencies') {
      setSection('competencies');
      return;
    }
    setSection(sec as EditorSection);
  };

  const sectionTabs: Array<{ id: EditorSection; label: string; icon: React.ReactNode; count?: number }> = [
    { id: 'basics', label: 'Header & Bio', icon: <User className="w-4 h-4" /> },
    {
      id: 'education',
      label: getSectionHeading(cv, 'education', 'Education'),
      icon: <GraduationCap className="w-4 h-4" />,
      count: cv.education.length,
    },
    {
      id: 'experience',
      label: getSectionHeading(cv, 'experience', 'Experience'),
      icon: <Briefcase className="w-4 h-4" />,
      count: cv.experience.length,
    },
    {
      id: 'projects',
      label: getSectionHeading(cv, 'projects', 'Projects'),
      icon: <FolderGit2 className="w-4 h-4" />,
      count: cv.projects.length,
    },
    {
      id: 'skills',
      label: getSectionHeading(cv, 'skills', 'Skills'),
      icon: <Wrench className="w-4 h-4" />,
      count: cv.skills.length,
    },
    {
      id: 'achievements',
      label: getSectionHeading(cv, 'achievements', 'Achievements'),
      icon: <Award className="w-4 h-4" />,
      count: cv.achievements.length,
    },
    {
      id: 'competencies',
      label: 'Competencies & Focus',
      icon: <Target className="w-4 h-4" />,
    },
    ...(cv.customSections || []).map((cs) => ({
      id: cs.id as EditorSection,
      label: cs.heading || 'Custom Section',
      icon: <Layers className="w-4 h-4" />,
      count: cs.items.length,
    })),
  ];

  const sectionOrder: EditorSection[] = sectionTabs.map((t) => t.id);
  const currentSecIndex = Math.max(0, sectionOrder.indexOf(section));

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col font-sans">
      {/* CLEAN, SPACIOUS TOP NAVBAR */}
      <header className="print:hidden sticky top-0 z-30 bg-white border-b border-slate-200 px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
            <FileCode2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 leading-none">LeafCV</h1>
            <p className="text-xs text-slate-500 mt-1">Simple Overleaf LaTeX CV Builder</p>
          </div>
        </div>

        {/* 3-Step Clear Journey Stepper */}
        <nav className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
          <button
            onClick={() => setStep('setup')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2 ${
              step === 'setup' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold flex items-center justify-center">
              1
            </span>
            Start & Import
          </button>
          <button
            onClick={() => setStep('edit')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2 ${
              step === 'edit' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold flex items-center justify-center">
              2
            </span>
            Fill CV Details
          </button>
          <button
            onClick={() => setStep('export')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2 ${
              step === 'export' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold flex items-center justify-center">
              3
            </span>
            ATS Check & Export
            <span
              className={`ml-1 px-2 py-0.5 text-xs rounded-full font-semibold ${
                audit.score >= 85 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
              }`}
            >
              {audit.score}/100
            </span>
          </button>
        </nav>

        {/* Right Primary Actions */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setShowLatexModal(true)}
            className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium flex items-center gap-2 transition"
          >
            <FileCode2 className="w-4 h-4 text-emerald-600" />
            View LaTeX Code
          </button>
          <button
            onClick={handleDownloadOverleafZip}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center gap-2 shadow-sm transition"
          >
            <Download className="w-4 h-4" />
            Download Overleaf .ZIP
          </button>
        </div>
      </header>

      {/* Toast Notification */}
      {toastMsg && (
        <div className="print:hidden fixed bottom-6 right-6 z-50 bg-slate-900 text-white font-medium text-sm px-4 py-3 rounded-xl shadow-xl flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          {toastMsg}
        </div>
      )}

      {/* =====================================================================
          STEP 1: SPACIOUS ONBOARDING, TEMPLATE PICKER & AUTO-IMPORT
      ===================================================================== */}
      {step === 'setup' && (
        <main className="print:hidden max-w-5xl mx-auto w-full px-6 py-10 space-y-10">
          {/* Hero Welcome */}
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" /> Zero LaTeX Syntax Needed
            </span>
            <h2 className="text-3xl font-bold text-slate-900 tracking-tight">
              Build an Overleaf-Ready CV in 3 Simple Steps
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">
              Pick a clean template below, optionally pull your projects straight from GitHub or an old PDF resume, and download a ready-to-compile Overleaf package.
            </p>
          </div>

          {/* 1. Choose ANY Overleaf Preset OR Build / Clone Your Own Custom CV Format */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-bold text-slate-900">1. Pick Any CV Format — or Clone / Design Your Own</h3>
                <p className="text-xs text-slate-500">
                  Choose from 5 famous Overleaf templates, or click <strong>Custom Format Studio</strong> to match ANY college/company CV format!
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setCv(BLANK_STUDENT_CV);
                    setHasExplicitCustomFormat(false);
                    setHasUserUploadedCv(false);
                    setClonedPdfPayload(null);
                    setCloneStatus('');
                    setImportedSources([]);
                    setImportedFiles([]);
                    setReposAddedSuccess('');
                    setImportResult(null);
                    setPdfStatus({ loading: false, message: '' });
                    showToast('Reset to a clean blank CV — ready to test importing from scratch!');
                  }}
                  className="text-xs font-medium text-slate-600 hover:text-slate-900 px-3 py-1.5 rounded-lg border border-slate-200 bg-white flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Start Blank
                </button>
                <button
                  onClick={() => {
                    setCv(SAMPLE_ARJUN_CV);
                    setHasExplicitCustomFormat(false);
                    setHasUserUploadedCv(false);
                    setClonedPdfPayload(null);
                    setCloneStatus('');
                    setImportedSources([]);
                    setImportedFiles([]);
                    setReposAddedSuccess('');
                    showToast('Loaded Demo Engineering CV!');
                  }}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50"
                >
                  Load Demo Engineering CV
                </button>
              </div>
            </div>

            {/* 6-Card Clean Format Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {(
                [
                  {
                    id: 'campus-emblem',
                    title: 'Campus Logo Format',
                    badge: 'College Drives',
                    desc: 'Official college emblem on top-right, sans-serif font, and clean gray bars.',
                  },
                  {
                    id: 'jakes-ats',
                    title: "Jake's 1-Page ATS",
                    badge: 'Global SWE #1',
                    desc: 'Classic centered serif 1-page Overleaf standard used for FAANG & off-campus SDE roles.',
                  },
                  {
                    id: 'iit-placement',
                    title: 'IIT / NIT Boxed Table',
                    badge: 'Placement Cell',
                    desc: 'Bordered academic table + shaded section banners required by many Indian T&P cells.',
                  },
                  {
                    id: 'deedy-twocol',
                    title: 'Deedy 2-Column Modern',
                    badge: '2-Column',
                    desc: 'Famous 2-column Overleaf layout: Education & Skills sidebar on left, Projects on right.',
                  },
                  {
                    id: 'awesome-cv',
                    title: 'Awesome-CV Executive',
                    badge: 'Modern Accent',
                    desc: 'Bold color-accented typography and horizontal section rules for standout AI/Startup roles.',
                  },
                  {
                    id: 'custom-studio',
                    title: 'Custom / Clone Any Format',
                    badge: 'Build Any Style',
                    desc: 'Upload ANY sample CV PDF, paste any Overleaf .tex, or customize columns, colors & section order!',
                  },
                ] as Array<{ id: TemplateId; title: string; badge: string; desc: string }>
              ).map((tpl) => {
                const active = cv.template === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setCv((p) => ({ ...p, template: tpl.id }))}
                    className={`text-left p-5 rounded-2xl border-2 bg-white transition shadow-sm flex flex-col justify-between ${
                      active ? 'border-emerald-600 ring-4 ring-emerald-50' : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-sm font-bold text-slate-900">{tpl.title}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${
                            active ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {active ? 'Selected' : tpl.badge}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">{tpl.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* EXPANDABLE CUSTOM FORMAT STUDIO & FORMAT CLONER (Opens when 'custom-studio' is selected) */}
            {cv.template === 'custom-studio' && (
              <div className="bg-white rounded-2xl border-2 border-emerald-500/50 p-6 shadow-md space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                      <Sliders className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-base font-bold text-slate-900">Custom CV Format Designer & Format Cloner</h4>
                      <p className="text-xs text-slate-500">
                        Upload any sample CV to copy its layout automatically, or mix-and-match columns, fonts, colors & section order!
                      </p>
                    </div>
                  </div>
                </div>

                {/* Row A: Clone Any Existing Format (Sample PDF or Overleaf .tex) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-slate-800 block">
                      Option A: Upload ANY Sample CV `.PDF` or Image (`.PNG`/`.JPG`) to Clone Its Format
                    </span>
                    <p className="text-[11px] text-slate-500">
                      Have a senior&apos;s CV PDF or even a screenshot/photo of a resume? Upload it and we&apos;ll match its columns, font & section order!
                    </p>
                    <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-300 hover:border-emerald-600 text-xs font-semibold text-slate-800 cursor-pointer shadow-sm">
                      <Upload className="w-3.5 h-3.5 text-emerald-600" />
                      {cloningFormat ? 'Analyzing Format...' : 'Upload Reference PDF or Image'}
                      <input
                        type="file"
                        accept="application/pdf,image/png,image/jpeg,image/webp"
                        multiple
                        onChange={handleCloneFromPdf}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <div className="space-y-2">
                    <span className="text-xs font-bold text-slate-800 block">
                      Option B: Paste Any Overleaf `.tex` Template to Match Its Style
                    </span>
                    <div className="flex flex-col gap-2">
                      <textarea
                        rows={2}
                        value={cloneTexInput}
                        onChange={(e) => setCloneTexInput(e.target.value)}
                        placeholder="Paste multi-line \documentclass... code from any Overleaf template"
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono focus:outline-none focus:border-emerald-600"
                      />
                      <button
                        type="button"
                        onClick={handleCloneFromTex}
                        className="self-start px-4 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                      >
                        {cloningFormat ? 'Matching...' : 'Match Overleaf .tex Style'}
                      </button>
                    </div>
                  </div>

                  {cloneStatus && (
                    <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5">
                      <span>✓ {cloneStatus}</span>
                      {clonedPdfPayload?.extractedData && (
                        <button
                          type="button"
                          onClick={() => {
                            applyExtractedPdfDataToCv(
                              clonedPdfPayload.extractedData,
                              clonedPdfPayload.extractedLogoDataUrl
                            );
                            setClonedPdfPayload(null);
                            showToast(`Imported all CV sections & links from ${clonedPdfPayload.fileName || 'PDF'}!`);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-[11px] shrink-0 transition shadow-sm"
                        >
                          Also Import Text, Projects & Links from This PDF →
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Row B: Visual Mix-and-Match Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                  {/* Columns */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">Page Columns</label>
                    <select
                      value={customFmt.layoutColumns}
                      onChange={(e) => updateCustomFmt({ layoutColumns: e.target.value as CustomFormatConfig['layoutColumns'] })}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
                    >
                      <option value="single">1-Column Standard</option>
                      <option value="two-left">2-Column (Left Sidebar)</option>
                      <option value="two-right">2-Column (Right Sidebar)</option>
                    </select>
                  </div>

                  {/* Header Alignment */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">Header Style</label>
                    <select
                      value={customFmt.headerAlign}
                      onChange={(e) => updateCustomFmt({ headerAlign: e.target.value as CustomFormatConfig['headerAlign'] })}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
                    >
                      <option value="split-logo">Left Info + Right Logo</option>
                      <option value="center">Centered Classic</option>
                      <option value="left">Clean Left-Aligned</option>
                    </select>
                  </div>

                  {/* Font Family */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">Typography</label>
                    <select
                      value={customFmt.fontFamily}
                      onChange={(e) => updateCustomFmt({ fontFamily: e.target.value as CustomFormatConfig['fontFamily'] })}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
                    >
                      <option value="sans">Modern Sans (OpenSans)</option>
                      <option value="serif">Academic Serif (LaTeX)</option>
                      <option value="charter">Charter Serif</option>
                    </select>
                  </div>

                  {/* Section Divider Style */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">Section Divider</label>
                    <select
                      value={customFmt.sectionRule}
                      onChange={(e) => updateCustomFmt({ sectionRule: e.target.value as CustomFormatConfig['sectionRule'] })}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
                    >
                      <option value="thick-gray">Campus Gray Bar</option>
                      <option value="thin-line">Classic Thin Rule</option>
                      <option value="shaded-box">IIT Boxed Banner + Table</option>
                      <option value="accent-bar">Modern Accent Line</option>
                      <option value="none">Minimalist (No Line)</option>
                    </select>
                  </div>

                  {/* Spacing Density & Color */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">Accent Color & Spacing</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={customFmt.accentColor}
                        onChange={(e) => updateCustomFmt({ accentColor: e.target.value })}
                        className="w-9 h-9 rounded-lg border border-slate-300 cursor-pointer p-0.5 bg-white"
                      />
                      <select
                        value={customFmt.density}
                        onChange={(e) => updateCustomFmt({ density: e.target.value as CustomFormatConfig['density'] })}
                        className="flex-1 rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium"
                      >
                        <option value="compact">Compact (1-Page)</option>
                        <option value="balanced">Balanced</option>
                        <option value="spacious">Spacious</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Row C: Reorder Sections Any Way User Wants */}
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-700 block">
                    Section Order (Click arrows to match any CV structure):
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {customFmt.sectionOrder.map((secKey, idx) => (
                      <div
                        key={secKey}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-800"
                      >
                        <span className="text-slate-400">{idx + 1}.</span>
                        <span className="capitalize">{getSectionLabelByKey(secKey)}</span>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveSectionOrder(secKey, -1)}
                          className="p-0.5 hover:text-emerald-600 disabled:opacity-30"
                          title="Move Earlier"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === customFmt.sectionOrder.length - 1}
                          onClick={() => moveSectionOrder(secKey, 1)}
                          className="p-0.5 hover:text-emerald-600 disabled:opacity-30"
                          title="Move Later"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Row D: Instant Live Mini-Preview + Jump to Full A4 Preview */}
                <div className="border-t border-slate-100 pt-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    <span className="font-bold text-slate-800">Active Custom Style:</span>
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold">
                      {customFmt.layoutColumns === 'single'
                        ? '1-Column'
                        : customFmt.layoutColumns === 'two-left'
                        ? '2-Column (Left Sidebar)'
                        : '2-Column (Right Sidebar)'}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-medium capitalize">
                      {customFmt.headerAlign} Header
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-medium capitalize">
                      {customFmt.fontFamily} Font
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-medium">
                      Rule: {customFmt.sectionRule}
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-medium">
                      <span
                        className="w-3 h-3 rounded-full border border-slate-300"
                        style={{ backgroundColor: customFmt.accentColor }}
                      />
                      {customFmt.accentColor}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCustomSetupPreview((v) => !v)}
                      className="px-3.5 py-2 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center gap-1.5 transition"
                    >
                      <PenLine className="w-3.5 h-3.5" />
                      {showCustomSetupPreview ? 'Hide Editable Preview' : 'Show Editable Custom Preview'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStep('edit');
                        setShowLiveFormatDrawer(true);
                      }}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition"
                    >
                      <Eye className="w-3.5 h-3.5" /> Open Split Form + Preview Editor →
                    </button>
                  </div>
                </div>

                {/* Live Editable Custom Format Preview right inside Custom Format Studio */}
                {showCustomSetupPreview && (
                  <div className="rounded-2xl border border-slate-200 bg-slate-200/70 overflow-hidden">
                    <div className="px-4 py-2.5 bg-slate-100 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <PenLine className="w-4 h-4 text-emerald-600" />
                        <span className="font-bold text-slate-800">Editable Custom Format Live Preview</span>
                        <span className="text-slate-500">
                          — Click any text, section header, or hover for <code className="text-emerald-700 font-semibold">+ Add</code> buttons (syncs directly with Step 2 Form!)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setStep('edit')}
                        className="text-emerald-700 hover:underline font-semibold"
                      >
                        Switch to Step 2 Form View →
                      </button>
                    </div>
                    <div className="max-h-[680px] overflow-auto p-4 sm:p-6 flex justify-center items-start">
                      <div style={{ transform: 'scale(0.84)', transformOrigin: 'top center' }}>
                        <CVPreviewSheet
                          cv={cv}
                          editable={true}
                          activeSection={section}
                          onChangeCv={setCv}
                          onSelectSection={(sec) => {
                            handlePreviewSelectSection(sec);
                          }}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 2. Universal One-Box Smart Link & PDF Importer */}
          <section className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900">
              2. Import From Any Profile Link or Old PDF{' '}
              <span className="text-sm font-normal text-slate-500">(GitHub, LinkedIn, LeetCode, HackerRank, Codeforces, Portfolio...)</span>
            </h3>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Universal Smart Link Box (8 columns) */}
              <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
                    <Link2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-slate-900">Universal Profile Link Importer</h4>
                    <p className="text-xs text-slate-500">
                      Paste <strong>any link</strong> one by one — LeafCV auto-detects the platform, pulls live stats/projects, and gives recruiter advice!
                    </p>
                  </div>
                </div>

                {/* Supported platform quick-fill chips */}
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="text-slate-400 font-medium mr-1">Try pasting:</span>
                  {[
                    { label: 'GitHub', sample: 'https://github.com/arjundj24' },
                    { label: 'LinkedIn', sample: 'https://www.linkedin.com/in/arjun-dev-j-352b12348/' },
                    { label: 'LeetCode', sample: 'https://leetcode.com/u/nothing95/' },
                    { label: 'HackerRank', sample: 'https://www.hackerrank.com/profile/sskzm5995' },
                    { label: 'Codeforces', sample: 'https://codeforces.com/profile/tourist' },
                  ].map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => setImportUrl(chip.sample)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-slate-600 font-medium transition"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>

                {/* Single Common URL Input */}
                <div className="flex gap-2.5">
                  <input
                    value={importUrl}
                    onChange={(e) => setImportUrl(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleUniversalImport();
                    }}
                    placeholder="Paste GitHub, LinkedIn, LeetCode, HackerRank, Codeforces, or Portfolio link..."
                    className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-emerald-600"
                  />
                  <button
                    onClick={handleUniversalImport}
                    disabled={importLoading}
                    className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm flex items-center gap-2 shrink-0 transition"
                  >
                    {importLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : 'Smart Import'}
                  </button>
                </div>

                {/* Optional LinkedIn Bio paste helper if user typed a linkedin URL */}
                {importUrl.toLowerCase().includes('linkedin.com') && (
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <label className="block text-xs font-semibold text-slate-700">
                      Optional: Paste your LinkedIn &quot;About&quot; text here (since LinkedIn hides private profiles from bots)
                    </label>
                    <textarea
                      rows={2}
                      value={linkedinTextPaste}
                      onChange={(e) => setLinkedinTextPaste(e.target.value)}
                      placeholder="Paste your LinkedIn summary or headline to import into your CV..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                )}

                {importError && (
                  <p className="text-xs text-rose-600 bg-rose-50 p-3 rounded-xl border border-rose-200">{importError}</p>
                )}

                {/* Imported Result Card */}
                {importResult && (
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-emerald-600 text-white text-xs font-bold">
                          {importResult.platformLabel}
                        </span>
                        <span className="text-xs font-semibold text-slate-800">{importResult.statsSummary}</span>
                      </div>
                      {importResult.shouldLinkOnCv ? (
                        <span className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Added to CV Header
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleForceAddHeaderLink(importResult)}
                          className="text-[11px] font-semibold text-indigo-600 hover:underline"
                        >
                          + Add Link to CV Anyway
                        </button>
                      )}
                    </div>

                    {importResult.recruiterAdvice.length > 0 && (
                      <div
                        className={`p-3 rounded-xl border text-xs space-y-1 ${
                          importResult.shouldLinkOnCv
                            ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                            : 'bg-amber-50 border-amber-200 text-amber-900'
                        }`}
                      >
                        <div className="font-bold flex items-center gap-1.5">
                          {importResult.shouldLinkOnCv ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                          )}
                          Recruiter Insight
                        </div>
                        <ul className="list-disc pl-4 space-y-0.5">
                          {importResult.recruiterAdvice.map((tip, i) => (
                            <li key={i}>{tip}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* If GitHub repos returned, let user pick repos */}
                    {importResult.repos && importResult.repos.length > 0 && (
                      <div className="space-y-2.5 pt-1">
                        <div className="text-xs font-bold text-slate-700">Select GitHub Repositories to Add to Projects:</div>
                        <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                          {importResult.repos.map((repo) => (
                            <label
                              key={repo.name}
                              className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={Boolean(selectedRepoNames[repo.name])}
                                onChange={(e) =>
                                  setSelectedRepoNames((prev) => ({ ...prev, [repo.name]: e.target.checked }))
                                }
                                className="mt-0.5 w-4 h-4 rounded text-emerald-600"
                              />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-semibold text-slate-900 truncate">{repo.suggestedTitle}</span>
                                  <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
                                    {repo.language}
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-500 line-clamp-1">
                                  {repo.description || repo.suggestedStack}
                                </p>
                              </div>
                            </label>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={handleImportSelectedRepos}
                          className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Add Selected GitHub Projects to CV (Stay Here to Add More Links / CVs)
                        </button>
                        {reposAddedSuccess && (
                          <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-[11px] font-medium flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{reposAddedSuccess}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Connected Profiles Trail */}
                {importedSources.length > 0 && (
                  <div className="pt-1 flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-semibold text-slate-500">
                      Imported Links ({importedSources.length}):
                    </span>
                    {importedSources.map((src) => (
                      <span
                        key={src.url}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-medium"
                      >
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        {src.label}
                      </span>
                    ))}
                    <span className="text-[11px] text-slate-400">
                      — Paste another URL above to add more!
                    </span>
                  </div>
                )}
              </div>

              {/* Lenient PDF + Image OCR Upload Card (5 columns) */}
              <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                      <Upload className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-base font-bold text-slate-900">Upload Old PDF, Canva CV, or CV Image</h4>
                      <p className="text-xs text-slate-500">
                        Auto-upgrades raw CVs to Overleaf ATS quality & smart-merges multiple PDFs
                      </p>
                    </div>
                  </div>

                  <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-indigo-500 rounded-2xl p-7 cursor-pointer bg-slate-50/70 transition text-center">
                    <Upload className="w-7 h-7 text-slate-400 mb-2" />
                    <span className="text-sm font-semibold text-slate-700">
                      {importedFiles.length > 0
                        ? '+ Upload Another `.PDF` or CV Image to Merge'
                        : 'Upload 1 or Multiple `.PDF`s / CV Images (`.PNG`, `.JPG`, `.WEBP`)'}
                    </span>
                    <span className="text-xs text-slate-500 mt-1">
                      {importedFiles.length > 0
                        ? 'Smart-merges & deduplicates with your already imported CVs & links!'
                        : 'Select 1+ files now, or upload one by one — stays in Step 1 until you click Continue'}
                    </span>
                    <input
                      type="file"
                      accept="application/pdf,image/png,image/jpeg,image/webp"
                      multiple
                      onChange={handlePdfUpload}
                      className="hidden"
                    />
                  </label>

                  {/* Uploaded CVs Trail */}
                  {importedFiles.length > 0 && (
                    <div className="pt-1 flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-semibold text-slate-500">
                        Merged CVs ({importedFiles.length}):
                      </span>
                      {importedFiles.map((f) => (
                        <span
                          key={f.name}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-800 text-[11px] font-medium"
                        >
                          <CheckCircle2 className="w-3 h-3 text-indigo-600" />
                          {f.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {pdfStatus.loading && <p className="text-sm text-indigo-600 font-medium">{pdfStatus.message}</p>}
                {pdfStatus.error && <p className="text-xs text-rose-600 bg-rose-50 p-3 rounded-xl">{pdfStatus.error}</p>}
                {pdfStatus.message && !pdfStatus.loading && (
                  <div
                    className={`p-3.5 rounded-xl border text-xs leading-relaxed ${
                      pdfStatus.isCanva
                        ? 'bg-amber-50 border-amber-200 text-amber-900'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    }`}
                  >
                    {pdfStatus.message}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Bottom Unified Import Summary & Continue CTA */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-sm font-bold text-slate-900">
                {importedSources.length > 0 || importedFiles.length > 0
                  ? `Ready to review: ${importedSources.length} profile link${
                      importedSources.length === 1 ? '' : 's'
                    } & ${importedFiles.length} CV file${importedFiles.length === 1 ? '' : 's'} merged (${cv.projects.length} projects, ${cv.education.length} education)`
                  : 'Done selecting your template, profile links, and old CVs?'}
              </div>
              <p className="text-xs text-slate-500">
                You can keep adding as many profile links and old CVs above as you want — everything merges automatically without jumping ahead until you click Continue.
              </p>
            </div>
            <button
              onClick={() => setStep('edit')}
              className="px-7 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm sm:text-base shadow-md flex items-center gap-2.5 shrink-0 transition"
            >
              Continue to Step 2: Edit CV Details
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </main>
      )}

      {/* =====================================================================
          STEP 2: FOCUSED ONE-SECTION-AT-A-TIME EDITOR + CLEAN LIVE PREVIEW
      ===================================================================== */}
      {step === 'edit' && (
        <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 print:block">
          {/* LEFT SIDE: Clean Guided Form (Only ONE section shown at a time!) */}
          <div className="print:hidden lg:col-span-6 xl:col-span-5 bg-white border-r border-slate-200 flex flex-col lg:h-[calc(100vh-69px)]">
            {/* Section Pill Bar + "+ Add Section" Button */}
            <div className="px-6 py-3.5 border-b border-slate-200 bg-slate-50/80 flex items-center gap-2 overflow-x-auto">
              {sectionTabs.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setSection(t.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 shrink-0 transition ${
                    section === t.id
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {t.icon}
                  {t.label}
                  {typeof t.count === 'number' && (
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                        section === t.id ? 'bg-slate-700 text-slate-200' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {t.count}
                    </span>
                  )}
                </button>
              ))}

              {/* Prominent "+ Add Section" Pill */}
              <button
                type="button"
                onClick={() => setShowAddSectionModal(true)}
                className="px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 border-2 border-dashed border-emerald-500 text-emerald-700 bg-emerald-50/70 hover:bg-emerald-100 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                Add New Section
              </button>
            </div>

            {/* Active Section Form Body (Generous Padding & Large Inputs) */}
            <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6">
              {/* SECTION 1: BASICS */}
              {section === 'basics' && (
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-xl font-bold text-slate-900">Header & Contact Info</h2>
                      <p className="text-sm text-slate-500">Shown at the very top of your CV</p>
                    </div>
                    {(cv.template === 'campus-emblem' ||
                      cv.template === 'iit-placement' ||
                      (cv.template === 'custom-studio' && customFmt.headerAlign === 'split-logo')) && (
                      <label className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer flex items-center gap-1.5">
                        <Upload className="w-3.5 h-3.5 text-emerald-600" />
                        Change Logo
                        <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                      </label>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <CleanInput
                      label="Full Name"
                      value={cv.basics.fullName}
                      onChange={(v) => setCv({ ...cv, basics: { ...cv.basics, fullName: v } })}
                    />
                    <CleanInput
                      label="College Name or Role Title"
                      value={cv.basics.collegeOrTitle}
                      onChange={(v) => setCv({ ...cv, basics: { ...cv.basics, collegeOrTitle: v } })}
                    />
                    <CleanInput
                      label="Personal Email (Gmail recommended)"
                      value={cv.basics.email}
                      onChange={(v) => setCv({ ...cv, basics: { ...cv.basics, email: v } })}
                    />
                    <CleanInput
                      label="College Email (Optional)"
                      value={cv.basics.secondaryEmail}
                      onChange={(v) => setCv({ ...cv, basics: { ...cv.basics, secondaryEmail: v } })}
                    />
                    <CleanInput
                      label="Phone Number"
                      value={cv.basics.phone}
                      onChange={(v) => setCv({ ...cv, basics: { ...cv.basics, phone: v } })}
                    />
                    <CleanInput
                      label="GitHub Profile Link"
                      value={cv.basics.githubUrl}
                      onChange={(v) => setCv({ ...cv, basics: { ...cv.basics, githubUrl: v } })}
                    />
                    <CleanInput
                      label="LinkedIn Profile Link"
                      value={cv.basics.linkedinUrl}
                      onChange={(v) => setCv({ ...cv, basics: { ...cv.basics, linkedinUrl: v } })}
                    />
                    <CleanInput
                      label="LeetCode Link (Optional)"
                      value={cv.basics.leetcodeUrl}
                      placeholder="Leave empty if just starting out"
                      onChange={(v) => setCv({ ...cv, basics: { ...cv.basics, leetcodeUrl: v } })}
                    />
                    <CleanInput
                      label="City / State / Location (Optional)"
                      value={cv.basics.location}
                      placeholder="e.g. Kerala, India"
                      onChange={(v) => setCv({ ...cv, basics: { ...cv.basics, location: v } })}
                    />
                    <CleanInput
                      label="Portfolio Website (Optional)"
                      value={cv.basics.portfolioUrl}
                      placeholder="https://yourportfolio.com"
                      onChange={(v) => setCv({ ...cv, basics: { ...cv.basics, portfolioUrl: v } })}
                    />
                  </div>

                  {/* Custom Additional Profile Links (HackerRank, Codeforces, Kaggle, Portfolio, etc.) */}
                  <div className="pt-2 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700">
                        Extra Profile Links (HackerRank, Codeforces, Kaggle, Medium, Google Scholar...)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setCv({
                            ...cv,
                            basics: {
                              ...cv.basics,
                              extraLinks: [
                                ...(cv.basics.extraLinks || []),
                                { id: `ex-${Date.now()}`, label: 'HackerRank', url: '' },
                              ],
                            },
                          })
                        }
                        className="text-xs font-semibold text-emerald-700 hover:underline flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Any Link
                      </button>
                    </div>

                    {(cv.basics.extraLinks || []).map((lnk) => (
                      <div key={lnk.id} className="flex items-center gap-2">
                        <input
                          value={lnk.label}
                          placeholder="Label (e.g. Kaggle)"
                          onChange={(e) =>
                            setCv({
                              ...cv,
                              basics: {
                                ...cv.basics,
                                extraLinks: (cv.basics.extraLinks || []).map((l) =>
                                  l.id === lnk.id ? { ...l, label: e.target.value } : l
                                ),
                              },
                            })
                          }
                          className="w-36 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-600"
                        />
                        <input
                          value={lnk.url}
                          placeholder="https://..."
                          onChange={(e) =>
                            setCv({
                              ...cv,
                              basics: {
                                ...cv.basics,
                                extraLinks: (cv.basics.extraLinks || []).map((l) =>
                                  l.id === lnk.id ? { ...l, url: e.target.value } : l
                                ),
                              },
                            })
                          }
                          className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-600"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setCv({
                              ...cv,
                              basics: {
                                ...cv.basics,
                                extraLinks: (cv.basics.extraLinks || []).filter((l) => l.id !== lnk.id),
                              },
                            })
                          }
                          className="p-2 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Custom Extra Header Details (Roll No, DOB, Languages, Branch, etc.) */}
                  <div className="pt-1 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700">
                        Extra Header Details (Roll No, Branch, Languages, DOB — add anything required)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setCv({
                            ...cv,
                            basics: {
                              ...cv.basics,
                              extraDetails: [
                                ...(cv.basics.extraDetails || []),
                                { id: `hd-${Date.now()}`, label: 'Roll No', value: '' },
                              ],
                            },
                          })
                        }
                        className="text-xs font-semibold text-emerald-700 hover:underline flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Header Detail
                      </button>
                    </div>

                    {(cv.basics.extraDetails || []).map((hd) => (
                      <div key={hd.id} className="flex items-center gap-2">
                        <input
                          value={hd.label}
                          placeholder="Label (e.g. Roll No)"
                          onChange={(e) =>
                            setCv({
                              ...cv,
                              basics: {
                                ...cv.basics,
                                extraDetails: (cv.basics.extraDetails || []).map((d) =>
                                  d.id === hd.id ? { ...d, label: e.target.value } : d
                                ),
                              },
                            })
                          }
                          className="w-36 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-600"
                        />
                        <input
                          value={hd.value}
                          placeholder="Value (e.g. NSS24CS021)"
                          onChange={(e) =>
                            setCv({
                              ...cv,
                              basics: {
                                ...cv.basics,
                                extraDetails: (cv.basics.extraDetails || []).map((d) =>
                                  d.id === hd.id ? { ...d, value: e.target.value } : d
                                ),
                              },
                            })
                          }
                          className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-600"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setCv({
                              ...cv,
                              basics: {
                                ...cv.basics,
                                extraDetails: (cv.basics.extraDetails || []).filter((d) => d.id !== hd.id),
                              },
                            })
                          }
                          className="p-2 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {cv.template === 'campus-emblem' && (
                    <label className="flex items-center gap-2.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cv.basics.showLogo}
                        onChange={(e) => setCv({ ...cv, basics: { ...cv.basics, showLogo: e.target.checked } })}
                        className="w-4 h-4 rounded text-emerald-600"
                      />
                      <span className="text-sm font-medium text-slate-700">Show college emblem on top-right of CV</span>
                    </label>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Short Summary (2–3 lines)</label>
                    <textarea
                      rows={4}
                      value={cv.basics.summary}
                      onChange={(e) => setCv({ ...cv, basics: { ...cv.basics, summary: e.target.value } })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600 leading-relaxed"
                    />
                  </div>
                </div>
              )}

              {/* SECTION 2: EDUCATION */}
              {section === 'education' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <input
                          value={getSectionHeading(cv, 'education', 'Education')}
                          onChange={(e) => updateBuiltinSectionTitle('education', e.target.value)}
                          className="text-xl font-bold text-slate-900 bg-transparent border-b border-dashed border-slate-300 focus:border-emerald-600 focus:outline-none pb-0.5"
                          title="Click to rename this section header"
                        />
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        Click the heading above to rename it • Add degrees, schools & optional coursework/honors bullets
                      </p>
                    </div>
                    <button
                      onClick={() =>
                        setCv({
                          ...cv,
                          education: [
                            ...cv.education,
                            {
                              id: `edu-${Date.now()}`,
                              degree: 'B.Tech / Class XII',
                              institution: 'School or College Name',
                              period: '2024–Present (Exp. 2028)',
                              score: 'CGPA: 9.0',
                              details: [],
                            },
                          ],
                        })
                      }
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" /> Add Education
                    </button>
                  </div>

                  <div className="space-y-4">
                    {cv.education.map((edu, idx) => (
                      <div key={edu.id} className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                            Qualification #{idx + 1}
                          </span>
                          <button
                            onClick={() => setCv({ ...cv, education: cv.education.filter((e) => e.id !== edu.id) })}
                            className="text-slate-400 hover:text-rose-600 text-xs flex items-center gap-1"
                          >
                            <Trash2 className="w-4 h-4" /> Remove
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <CleanInput
                            label="Degree / Class"
                            value={edu.degree}
                            onChange={(v) =>
                              setCv({
                                ...cv,
                                education: cv.education.map((e) => (e.id === edu.id ? { ...e, degree: v } : e)),
                              })
                            }
                          />
                          <CleanInput
                            label="College / School"
                            value={edu.institution}
                            onChange={(v) =>
                              setCv({
                                ...cv,
                                education: cv.education.map((e) => (e.id === edu.id ? { ...e, institution: v } : e)),
                              })
                            }
                          />
                          <CleanInput
                            label="Years / Expected Graduation"
                            value={edu.period}
                            onChange={(v) =>
                              setCv({
                                ...cv,
                                education: cv.education.map((e) => (e.id === edu.id ? { ...e, period: v } : e)),
                              })
                            }
                          />
                          <CleanInput
                            label="CGPA or Percentage"
                            value={edu.score}
                            onChange={(v) =>
                              setCv({
                                ...cv,
                                education: cv.education.map((e) => (e.id === edu.id ? { ...e, score: v } : e)),
                              })
                            }
                          />
                        </div>

                        {/* Optional Additional Details / Coursework / Honors List under Education */}
                        <div className="pt-1 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-600">
                              Extra Details (Relevant Coursework, Honors, Minor, Rank...)
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setCv({
                                  ...cv,
                                  education: cv.education.map((e) =>
                                    e.id === edu.id ? { ...e, details: [...(e.details || []), ''] } : e
                                  ),
                                })
                              }
                              className="text-xs font-semibold text-emerald-700 hover:underline flex items-center gap-1"
                            >
                              <Plus className="w-3.5 h-3.5" /> Add Detail Line
                            </button>
                          </div>
                          {(edu.details || []).map((det, dIdx) => (
                            <div key={dIdx} className="flex items-center gap-2">
                              <input
                                value={det}
                                placeholder="e.g. Relevant Coursework: Operating Systems, DBMS, DSA, Machine Learning"
                                onChange={(e) =>
                                  setCv({
                                    ...cv,
                                    education: cv.education.map((ed) =>
                                      ed.id === edu.id
                                        ? {
                                            ...ed,
                                            details: (ed.details || []).map((item, i) => (i === dIdx ? e.target.value : item)),
                                          }
                                        : ed
                                    ),
                                  })
                                }
                                className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-600"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setCv({
                                    ...cv,
                                    education: cv.education.map((ed) =>
                                      ed.id === edu.id
                                        ? { ...ed, details: (ed.details || []).filter((_, i) => i !== dIdx) }
                                        : ed
                                    ),
                                  })
                                }
                                className="p-1.5 text-slate-400 hover:text-rose-600"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* SECTION 2.5: EXPERIENCE / INTERNSHIPS */}
              {section === 'experience' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <input
                        value={getSectionHeading(cv, 'experience', 'Experience')}
                        onChange={(e) => updateBuiltinSectionTitle('experience', e.target.value)}
                        className="text-xl font-bold text-slate-900 bg-transparent border-b border-dashed border-slate-300 focus:border-emerald-600 focus:outline-none pb-0.5"
                        title="Click to rename this section header"
                      />
                      <p className="text-xs text-slate-500 mt-1">
                        Internships, part-time roles, open-source fellowships, or freelance work (leave empty to hide from CV)
                      </p>
                    </div>
                    <button
                      onClick={() =>
                        setCv({
                          ...cv,
                          experience: [
                            ...cv.experience,
                            {
                              id: `exp-${Date.now()}`,
                              role: 'Software Engineering Intern',
                              company: 'Organization / Company Name',
                              period: 'May 2026 – Jul 2026',
                              location: 'Remote / City',
                              linkUrl: '',
                              bullets: ['Developed backend APIs and improved system reliability across core workflows.'],
                            },
                          ],
                        })
                      }
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" /> Add Experience
                    </button>
                  </div>

                  {cv.experience.length === 0 ? (
                    <div className="p-8 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/60 text-center space-y-3">
                      <p className="text-sm font-medium text-slate-600">
                        No internships or work experience added yet (this section automatically stays hidden on your CV until you add one).
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setCv({
                            ...cv,
                            experience: [
                              {
                                id: `exp-${Date.now()}`,
                                role: 'Software Engineering Intern',
                                company: 'Company / Startup Name',
                                period: 'Summer 2026',
                                location: 'Remote',
                                linkUrl: '',
                                bullets: ['Built scalable features and collaborated with engineering teams.'],
                              },
                            ],
                          })
                        }
                        className="px-4 py-2 rounded-xl bg-white border border-slate-300 hover:border-emerald-600 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 shadow-sm"
                      >
                        <Plus className="w-3.5 h-3.5 text-emerald-600" /> Add Your First Internship / Role
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {cv.experience.map((exp, idx) => (
                        <div key={exp.id} className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-4">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                              Experience #{idx + 1}
                            </span>
                            <button
                              onClick={() => setCv({ ...cv, experience: cv.experience.filter((x) => x.id !== exp.id) })}
                              className="text-slate-400 hover:text-rose-600 text-xs flex items-center gap-1"
                            >
                              <Trash2 className="w-4 h-4" /> Remove
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <CleanInput
                              label="Role / Position Title"
                              value={exp.role}
                              onChange={(v) =>
                                setCv({
                                  ...cv,
                                  experience: cv.experience.map((x) => (x.id === exp.id ? { ...x, role: v } : x)),
                                })
                              }
                            />
                            <CleanInput
                              label="Company / Organization"
                              value={exp.company}
                              onChange={(v) =>
                                setCv({
                                  ...cv,
                                  experience: cv.experience.map((x) => (x.id === exp.id ? { ...x, company: v } : x)),
                                })
                              }
                            />
                            <CleanInput
                              label="Dates / Duration"
                              value={exp.period}
                              onChange={(v) =>
                                setCv({
                                  ...cv,
                                  experience: cv.experience.map((x) => (x.id === exp.id ? { ...x, period: v } : x)),
                                })
                              }
                            />
                            <CleanInput
                              label="Location (or Remote)"
                              value={exp.location}
                              onChange={(v) =>
                                setCv({
                                  ...cv,
                                  experience: cv.experience.map((x) => (x.id === exp.id ? { ...x, location: v } : x)),
                                })
                              }
                            />
                          </div>

                          <CleanInput
                            label="Proof / Certificate / Company Link (Optional)"
                            value={exp.linkUrl || ''}
                            placeholder="https://..."
                            onChange={(v) =>
                              setCv({
                                ...cv,
                                experience: cv.experience.map((x) => (x.id === exp.id ? { ...x, linkUrl: v } : x)),
                              })
                            }
                          />

                          <div className="space-y-2.5 pt-1">
                            <div className="flex items-center justify-between">
                              <label className="text-xs font-semibold text-slate-700">Responsibilities & Impact Bullets</label>
                              <button
                                type="button"
                                onClick={() =>
                                  setCv({
                                    ...cv,
                                    experience: cv.experience.map((x) =>
                                      x.id === exp.id ? { ...x, bullets: [...x.bullets, ''] } : x
                                    ),
                                  })
                                }
                                className="text-xs font-semibold text-emerald-700 hover:underline flex items-center gap-1"
                              >
                                <Plus className="w-3.5 h-3.5" /> Add Bullet Point
                              </button>
                            </div>
                            {exp.bullets.map((bl, bIdx) => (
                              <div key={bIdx} className="flex items-start gap-2">
                                <textarea
                                  rows={2}
                                  value={bl}
                                  onChange={(e) =>
                                    setCv({
                                      ...cv,
                                      experience: cv.experience.map((x) =>
                                        x.id === exp.id
                                          ? { ...x, bullets: x.bullets.map((item, i) => (i === bIdx ? e.target.value : item)) }
                                          : x
                                      ),
                                    })
                                  }
                                  className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCv({
                                      ...cv,
                                      experience: cv.experience.map((x) =>
                                        x.id === exp.id
                                          ? { ...x, bullets: x.bullets.filter((_, i) => i !== bIdx) }
                                          : x
                                      ),
                                    })
                                  }
                                  className="p-2 text-slate-400 hover:text-rose-600"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* SECTION 3: PROJECTS */}
              {section === 'projects' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <input
                        value={getSectionHeading(cv, 'projects', 'Projects')}
                        onChange={(e) => updateBuiltinSectionTitle('projects', e.target.value)}
                        className="text-xl font-bold text-slate-900 bg-transparent border-b border-dashed border-slate-300 focus:border-emerald-600 focus:outline-none pb-0.5"
                        title="Click to rename this section header"
                      />
                      <p className="text-xs text-slate-500 mt-1">
                        Add as many projects, links & bullet points as you want • Click &quot;Polish&quot; to make bullets crisp
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setShowAiDrawer(!showAiDrawer)}
                        className={`px-3 py-2 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition ${
                          aiKey.trim() || serverAiStatus.groq || serverAiStatus.gemini
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100/70'
                            : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600'
                        }`}
                      >
                        <KeyRound className="w-3.5 h-3.5 text-indigo-600" />
                        {aiKey.trim()
                          ? 'Custom AI Key Active ✓'
                          : serverAiStatus.groq || serverAiStatus.gemini
                          ? 'Cloud AI Active ✓'
                          : 'AI Key (Optional)'}
                      </button>
                      <button
                        onClick={() =>
                          setCv({
                            ...cv,
                            projects: [
                              {
                                id: `proj-${Date.now()}`,
                                title: 'New Project Title',
                                techStack: 'Python, FastAPI, React',
                                githubUrl: '',
                                liveUrl: '',
                                bullets: ['Built a full-stack web application featuring user authentication and REST APIs.'],
                              },
                              ...cv.projects,
                            ],
                          })
                        }
                        className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center gap-1.5"
                      >
                        <Plus className="w-4 h-4" /> Add Project
                      </button>
                    </div>
                  </div>

                  {showAiDrawer && (
                    <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="space-y-0.5">
                          <span className="text-xs font-bold text-indigo-950 block">
                            Cloud AI Bullet Polisher Settings
                          </span>
                          {(serverAiStatus.groq || serverAiStatus.gemini) && !aiKey.trim() && (
                            <span className="text-[11px] font-medium text-emerald-700 block">
                              ✓ Server Cloud AI ({serverAiStatus.groq ? 'Groq 120B' : 'Gemini Flash'}) is already enabled for everyone — no personal key needed!
                            </span>
                          )}
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setAiProvider('groq');
                              try {
                                localStorage.setItem('leafcv_ai_provider', 'groq');
                              } catch {}
                            }}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                              aiProvider === 'groq' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600'
                            }`}
                          >
                            Groq
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setAiProvider('gemini');
                              try {
                                localStorage.setItem('leafcv_ai_provider', 'gemini');
                              } catch {}
                            }}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                              aiProvider === 'gemini' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600'
                            }`}
                          >
                            Gemini
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="password"
                          value={aiKey}
                          placeholder={
                            aiProvider === 'groq'
                              ? 'Optional: Paste personal gsk_... key (stored in your browser only)'
                              : 'Optional: Paste personal AIzaSy... key (stored in your browser only)'
                          }
                          onChange={(e) => {
                            setAiKey(e.target.value);
                            setAiKeySavedBanner('');
                          }}
                          className="flex-1 rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const cleaned = aiKey.trim();
                            try {
                              if (cleaned) {
                                localStorage.setItem('leafcv_ai_key', cleaned);
                                localStorage.setItem('leafcv_ai_provider', aiProvider);
                                setAiKeySavedBanner(`✓ Saved ${aiProvider.toUpperCase()} API key in this browser!`);
                                showToast(`Saved ${aiProvider.toUpperCase()} API key!`);
                              } else {
                                localStorage.removeItem('leafcv_ai_key');
                                setAiKeySavedBanner(
                                  serverAiStatus.groq || serverAiStatus.gemini
                                    ? 'Cleared personal key — using built-in Server Cloud AI.'
                                    : 'Cleared personal key.'
                                );
                                showToast('Cleared personal API key.');
                              }
                            } catch {
                              // ignore
                            }
                          }}
                          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shrink-0 transition"
                        >
                          Save Key
                        </button>
                        {aiKey.trim() && (
                          <button
                            type="button"
                            onClick={() => {
                              setAiKey('');
                              try {
                                localStorage.removeItem('leafcv_ai_key');
                              } catch {}
                              setAiKeySavedBanner(
                                serverAiStatus.groq || serverAiStatus.gemini
                                  ? 'Cleared personal key — using built-in Server Cloud AI.'
                                  : 'Cleared personal key.'
                              );
                              showToast('Cleared personal API key.');
                            }}
                            className="px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-600 text-xs font-medium shrink-0"
                          >
                            Clear
                          </button>
                        )}
                      </div>

                      {aiKeySavedBanner && (
                        <p className="text-[11px] font-semibold text-emerald-700">{aiKeySavedBanner}</p>
                      )}
                    </div>
                  )}

                  <div className="space-y-5">
                    {cv.projects.map((proj, pIndex) => (
                      <div key={proj.id} className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-4">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                            Project #{pIndex + 1}
                          </span>
                          <button
                            onClick={() => setCv({ ...cv, projects: cv.projects.filter((p) => p.id !== proj.id) })}
                            className="text-slate-400 hover:text-rose-600 text-xs flex items-center gap-1"
                          >
                            <Trash2 className="w-4 h-4" /> Delete Project
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <CleanInput
                            label="Project Name"
                            value={proj.title}
                            onChange={(v) =>
                              setCv({
                                ...cv,
                                projects: cv.projects.map((p) => (p.id === proj.id ? { ...p, title: v } : p)),
                              })
                            }
                          />
                          <CleanInput
                            label="Tech Stack (comma-separated)"
                            value={proj.techStack}
                            onChange={(v) =>
                              setCv({
                                ...cv,
                                projects: cv.projects.map((p) => (p.id === proj.id ? { ...p, techStack: v } : p)),
                              })
                            }
                          />
                          <CleanInput
                            label="GitHub Link"
                            value={proj.githubUrl}
                            onChange={(v) =>
                              setCv({
                                ...cv,
                                projects: cv.projects.map((p) => (p.id === proj.id ? { ...p, githubUrl: v } : p)),
                              })
                            }
                          />
                          <CleanInput
                            label="Live Website Link (Optional)"
                            value={proj.liveUrl}
                            onChange={(v) =>
                              setCv({
                                ...cv,
                                projects: cv.projects.map((p) => (p.id === proj.id ? { ...p, liveUrl: v } : p)),
                              })
                            }
                          />
                        </div>

                        {/* Extra Project Links (Paper, Video Demo, Docs, Kaggle Notebook, APK, etc.) */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-600">
                              Optional Date or Extra Project Links (Demo Video, Paper, Docs, Dataset...)
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setCv({
                                  ...cv,
                                  projects: cv.projects.map((p) =>
                                    p.id === proj.id
                                      ? {
                                          ...p,
                                          extraLinks: [
                                            ...(p.extraLinks || []),
                                            { id: `pl-${Date.now()}`, label: 'Demo Video', url: '' },
                                          ],
                                        }
                                      : p
                                  ),
                                })
                              }
                              className="text-xs font-semibold text-emerald-700 hover:underline flex items-center gap-1"
                            >
                              <Plus className="w-3.5 h-3.5" /> Add Extra Project Link
                            </button>
                          </div>

                          <input
                            value={proj.period || ''}
                            placeholder="Optional Date / Timeline (e.g. Jan 2026 – Mar 2026)"
                            onChange={(e) =>
                              setCv({
                                ...cv,
                                projects: cv.projects.map((p) => (p.id === proj.id ? { ...p, period: e.target.value } : p)),
                              })
                            }
                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-emerald-600"
                          />

                          {(proj.extraLinks || []).map((pl) => (
                            <div key={pl.id} className="flex items-center gap-2">
                              <input
                                value={pl.label}
                                placeholder="Link Label (e.g. Paper)"
                                onChange={(e) =>
                                  setCv({
                                    ...cv,
                                    projects: cv.projects.map((p) =>
                                      p.id === proj.id
                                        ? {
                                            ...p,
                                            extraLinks: (p.extraLinks || []).map((item) =>
                                              item.id === pl.id ? { ...item, label: e.target.value } : item
                                            ),
                                          }
                                        : p
                                    ),
                                  })
                                }
                                className="w-36 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800"
                              />
                              <input
                                value={pl.url}
                                placeholder="https://..."
                                onChange={(e) =>
                                  setCv({
                                    ...cv,
                                    projects: cv.projects.map((p) =>
                                      p.id === proj.id
                                        ? {
                                            ...p,
                                            extraLinks: (p.extraLinks || []).map((item) =>
                                              item.id === pl.id ? { ...item, url: e.target.value } : item
                                            ),
                                          }
                                        : p
                                    ),
                                  })
                                }
                                className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setCv({
                                    ...cv,
                                    projects: cv.projects.map((p) =>
                                      p.id === proj.id
                                        ? { ...p, extraLinks: (p.extraLinks || []).filter((item) => item.id !== pl.id) }
                                        : p
                                    ),
                                  })
                                }
                                className="p-1.5 text-slate-400 hover:text-rose-600"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          ))}
                        </div>

                        {/* Bullet Points */}
                        <div className="space-y-2.5 pt-1">
                          <div className="flex items-center justify-between">
                            <label className="text-xs font-semibold text-slate-700">What did you build & achieve?</label>
                            <button
                              onClick={() =>
                                setCv({
                                  ...cv,
                                  projects: cv.projects.map((p) =>
                                    p.id === proj.id ? { ...p, bullets: [...p.bullets, ''] } : p
                                  ),
                                })
                              }
                              className="text-xs font-semibold text-emerald-700 hover:underline"
                            >
                              + Add Bullet Point
                            </button>
                          </div>

                          {proj.bullets.map((bText, bIdx) => {
                            const isPolishing = polishingKey === `${proj.id}-${bIdx}`;
                            return (
                              <div key={bIdx} className="flex items-start gap-2">
                                <textarea
                                  rows={2}
                                  value={bText}
                                  onChange={(e) =>
                                    setCv({
                                      ...cv,
                                      projects: cv.projects.map((p) =>
                                        p.id === proj.id
                                          ? { ...p, bullets: p.bullets.map((bl, idx) => (idx === bIdx ? e.target.value : bl)) }
                                          : p
                                      ),
                                    })
                                  }
                                  className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
                                />
                                <button
                                  type="button"
                                  disabled={isPolishing}
                                  onClick={() => handlePolishBullet(proj.id, bIdx)}
                                  className="px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-semibold flex items-center gap-1 shrink-0 transition"
                                >
                                  {isPolishing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
                                  Polish
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCv({
                                      ...cv,
                                      projects: cv.projects.map((p) =>
                                        p.id === proj.id ? { ...p, bullets: p.bullets.filter((_, idx) => idx !== bIdx) } : p
                                      ),
                                    })
                                  }
                                  className="p-2 text-slate-400 hover:text-rose-600"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* SECTION 4: SKILLS */}
              {section === 'skills' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <input
                        value={getSectionHeading(cv, 'skills', 'Technical Skills')}
                        onChange={(e) => updateBuiltinSectionTitle('skills', e.target.value)}
                        className="text-xl font-bold text-slate-900 bg-transparent border-b border-dashed border-slate-300 focus:border-emerald-600 focus:outline-none pb-0.5"
                        title="Click to rename this section header"
                      />
                      <p className="text-xs text-slate-500 mt-1">
                        Add as many skill categories & lists as you have (Languages, Frameworks, Cloud, Coursework, Tools...)
                      </p>
                    </div>
                    <button
                      onClick={() =>
                        setCv({
                          ...cv,
                          skills: [...cv.skills, { id: `sk-${Date.now()}`, category: 'New Category', items: 'Skill 1, Skill 2' }],
                        })
                      }
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" /> Add Skill Category
                    </button>
                  </div>

                  <div className="space-y-3.5">
                    {cv.skills.map((sk) => (
                      <div key={sk.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <input
                            value={sk.category}
                            onChange={(e) =>
                              setCv({
                                ...cv,
                                skills: cv.skills.map((s) => (s.id === sk.id ? { ...s, category: e.target.value } : s)),
                              })
                            }
                            placeholder="Category (e.g. Programming Languages)"
                            className="font-bold text-sm text-slate-900 bg-white border border-slate-300 rounded-lg px-3 py-1.5 w-64 focus:outline-none focus:border-emerald-600"
                          />
                          <button
                            onClick={() => setCv({ ...cv, skills: cv.skills.filter((s) => s.id !== sk.id) })}
                            className="text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <input
                          value={sk.items}
                          onChange={(e) =>
                            setCv({
                              ...cv,
                              skills: cv.skills.map((s) => (s.id === sk.id ? { ...s, items: e.target.value } : s)),
                            })
                          }
                          placeholder="Python, C, JavaScript, FastAPI..."
                          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 focus:outline-none focus:border-emerald-600"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 space-y-3">
                    <CleanInput
                      label="Soft Skills / Core Competencies (Bullet-separated)"
                      value={cv.softSkills}
                      onChange={(v) => setCv({ ...cv, softSkills: v })}
                    />
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Current Focus Note (Bottom of Campus CV — leave empty to hide)
                      </label>
                      <textarea
                        rows={2}
                        value={cv.currentFocus}
                        onChange={(e) => setCv({ ...cv, currentFocus: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION 5: ACHIEVEMENTS */}
              {section === 'achievements' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <input
                        value={getSectionHeading(cv, 'achievements', 'Achievements & Leadership')}
                        onChange={(e) => updateBuiltinSectionTitle('achievements', e.target.value)}
                        className="text-xl font-bold text-slate-900 bg-transparent border-b border-dashed border-slate-300 focus:border-emerald-600 focus:outline-none pb-0.5"
                        title="Click to rename this section header"
                      />
                      <p className="text-xs text-slate-500 mt-1">
                        Add awards, SSB, hackathons, captaincy, sports, or clubs — with descriptions, links & extra bullet lists
                      </p>
                    </div>
                    <button
                      onClick={() =>
                        setCv({
                          ...cv,
                          achievements: [
                            ...cv.achievements,
                            {
                              id: `ach-${Date.now()}`,
                              title: 'New Achievement / Honor',
                              subtitleOrDate: '',
                              description: 'Describe what you achieved.',
                              bullets: [],
                              linkUrl: '',
                            },
                          ],
                        })
                      }
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" /> Add Achievement
                    </button>
                  </div>

                  <div className="space-y-4">
                    {cv.achievements.map((ach) => (
                      <div key={ach.id} className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <input
                            value={ach.title}
                            placeholder="Achievement / Award Title"
                            onChange={(e) =>
                              setCv({
                                ...cv,
                                achievements: cv.achievements.map((a) => (a.id === ach.id ? { ...a, title: e.target.value } : a)),
                              })
                            }
                            className="font-bold text-sm text-slate-900 bg-white border border-slate-300 rounded-xl px-3.5 py-2 flex-1 focus:outline-none focus:border-emerald-600"
                          />
                          <input
                            value={ach.subtitleOrDate || ''}
                            placeholder="Year / Org (Optional)"
                            onChange={(e) =>
                              setCv({
                                ...cv,
                                achievements: cv.achievements.map((a) =>
                                  a.id === ach.id ? { ...a, subtitleOrDate: e.target.value } : a
                                ),
                              })
                            }
                            className="w-40 text-xs text-slate-700 bg-white border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-600"
                          />
                          <button
                            onClick={() => setCv({ ...cv, achievements: cv.achievements.filter((a) => a.id !== ach.id) })}
                            className="p-2 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <textarea
                          rows={2}
                          placeholder="Short description of what you achieved..."
                          value={ach.description}
                          onChange={(e) =>
                            setCv({
                              ...cv,
                              achievements: cv.achievements.map((a) =>
                                a.id === ach.id ? { ...a, description: e.target.value } : a
                              ),
                            })
                          }
                          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 focus:outline-none focus:border-emerald-600"
                        />

                        <input
                          value={ach.linkUrl || ''}
                          placeholder="Optional Certificate / Proof URL (https://...)"
                          onChange={(e) =>
                            setCv({
                              ...cv,
                              achievements: cv.achievements.map((a) =>
                                a.id === ach.id ? { ...a, linkUrl: e.target.value } : a
                              ),
                            })
                          }
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-emerald-600"
                        />

                        {/* Extra Bullet Points inside an Achievement */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-600">
                              More Bullet Points (if you have multiple items under this heading)
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setCv({
                                  ...cv,
                                  achievements: cv.achievements.map((a) =>
                                    a.id === ach.id ? { ...a, bullets: [...(a.bullets || []), ''] } : a
                                  ),
                                })
                              }
                              className="text-xs font-semibold text-emerald-700 hover:underline flex items-center gap-1"
                            >
                              <Plus className="w-3.5 h-3.5" /> Add Bullet Item
                            </button>
                          </div>

                          {(ach.bullets || []).map((bl, bIdx) => (
                            <div key={bIdx} className="flex items-center gap-2">
                              <input
                                value={bl}
                                placeholder="Additional detail or list item..."
                                onChange={(e) =>
                                  setCv({
                                    ...cv,
                                    achievements: cv.achievements.map((a) =>
                                      a.id === ach.id
                                        ? {
                                            ...a,
                                            bullets: (a.bullets || []).map((item, i) => (i === bIdx ? e.target.value : item)),
                                          }
                                        : a
                                    ),
                                  })
                                }
                                className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setCv({
                                    ...cv,
                                    achievements: cv.achievements.map((a) =>
                                      a.id === ach.id
                                        ? { ...a, bullets: (a.bullets || []).filter((_, i) => i !== bIdx) }
                                        : a
                                    ),
                                  })
                                }
                                className="p-1.5 text-slate-400 hover:text-rose-600"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* SECTION 6: CORE COMPETENCIES & CURRENT FOCUS */}
              {section === 'competencies' && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">Core Competencies & Current Focus</h2>
                    <p className="text-xs text-slate-500 mt-1">
                      These bottom CV sections highlight your interpersonal/leadership strengths and what you are actively building or preparing for right now. You can edit them here or click directly on the live CV preview on the right!
                    </p>
                  </div>

                  {/* Core Competencies Card */}
                  <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-emerald-700 mb-0.5">
                          Section Title (Editable)
                        </label>
                        <input
                          value={getSectionHeading(cv, 'competencies', 'Core Competencies')}
                          onChange={(e) => updateBuiltinSectionTitle('competencies', e.target.value)}
                          className="text-base font-bold text-slate-900 bg-white border border-slate-300 rounded-lg px-3 py-1.5 focus:outline-none focus:border-emerald-600"
                        />
                      </div>
                      {!cv.softSkills.trim() && (
                        <button
                          type="button"
                          onClick={() =>
                            setCv({
                              ...cv,
                              softSkills:
                                'Analytical Problem Solving • Team Leadership • Rapid Prototyping • Clear Technical Communication • High-Pressure Adaptability',
                            })
                          }
                          className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                        >
                          + Fill Sample Competencies
                        </button>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Competencies List (Bullet `•` or comma separated — leave empty to hide on exported PDF)
                      </label>
                      <textarea
                        rows={3}
                        value={cv.softSkills}
                        placeholder="Analytical Problem Solving • Team Leadership & Mentoring • Clear Technical Communication..."
                        onChange={(e) => setCv({ ...cv, softSkills: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
                      />
                    </div>
                  </div>

                  {/* Current Focus Card */}
                  <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-emerald-700 mb-0.5">
                          Section Title (Editable)
                        </label>
                        <input
                          value={getSectionHeading(cv, 'currentFocus', 'Current Focus')}
                          onChange={(e) => updateBuiltinSectionTitle('currentFocus', e.target.value)}
                          className="text-base font-bold text-slate-900 bg-white border border-slate-300 rounded-lg px-3 py-1.5 focus:outline-none focus:border-emerald-600"
                        />
                      </div>
                      {!cv.currentFocus.trim() && (
                        <button
                          type="button"
                          onClick={() =>
                            setCv({
                              ...cv,
                              currentFocus:
                                'Deepening Data Structures & Algorithms, System Design fundamentals, and building production-ready AI & Full-Stack software applications.',
                            })
                          }
                          className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                        >
                          + Fill Sample Current Focus
                        </button>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Current Focus Statement (leave empty to hide on exported PDF)
                      </label>
                      <textarea
                        rows={3}
                        value={cv.currentFocus}
                        placeholder="Deepening Data Structures & Algorithms in C++/Python, scalable backend engineering, and..."
                        onChange={(e) => setCv({ ...cv, currentFocus: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* DYNAMIC USER-CREATED CUSTOM SECTIONS (Certifications, Publications, Volunteering, POR, etc.) */}
              {section.startsWith('custom-') &&
                (() => {
                  const activeCustom = (cv.customSections || []).find((cs) => cs.id === section);
                  if (!activeCustom) return null;

                  const updateActiveCustom = (updater: (cs: CustomSection) => CustomSection) => {
                    setCv((prev) => ({
                      ...prev,
                      customSections: (prev.customSections || []).map((cs) =>
                        cs.id === activeCustom.id ? updater(cs) : cs
                      ),
                    }));
                  };

                  return (
                    <div className="space-y-5">
                      {/* Custom Section Header Controls */}
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                        <div className="space-y-1 flex-1 min-w-[220px]">
                          <label className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 block">
                            Custom CV Section Header (Editable)
                          </label>
                          <input
                            value={activeCustom.heading}
                            placeholder="e.g. Certifications, Publications, Volunteering..."
                            onChange={(e) => updateActiveCustom((cs) => ({ ...cs, heading: e.target.value }))}
                            className="w-full text-xl font-bold text-slate-900 bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 focus:outline-none focus:border-emerald-600"
                          />
                        </div>

                        <div className="flex items-center gap-2 pt-5">
                          <button
                            type="button"
                            onClick={() =>
                              updateActiveCustom((cs) => ({
                                ...cs,
                                items: [
                                  ...cs.items,
                                  {
                                    id: `item-${Date.now()}`,
                                    title: '',
                                    subtitle: '',
                                    periodOrMeta: '',
                                    linkLabel: '',
                                    linkUrl: '',
                                    description: '',
                                    bullets: [''],
                                  },
                                ],
                              }))
                            }
                            className="px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center gap-1.5"
                          >
                            <Plus className="w-4 h-4" /> Add Entry
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteCustomSection(activeCustom.id)}
                            className="px-3 py-2.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-xs flex items-center gap-1"
                            title="Delete this entire section"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Delete Section
                          </button>
                        </div>
                      </div>

                      {/* Position & 2-Column Placement Controls */}
                      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-700">Order on CV:</span>
                          <button
                            type="button"
                            onClick={() => moveSectionOrder(activeCustom.id, -1)}
                            className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 hover:border-emerald-600 font-semibold flex items-center gap-1"
                          >
                            <ArrowUp className="w-3 h-3" /> Move Up
                          </button>
                          <button
                            type="button"
                            onClick={() => moveSectionOrder(activeCustom.id, 1)}
                            className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 hover:border-emerald-600 font-semibold flex items-center gap-1"
                          >
                            <ArrowDown className="w-3 h-3" /> Move Down
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-slate-500">2-Col Placement:</span>
                          <select
                            value={activeCustom.placement || 'main'}
                            onChange={(e) =>
                              updateActiveCustom((cs) => ({
                                ...cs,
                                placement: e.target.value as 'main' | 'sidebar',
                              }))
                            }
                            className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-medium"
                          >
                            <option value="main">Main Column</option>
                            <option value="sidebar">Sidebar Column</option>
                          </select>
                        </div>
                      </div>

                      {/* Entries List inside Custom Section */}
                      <div className="space-y-4">
                        {activeCustom.items.map((entry, eIdx) => (
                          <div key={entry.id} className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3.5">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                                {activeCustom.heading || 'Section'} Item #{eIdx + 1}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateActiveCustom((cs) => ({
                                    ...cs,
                                    items: cs.items.filter((it) => it.id !== entry.id),
                                  }))
                                }
                                className="text-slate-400 hover:text-rose-600 text-xs flex items-center gap-1"
                              >
                                <Trash2 className="w-4 h-4" /> Remove Item
                              </button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                              <CleanInput
                                label="Item Title / Heading (Optional)"
                                placeholder="e.g. AWS Cloud Practitioner"
                                value={entry.title}
                                onChange={(v) =>
                                  updateActiveCustom((cs) => ({
                                    ...cs,
                                    items: cs.items.map((it) => (it.id === entry.id ? { ...it, title: v } : it)),
                                  }))
                                }
                              />
                              <CleanInput
                                label="Organization / Subtitle (Optional)"
                                placeholder="e.g. Amazon Web Services"
                                value={entry.subtitle || ''}
                                onChange={(v) =>
                                  updateActiveCustom((cs) => ({
                                    ...cs,
                                    items: cs.items.map((it) => (it.id === entry.id ? { ...it, subtitle: v } : it)),
                                  }))
                                }
                              />
                              <CleanInput
                                label="Date / Year / Meta (Optional)"
                                placeholder="e.g. Nov 2026"
                                value={entry.periodOrMeta || ''}
                                onChange={(v) =>
                                  updateActiveCustom((cs) => ({
                                    ...cs,
                                    items: cs.items.map((it) => (it.id === entry.id ? { ...it, periodOrMeta: v } : it)),
                                  }))
                                }
                              />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                              <CleanInput
                                label="Proof / Link Label (Optional)"
                                placeholder="e.g. Certificate"
                                value={entry.linkLabel || ''}
                                onChange={(v) =>
                                  updateActiveCustom((cs) => ({
                                    ...cs,
                                    items: cs.items.map((it) => (it.id === entry.id ? { ...it, linkLabel: v } : it)),
                                  }))
                                }
                              />
                              <div className="sm:col-span-2">
                                <CleanInput
                                  label="Link URL (Optional)"
                                  placeholder="https://..."
                                  value={entry.linkUrl || ''}
                                  onChange={(v) =>
                                    updateActiveCustom((cs) => ({
                                      ...cs,
                                      items: cs.items.map((it) => (it.id === entry.id ? { ...it, linkUrl: v } : it)),
                                    }))
                                  }
                                />
                              </div>
                            </div>

                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                Details / Paragraph Description (Optional)
                              </label>
                              <textarea
                                rows={2}
                                placeholder="Write a short paragraph description here (or leave empty if you prefer bullet points below)..."
                                value={entry.description}
                                onChange={(e) =>
                                  updateActiveCustom((cs) => ({
                                    ...cs,
                                    items: cs.items.map((it) =>
                                      it.id === entry.id ? { ...it, description: e.target.value } : it
                                    ),
                                  }))
                                }
                                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
                              />
                            </div>

                            {/* Unlimited Bullet List Items inside Custom Entry */}
                            <div className="space-y-2 pt-1">
                              <div className="flex items-center justify-between">
                                <label className="text-xs font-semibold text-slate-700">
                                  Bullet List Items (Add as many items as you have)
                                </label>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateActiveCustom((cs) => ({
                                      ...cs,
                                      items: cs.items.map((it) =>
                                        it.id === entry.id ? { ...it, bullets: [...it.bullets, ''] } : it
                                      ),
                                    }))
                                  }
                                  className="text-xs font-semibold text-emerald-700 hover:underline flex items-center gap-1"
                                >
                                  <Plus className="w-3.5 h-3.5" /> Add List Item
                                </button>
                              </div>

                              {entry.bullets.map((bl, bIdx) => (
                                <div key={bIdx} className="flex items-start gap-2">
                                  <textarea
                                    rows={2}
                                    placeholder="List item or key highlight..."
                                    value={bl}
                                    onChange={(e) =>
                                      updateActiveCustom((cs) => ({
                                        ...cs,
                                        items: cs.items.map((it) =>
                                          it.id === entry.id
                                            ? {
                                                ...it,
                                                bullets: it.bullets.map((bItem, i) =>
                                                  i === bIdx ? e.target.value : bItem
                                                ),
                                              }
                                            : it
                                        ),
                                      }))
                                    }
                                    className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-emerald-600"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateActiveCustom((cs) => ({
                                        ...cs,
                                        items: cs.items.map((it) =>
                                          it.id === entry.id
                                            ? { ...it, bullets: it.bullets.filter((_, i) => i !== bIdx) }
                                            : it
                                        ),
                                      }))
                                    }
                                    className="p-2 text-slate-400 hover:text-rose-600"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}
            </div>

            {/* Bottom Back / Next Navigation Footer */}
            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <button
                onClick={() => {
                  if (currentSecIndex > 0) setSection(sectionOrder[currentSecIndex - 1]);
                  else setStep('setup');
                }}
                className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-sm font-medium text-slate-700 flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" />
                {currentSecIndex > 0 ? 'Previous Section' : 'Back to Setup'}
              </button>

              {currentSecIndex < sectionOrder.length - 1 ? (
                <button
                  onClick={() => setSection(sectionOrder[currentSecIndex + 1])}
                  className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold flex items-center gap-2"
                >
                  Next: {sectionTabs[currentSecIndex + 1].label}
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  onClick={() => setStep('export')}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center gap-2 shadow-sm"
                >
                  Review ATS Score & Export
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* RIGHT SIDE: Calm, Uncluttered Live Paper Canvas */}
          <div className="lg:col-span-6 xl:col-span-7 bg-slate-200/70 flex flex-col lg:h-[calc(100vh-69px)] print:h-auto print:bg-white">
            {/* Simple Preview Toolbar */}
            <div className="print:hidden px-6 py-2.5 bg-slate-100 border-b border-slate-200/90 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <div className="flex flex-wrap items-center gap-2">
                <PenLine className="w-4 h-4 text-emerald-600" />
                <span className="font-semibold text-slate-800">Editable Live CV Preview</span>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-800">
                  2-Way Sync: Edit via Form or Click Directly on Paper
                </span>
                <span className="text-slate-400">•</span>
                <select
                  value={cv.template}
                  onChange={(e) => {
                    const nextTpl = e.target.value as CVData['template'];
                    setCv({ ...cv, template: nextTpl });
                    if (nextTpl === 'custom-studio') setShowLiveFormatDrawer(true);
                  }}
                  className="bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-800"
                >
                  <option value="campus-emblem">Campus Logo Format</option>
                  <option value="jakes-ats">Jake&apos;s 1-Page ATS</option>
                  <option value="iit-placement">IIT / NIT Boxed Table</option>
                  <option value="deedy-twocol">Deedy 2-Column Modern</option>
                  <option value="awesome-cv">Awesome-CV Executive</option>
                  <option value="custom-studio">Custom Format Studio</option>
                </select>

                {/* Live Customize Layout Toggle Right Above the A4 Sheet! */}
                <button
                  type="button"
                  onClick={() => {
                    if (cv.template !== 'custom-studio') {
                      setCv((p) => ({ ...p, template: 'custom-studio' }));
                      setShowLiveFormatDrawer(true);
                    } else {
                      setShowLiveFormatDrawer((v) => !v);
                    }
                  }}
                  className={`px-2.5 py-1 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition ${
                    cv.template === 'custom-studio' && showLiveFormatDrawer
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white text-slate-700 border-slate-300 hover:border-emerald-600'
                  }`}
                >
                  <Sliders className="w-3.5 h-3.5" />
                  Customize Layout
                </button>
              </div>

              {/* Clean Zoom Controls so A4 Sheet Never Feels Cramped! */}
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setPreviewZoom((z) => Math.max(0.55, Number((z - 0.08).toFixed(2))))}
                  className="p-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-50"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="w-12 text-center font-medium">{Math.round(previewZoom * 100)}%</span>
                <button
                  onClick={() => setPreviewZoom((z) => Math.min(1.05, Number((z + 0.08).toFixed(2))))}
                  className="p-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-50"
                  title="Zoom In"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* LIVE CUSTOM FORMAT DRAWER RIGHT ABOVE THE A4 PREVIEW */}
            {cv.template === 'custom-studio' && showLiveFormatDrawer && (
              <div className="print:hidden bg-white border-b border-slate-300 px-5 py-3.5 space-y-3 shadow-sm">
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-2.5 text-xs">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Columns</label>
                    <select
                      value={customFmt.layoutColumns}
                      onChange={(e) => updateCustomFmt({ layoutColumns: e.target.value as CustomFormatConfig['layoutColumns'] })}
                      className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2 py-1.5 font-medium"
                    >
                      <option value="single">1-Column</option>
                      <option value="two-left">2-Col (Left Bar)</option>
                      <option value="two-right">2-Col (Right Bar)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Header</label>
                    <select
                      value={customFmt.headerAlign}
                      onChange={(e) => updateCustomFmt({ headerAlign: e.target.value as CustomFormatConfig['headerAlign'] })}
                      className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2 py-1.5 font-medium"
                    >
                      <option value="split-logo">Split + Logo</option>
                      <option value="center">Centered</option>
                      <option value="left">Left-Aligned</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Font</label>
                    <select
                      value={customFmt.fontFamily}
                      onChange={(e) => updateCustomFmt({ fontFamily: e.target.value as CustomFormatConfig['fontFamily'] })}
                      className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2 py-1.5 font-medium"
                    >
                      <option value="sans">Modern Sans</option>
                      <option value="serif">LaTeX Serif</option>
                      <option value="charter">Charter Serif</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Divider</label>
                    <select
                      value={customFmt.sectionRule}
                      onChange={(e) => updateCustomFmt({ sectionRule: e.target.value as CustomFormatConfig['sectionRule'] })}
                      className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2 py-1.5 font-medium"
                    >
                      <option value="thick-gray">Campus Gray Bar</option>
                      <option value="thin-line">Classic Thin Line</option>
                      <option value="shaded-box">IIT Boxed + Table</option>
                      <option value="accent-bar">Accent Bar</option>
                      <option value="none">No Line</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Color & Density</label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={customFmt.accentColor}
                        onChange={(e) => updateCustomFmt({ accentColor: e.target.value })}
                        className="w-7 h-7 rounded border border-slate-300 cursor-pointer p-0.5 bg-white shrink-0"
                      />
                      <select
                        value={customFmt.density}
                        onChange={(e) => updateCustomFmt({ density: e.target.value as CustomFormatConfig['density'] })}
                        className="flex-1 rounded-lg border border-slate-300 bg-slate-50 px-1.5 py-1.5 font-medium"
                      >
                        <option value="compact">Compact</option>
                        <option value="balanced">Balanced</option>
                        <option value="spacious">Spacious</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Live Section Order Strip */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100">
                  <span className="text-[11px] font-bold text-slate-600 mr-1">Reorder:</span>
                  {customFmt.sectionOrder.map((secKey, idx) => (
                    <span
                      key={secKey}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-700"
                    >
                      <span className="capitalize">{getSectionLabelByKey(secKey)}</span>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveSectionOrder(secKey, -1)}
                        className="hover:text-emerald-600 disabled:opacity-30"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === customFmt.sectionOrder.length - 1}
                        onClick={() => moveSectionOrder(secKey, 1)}
                        className="hover:text-emerald-600 disabled:opacity-30"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Paper Viewport */}
            <div className="flex-1 overflow-auto p-6 sm:p-8 flex justify-center items-start print:p-0 print:block">
              <div
                style={{ transform: `scale(${previewZoom})`, transformOrigin: 'top center' }}
                className="transition-transform duration-150 print:!transform-none"
              >
                <CVPreviewSheet
                  cv={cv}
                  editable={true}
                  activeSection={section}
                  onChangeCv={setCv}
                  onSelectSection={handlePreviewSelectSection}
                />
              </div>
            </div>
          </div>
        </main>
      )}

      {/* =====================================================================
          STEP 3: CLEAR RECRUITER ATS CHECKLIST & 1-CLICK OVERLEAF EXPORT
      ===================================================================== */}
      {step === 'export' && (
        <>
          <main className="print:hidden max-w-5xl mx-auto w-full px-6 py-10 space-y-8">
          {/* Export Cards Top Row */}
          <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">Ready for Applications</span>
              <h2 className="text-2xl font-bold text-slate-900">Download Your Overleaf CV Package</h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Upload the `.ZIP` directly to <strong>Overleaf → New Project → Upload Project</strong> to get a 100% pure LaTeX PDF, or save as a PDF directly right now.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                onClick={handleDownloadOverleafZip}
                className="px-6 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md flex items-center gap-2 transition"
              >
                <Download className="w-4 h-4" />
                Download Overleaf `.ZIP`
              </button>
              <button
                onClick={handlePrintPdf}
                className="px-5 py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm flex items-center gap-2 transition"
              >
                <Printer className="w-4 h-4" />
                Save PDF Directly
              </button>
              <button
                onClick={handleCopyLatex}
                className="px-4 py-3.5 rounded-2xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm flex items-center gap-2 transition"
              >
                <Copy className="w-4 h-4" />
                {copiedTex ? 'Copied!' : 'Copy main.tex'}
              </button>
            </div>
          </div>

          {/* Recruiter ATS Readiness Report */}
          <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
              <div className="flex items-center gap-3.5">
                <div
                  className={`w-16 h-16 rounded-2xl flex flex-col items-center justify-center font-bold border-2 ${
                    audit.score >= 85
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-700'
                      : 'bg-amber-50 border-amber-500 text-amber-700'
                  }`}
                >
                  <span className="text-2xl leading-none">{audit.score}</span>
                  <span className="text-[11px] font-medium">/ 100</span>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-emerald-600" />
                    Recruiter & ATS Audit Report
                  </h3>
                  <p className="text-sm text-slate-500">
                    Checks your links, action verbs, graduation timeline, spelling, and ATS compatibility
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  onClick={() => {
                    const rep = upgradeCvToAtsStandard(cv);
                    setCv(rep.upgradedCv);
                    showToast(
                      rep.changesMade.length > 0
                        ? `ATS Auto-Upgraded (${rep.changesMade.length} sections standardized)!`
                        : 'CV is already in crisp ATS-standard engineering style!'
                    );
                  }}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold flex items-center gap-1.5 shadow-sm transition"
                >
                  <Wand2 className="w-4 h-4" />
                  1-Click Auto-Upgrade to ATS Standard
                </button>
                <button
                  onClick={() => setStep('edit')}
                  className="px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-sm font-semibold text-slate-700"
                >
                  ← Back to Edit CV
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {audit.issues.map((item) => (
                <div
                  key={item.id}
                  className={`p-4 rounded-2xl border flex items-start gap-3.5 ${
                    item.severity === 'critical'
                      ? 'bg-rose-50/70 border-rose-200'
                      : item.severity === 'warning'
                      ? 'bg-amber-50/70 border-amber-200'
                      : 'bg-emerald-50/60 border-emerald-200'
                  }`}
                >
                  {item.severity === 'critical' && <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />}
                  {item.severity === 'warning' && <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />}
                  {item.severity === 'good' && <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />}
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">{item.title}</span>
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-white/80 text-slate-600 border border-slate-200">
                        {item.category}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">{item.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Hidden print sheet when printing from Step 3 (outside print:hidden main!) */}
          </main>
          <div className="hidden print:block">
            <CVPreviewSheet cv={cv} />
          </div>
        </>
      )}

      {/* =====================================================================
          MODAL FOR ADDING ANY NEW CUSTOM CV SECTION
      ===================================================================== */}
      {showAddSectionModal && (
        <div className="print:hidden fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg p-6 space-y-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Add a New CV Section</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Create any section header you need, then add entries, descriptions, and bullet lists inside it!
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddSectionModal(false)}
                className="text-slate-400 hover:text-slate-700 text-sm font-bold px-2 py-1"
              >
                ✕
              </button>
            </div>

            {/* Quick 1-Click Common Presets */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-700 block">Quick Pick a Common Header:</span>
              <div className="flex flex-wrap gap-2">
                {[
                  'Certifications',
                  'Positions of Responsibility',
                  'Publications & Research',
                  'Extracurricular Activities',
                  'Volunteering & Community',
                  'Relevant Coursework',
                  'Languages Spoken',
                  'Patents & Open Source',
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleAddCustomSection(preset)}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:border-emerald-600 hover:bg-emerald-50 text-xs font-semibold text-slate-800 transition"
                  >
                    + {preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-slate-200" />
              <span className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Or Type Any Custom Header
              </span>
              <div className="flex-grow border-t border-slate-200" />
            </div>

            <div className="space-y-3">
              <CleanInput
                label="Custom Section Name"
                placeholder="e.g. Hackathons, Defence & NCC, Workshops, Interests..."
                value={newSectionTitle}
                onChange={setNewSectionTitle}
              />

              <div className="flex items-center justify-between gap-3 pt-1">
                <span className="text-xs font-semibold text-slate-600">Column (if using 2-Column CV):</span>
                <select
                  value={newSectionPlacement}
                  onChange={(e) => setNewSectionPlacement(e.target.value as 'main' | 'sidebar')}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800"
                >
                  <option value="main">Main Wide Column</option>
                  <option value="sidebar">Narrow Sidebar Column</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddSectionModal(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleAddCustomSection()}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
              >
                <Plus className="w-4 h-4" /> Create Section
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          CLEAN MODAL FOR VIEWING RAW OVERLEAF LATEX CODE
      ===================================================================== */}
      {showLatexModal && (
        <div className="print:hidden fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Generated Overleaf LaTeX (`main.tex`)</h3>
                <p className="text-xs text-slate-500">100% ready to paste into Overleaf or download as `.tex`</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopyLatex}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copiedTex ? 'Copied!' : 'Copy Code'}
                </button>
                <button
                  onClick={handleDownloadTex}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download .tex
                </button>
                <button
                  onClick={() => setShowLatexModal(false)}
                  className="px-3 py-2 rounded-xl text-slate-500 hover:bg-slate-100 text-xs font-bold"
                >
                  ✕ Close
                </button>
              </div>
            </div>
            <pre className="flex-1 overflow-auto p-6 bg-slate-950 text-emerald-200 text-xs font-mono leading-relaxed whitespace-pre-wrap">
              {latexCode}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}

function CleanInput({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="block text-xs font-semibold text-slate-700 mb-1.5">{label}</label>
      <input
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 transition"
      />
    </div>
  );
}
