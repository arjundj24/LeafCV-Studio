'use client';

import React, { useEffect, useRef } from 'react';
import {
  Award,
  Briefcase,
  FolderGit2,
  Globe,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  UserRound,
  Wrench,
} from 'lucide-react';
import { BuiltinSectionKey, CustomFormatConfig, CustomSection, CVData } from '@/types/cv';
import { cleanUrl, getSectionHeading, isSectionHidden, resolveFormatConfig } from '@/lib/latexGenerator';

export type PreviewFocusSection =
  | 'basics'
  | 'education'
  | 'experience'
  | 'projects'
  | 'skills'
  | 'achievements'
  | 'competencies'
  | 'currentFocus'
  | `custom-${string}`;

interface CVPreviewSheetProps {
  cv: CVData;
  thumbnail?: boolean;
  activeSection?: PreviewFocusSection;
  editable?: boolean;
  onChangeCv?: React.Dispatch<React.SetStateAction<CVData>>;
  onSelectSection?: (sec: PreviewFocusSection) => void;
}

/**
 * Uncontrolled-while-focused inline editable span/div so cursor never jumps while typing on the live A4 paper,
 * yet immediately updates whenever edited from the left/top form!
 */
function InlineEditable({
  value,
  onChange,
  onFocusSection,
  editable = false,
  tag = 'span',
  placeholder = 'Click to type...',
  className = '',
  style,
}: {
  value: string;
  onChange?: (nextVal: string) => void;
  onFocusSection?: () => void;
  editable?: boolean;
  tag?: 'span' | 'div' | 'p' | 'h1' | 'h2';
  placeholder?: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const focusedRef = useRef(false);

  useEffect(() => {
    if (!ref.current) return;
    if (!focusedRef.current && ref.current.innerText !== value) {
      ref.current.innerText = value || '';
    }
  }, [value]);

  if (!editable || !onChange) {
    const StaticTag = tag as keyof JSX.IntrinsicElements;
    return (
      <StaticTag className={`${className} whitespace-pre-line`} style={style}>
        {value}
      </StaticTag>
    );
  }

  const Tag = tag as React.ElementType;
  return (
    <Tag
      ref={ref}
      contentEditable
      suppressContentEditableWarning
      data-placeholder={placeholder}
      onFocus={() => {
        focusedRef.current = true;
        onFocusSection?.();
      }}
      onBlur={(e: React.FocusEvent<HTMLElement>) => {
        focusedRef.current = false;
        const txt = e.currentTarget.innerText.replace(/\r/g, '');
        if (txt !== value) onChange(txt);
      }}
      onInput={(e: React.FormEvent<HTMLElement>) => {
        const txt = e.currentTarget.innerText.replace(/\r/g, '');
        onChange(txt);
      }}
      onKeyDown={(e: React.KeyboardEvent<HTMLElement>) => {
        if (tag !== 'div' && tag !== 'p' && e.key === 'Enter') {
          e.preventDefault();
          e.currentTarget.blur();
        }
      }}
      className={`${className} whitespace-pre-line outline-none rounded-[3px] transition-colors hover:bg-emerald-500/10 focus:bg-emerald-500/15 focus:ring-1 focus:ring-emerald-500/50 cursor-text empty:before:content-[attr(data-placeholder)] empty:before:text-slate-400 print:hover:bg-transparent print:focus:bg-transparent print:focus:ring-0`}
      style={style}
    />
  );
}

export default function CVPreviewSheet({
  cv,
  thumbnail = false,
  activeSection,
  editable = false,
  onChangeCv,
  onSelectSection,
}: CVPreviewSheetProps) {
  const fmt = resolveFormatConfig(cv);

  if (fmt.layoutColumns === 'two-left' || fmt.layoutColumns === 'two-right') {
    return (
      <TwoColumnPreview
        cv={cv}
        thumbnail={thumbnail}
        fmt={fmt}
        activeSection={activeSection}
        editable={editable}
        onChangeCv={onChangeCv}
        onSelectSection={onSelectSection}
      />
    );
  }
  return (
    <FlexibleSingleColumnPreview
      cv={cv}
      thumbnail={thumbnail}
      fmt={fmt}
      activeSection={activeSection}
      editable={editable}
      onChangeCv={onChangeCv}
      onSelectSection={onSelectSection}
    />
  );
}

interface InnerPreviewProps {
  cv: CVData;
  thumbnail: boolean;
  fmt: CustomFormatConfig;
  activeSection?: PreviewFocusSection;
  editable: boolean;
  onChangeCv?: React.Dispatch<React.SetStateAction<CVData>>;
  onSelectSection?: (sec: PreviewFocusSection) => void;
}

function FlexibleSingleColumnPreview({
  cv,
  thumbnail,
  fmt,
  activeSection,
  editable,
  onChangeCv,
  onSelectSection,
}: InnerPreviewProps) {
  const b = cv.basics;
  const accent = fmt.accentColor || '#1A3688';
  const isIITBoxed = cv.template === 'iit-placement' || fmt.sectionRule === 'shaded-box';

  const fontClass = fmt.fontFamily === 'serif' || fmt.fontFamily === 'charter' ? 'font-serif' : 'font-sans';

  const padMargin =
    fmt.pageMargins === 'narrow'
      ? 'p-[11px_22px]'
      : fmt.pageMargins === 'wide'
      ? 'p-[52px_60px]'
      : fmt.density === 'compact'
      ? 'p-[28px_36px]'
      : fmt.density === 'spacious'
      ? 'p-[50px_56px]'
      : 'p-[40px_48px]';

  const fontSizeClass =
    fmt.fontSizeScale === 'small'
      ? 'text-[9.9px]'
      : fmt.fontSizeScale === 'large'
      ? 'text-[13.4px]'
      : fmt.density === 'compact'
      ? 'text-[11.8px]'
      : fmt.density === 'spacious'
      ? 'text-[13px]'
      : 'text-[12.4px]';

  const lineSpacingClass =
    fmt.lineSpacing === 'tight'
      ? 'leading-[1.15]'
      : fmt.lineSpacing === 'relaxed'
      ? 'leading-[1.60]'
      : fmt.density === 'compact'
      ? 'leading-[1.34]'
      : fmt.density === 'spacious'
      ? 'leading-[1.54]'
      : 'leading-[1.44]';

  const padClass = `${padMargin} ${fontSizeClass} ${lineSpacingClass}`;

  const sectionGap =
    fmt.lineSpacing === 'tight' && fmt.density === 'compact'
      ? 'mt-1'
      : fmt.density === 'compact'
      ? 'mt-2.5'
      : fmt.density === 'spacious'
      ? 'mt-5'
      : 'mt-3.5';

  const listMarkerClass =
    fmt.bulletStyle === 'circle'
      ? 'list-[circle] pl-5'
      : fmt.bulletStyle === 'dash'
      ? "list-none pl-4 [&>li]:relative [&>li]:before:content-['–'] [&>li]:before:absolute [&>li]:before:-left-3.5 [&>li]:before:text-slate-600"
      : fmt.bulletStyle === 'arrow'
      ? "list-none pl-4 [&>li]:relative [&>li]:before:content-['▸'] [&>li]:before:absolute [&>li]:before:-left-3.5 [&>li]:before:text-slate-600"
      : fmt.bulletStyle === 'square'
      ? 'list-[square] pl-5'
      : 'list-disc pl-5';

  const rulePx = fmt.ruleThickness === 'thin' ? 1 : fmt.ruleThickness === 'thick' ? 3 : 2;
  const toTitleCaseName = (rawName: string) => {
    if (!rawName) return rawName;
    if (rawName !== rawName.toUpperCase()) return rawName;
    return rawName
      .toLowerCase()
      .replace(/\b([a-z])([a-z]*)/g, (_, first: string, rest: string) =>
        rest.length === 0 ? first.toUpperCase() : first.toUpperCase() + rest
      );
  };
  const displayFullName =
    fmt.nameCase === 'titlecase' ? toTitleCaseName(b.fullName || 'Your Full Name') : b.fullName || 'YOUR FULL NAME';
  const headingCaseClass = fmt.headingCase === 'titlecase' ? 'text-[14.5px] font-bold tracking-normal normal-case' : 'text-[13.5px] uppercase tracking-wider font-semibold';

  const sectionWrapClass = (secId: PreviewFocusSection) =>
    editable
      ? `relative group/sec rounded-md transition-all ${
          activeSection === secId
            ? 'ring-2 ring-emerald-500/40 bg-emerald-50/20 -mx-2 px-2 py-1 print:ring-0 print:bg-transparent print:m-0 print:p-0'
            : 'hover:ring-1 hover:ring-slate-300/80 -mx-2 px-2 py-0.5 print:ring-0 print:m-0 print:p-0'
        }`
      : '';

  const renameBuiltinTitle = (key: BuiltinSectionKey, nextTitle: string) => {
    onChangeCv?.((prev) => ({
      ...prev,
      sectionTitles: { ...(prev.sectionTitles || {}), [key]: nextTitle },
    }));
  };

  const hideBuiltinSection = (key: BuiltinSectionKey) => {
    onChangeCv?.((prev) => {
      const cur = new Set(prev.hiddenSections || []);
      cur.add(key);
      return { ...prev, hiddenSections: Array.from(cur) };
    });
  };

  const allLinks: Array<{ label: string; url: string }> = [];
  if (b.githubUrl) allLinks.push({ label: 'GitHub', url: b.githubUrl });
  if (b.linkedinUrl) allLinks.push({ label: 'LinkedIn', url: b.linkedinUrl });
  if (b.leetcodeUrl) allLinks.push({ label: 'LeetCode', url: b.leetcodeUrl });
  if (b.portfolioUrl) allLinks.push({ label: 'Portfolio', url: b.portfolioUrl });
  for (const ex of b.extraLinks || []) {
    if (ex.label.trim() && ex.url.trim()) allLinks.push({ label: ex.label.trim(), url: ex.url.trim() });
  }

  const extraDetails = (b.extraDetails || []).filter((d) => d.label.trim() || d.value.trim());
  const showLogo =
    fmt.headerAlign === 'split-logo' &&
    Boolean(b.logoDataUrl) &&
    (cv.template !== 'campus-emblem' || b.showLogo);

  const renderHeader = () => {
    const focusBasics = () => onSelectSection?.('basics');

    if (fmt.headerAlign === 'center') {
      return (
        <div onClick={focusBasics} className={`text-center mb-3 ${sectionWrapClass('basics')}`}>
          <InlineEditable
            tag="h1"
            editable={editable}
            value={displayFullName}
            onFocusSection={focusBasics}
            onChange={(v) => onChangeCv?.((p) => ({ ...p, basics: { ...p.basics, fullName: v } }))}
            style={{ color: accent }}
            className={`text-[26px] font-bold leading-tight block ${
              fmt.nameCase === 'titlecase' ? 'tracking-normal normal-case' : 'tracking-wide uppercase'
            }`}
          />
          {!fmt.hideCollegeSubtitle && (b.collegeOrTitle || editable) && (
            <InlineEditable
              tag="div"
              editable={editable}
              placeholder="College or Role Title..."
              value={b.collegeOrTitle}
              onFocusSection={focusBasics}
              onChange={(v) => onChangeCv?.((p) => ({ ...p, basics: { ...p.basics, collegeOrTitle: v } }))}
              className="text-[12.5px] text-slate-700 mt-0.5 block"
            />
          )}
          <div className="text-[11.5px] mt-1 flex flex-wrap justify-center items-center gap-x-2 gap-y-0.5 text-slate-800">
            {(b.phone || editable) && (
              <InlineEditable
                editable={editable}
                placeholder="+91 Phone"
                value={b.phone}
                onFocusSection={focusBasics}
                onChange={(v) => onChangeCv?.((p) => ({ ...p, basics: { ...p.basics, phone: v } }))}
              />
            )}
            {b.location?.trim() && (
              <>
                <span>|</span>
                <InlineEditable
                  editable={editable}
                  value={b.location}
                  onFocusSection={focusBasics}
                  onChange={(v) => onChangeCv?.((p) => ({ ...p, basics: { ...p.basics, location: v } }))}
                />
              </>
            )}
            {(b.email || editable) && (
              <>
                <span>|</span>
                <InlineEditable
                  editable={editable}
                  placeholder="email@gmail.com"
                  value={b.email}
                  onFocusSection={focusBasics}
                  onChange={(v) => onChangeCv?.((p) => ({ ...p, basics: { ...p.basics, email: v } }))}
                  style={{ color: accent }}
                  className="underline"
                />
              </>
            )}
            {allLinks.map((lnk) => (
              <React.Fragment key={lnk.label + lnk.url}>
                <span>|</span>
                <a href={cleanUrl(lnk.url)} target="_blank" rel="noreferrer" style={{ color: accent }} className="underline">
                  {lnk.label}
                </a>
              </React.Fragment>
            ))}
          </div>
          {extraDetails.length > 0 && (
            <div className="text-[11px] text-slate-600 mt-1 flex flex-wrap justify-center gap-x-2">
              {extraDetails.map((d, i) => (
                <React.Fragment key={d.id}>
                  {i > 0 && <span>|</span>}
                  <span>
                    {d.label.trim() ? <strong>{d.label.trim()}: </strong> : null}
                    {d.value}
                  </span>
                </React.Fragment>
              ))}
            </div>
          )}
          {fmt.headerDivider && (
            <div style={{ borderBottomWidth: `${rulePx}px`, borderBottomStyle: 'solid', borderBottomColor: accent }} className="w-full mt-2.5" />
          )}
        </div>
      );
    }

    return (
      <div>
        <div onClick={focusBasics} className={`flex items-center justify-between gap-6 ${fmt.headerDivider ? 'mb-2' : 'mb-3'} ${sectionWrapClass('basics')}`}>
        <div className="flex-1">
          <InlineEditable
            tag="h1"
            editable={editable}
            value={displayFullName}
            onFocusSection={focusBasics}
            onChange={(v) => onChangeCv?.((p) => ({ ...p, basics: { ...p.basics, fullName: v } }))}
            style={{ color: cv.template === 'awesome-cv' || fmt.nameUsesAccent ? accent : '#141414' }}
            className="text-[27px] font-semibold tracking-tight leading-tight mb-1.5 block"
          />
          {!fmt.hideCollegeSubtitle && (b.collegeOrTitle || editable) && (
            <InlineEditable
              tag="div"
              editable={editable}
              placeholder="College Name or Role Title..."
              value={b.collegeOrTitle}
              onFocusSection={focusBasics}
              onChange={(v) => onChangeCv?.((p) => ({ ...p, basics: { ...p.basics, collegeOrTitle: v } }))}
              className="text-[13.2px] text-[#222] mb-1 block"
            />
          )}
          <div className="text-[11.8px] text-[#333] flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            {(b.email || editable) && (
              <InlineEditable
                editable={editable}
                placeholder="email@gmail.com"
                value={b.email}
                onFocusSection={focusBasics}
                onChange={(v) => onChangeCv?.((p) => ({ ...p, basics: { ...p.basics, email: v } }))}
                style={{ color: accent }}
                className="hover:underline"
              />
            )}
            {b.secondaryEmail && (
              <>
                <span>—</span>
                <InlineEditable
                  editable={editable}
                  value={b.secondaryEmail}
                  onFocusSection={focusBasics}
                  onChange={(v) => onChangeCv?.((p) => ({ ...p, basics: { ...p.basics, secondaryEmail: v } }))}
                  style={{ color: accent }}
                  className="hover:underline"
                />
              </>
            )}
            {(b.phone || editable) && (
              <>
                <span>—</span>
                <InlineEditable
                  editable={editable}
                  placeholder="+91 Phone"
                  value={b.phone}
                  onFocusSection={focusBasics}
                  onChange={(v) => onChangeCv?.((p) => ({ ...p, basics: { ...p.basics, phone: v } }))}
                />
              </>
            )}
            {b.location?.trim() && (
              <>
                <span>—</span>
                <InlineEditable
                  editable={editable}
                  value={b.location}
                  onFocusSection={focusBasics}
                  onChange={(v) => onChangeCv?.((p) => ({ ...p, basics: { ...p.basics, location: v } }))}
                />
              </>
            )}
          </div>
          {allLinks.length > 0 && (
            <div className="text-[11.8px] text-[#333] flex flex-wrap items-center gap-x-1.5 mt-0.5">
              {allLinks.map((lnk, idx) => (
                <React.Fragment key={lnk.label + idx}>
                  {idx > 0 && <span>—</span>}
                  <a href={cleanUrl(lnk.url)} target="_blank" rel="noreferrer" style={{ color: accent }} className="hover:underline">
                    {lnk.label}
                  </a>
                </React.Fragment>
              ))}
            </div>
          )}
          {extraDetails.length > 0 && (
            <div className="text-[11.2px] text-[#444] flex flex-wrap items-center gap-x-2 mt-0.5">
              {extraDetails.map((d, i) => (
                <React.Fragment key={d.id}>
                  {i > 0 && <span>|</span>}
                  <span>
                    {d.label.trim() ? <strong>{d.label.trim()}: </strong> : null}
                    {d.value}
                  </span>
                </React.Fragment>
              ))}
            </div>
          )}
        </div>

        {showLogo && (
          <div className="shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={b.logoDataUrl} alt="Institution Emblem" className="w-[110px] h-[110px] object-contain" />
          </div>
        )}
        </div>
        {fmt.headerDivider && (
          <div
            style={{ borderBottomWidth: `${rulePx}px`, borderBottomStyle: 'solid', borderBottomColor: '#BBBBBB' }}
            className="w-full mb-3"
          />
        )}
      </div>
    );
  };

  const renderSectionHeading = (
    title: string,
    onRename?: (next: string) => void,
    focusSec?: PreviewFocusSection,
    onQuickAdd?: () => void,
    quickAddLabel?: string,
    onRemoveSection?: () => void
  ) => {
    const actionBtns =
      editable && (onQuickAdd || onRemoveSection) ? (
        <div className="print:hidden opacity-0 group-hover/sec:opacity-100 focus-within:opacity-100 ml-2 flex items-center gap-1 shrink-0">
          {onQuickAdd && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onQuickAdd();
              }}
              className="px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-sans font-semibold normal-case tracking-normal transition shadow-sm"
            >
              + {quickAddLabel || 'Add'}
            </button>
          )}
          {onRemoveSection && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onRemoveSection();
              }}
              title="Remove / hide this section from CV"
              className="px-2 py-0.5 rounded bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 hover:border-rose-600 text-[10px] font-sans font-semibold normal-case tracking-normal transition shadow-sm"
            >
              ✕ Remove Section
            </button>
          )}
        </div>
      ) : null;

    const titleEl = (
      <InlineEditable
        editable={editable && Boolean(onRename)}
        value={title}
        onFocusSection={() => focusSec && onSelectSection?.(focusSec)}
        onChange={onRename}
      />
    );

    if (fmt.sectionHeadingLayout) {
      const layout = fmt.sectionHeadingLayout;
      return (
        <div className="mb-1.5 flex items-center gap-2">
          {(layout === 'centered-lines' || layout === 'left-leading-rule') && (
            <span aria-hidden="true" className={layout === 'left-leading-rule' ? 'w-16 shrink-0' : 'flex-1'} style={{ borderBottom: `1px solid ${accent}` }} />
          )}
          <h2 style={{ color: accent }} className={`${headingCaseClass} ${layout === 'centered' ? 'flex-1 text-center' : ''}`}>
            {titleEl}
          </h2>
          {layout === 'centered-lines' && <span aria-hidden="true" className="flex-1" style={{ borderBottom: `1px solid ${accent}` }} />}
          {actionBtns}
        </div>
      );
    }

    if (fmt.sectionRule === 'shaded-box') {
      return (
        <div
          style={{
            backgroundColor: `${accent}14`,
            borderLeftWidth: '4px',
            borderLeftStyle: 'solid',
            borderLeftColor: accent,
            borderBottomWidth: '1px',
            borderBottomStyle: 'solid',
            borderBottomColor: `${accent}40`,
          }}
          className="px-2.5 py-1 mb-2 uppercase tracking-wider text-[12px] font-bold flex items-center justify-between"
        >
          <span style={{ color: accent }}>{titleEl}</span>
          {actionBtns}
        </div>
      );
    }
    if (fmt.sectionRule === 'thin-line') {
      return (
        <div className="mb-1.5">
          <div className="flex items-center justify-between pb-0.5">
            <h2 style={{ color: accent }} className={headingCaseClass}>
              {titleEl}
            </h2>
            {actionBtns}
          </div>
          <div
            style={{ borderBottomWidth: `${rulePx}px`, borderBottomStyle: 'solid', borderBottomColor: accent }}
            className="w-full"
          />
        </div>
      );
    }
    if (fmt.sectionRule === 'double-line') {
      return (
        <div className="mb-1.5">
          <div className="flex items-center justify-between pb-0.5">
            <h2 style={{ color: accent }} className={headingCaseClass}>
              {titleEl}
            </h2>
            {actionBtns}
          </div>
          <div
            style={{ borderBottomWidth: '4px', borderBottomStyle: 'double', borderBottomColor: accent }}
            className="w-full"
          />
        </div>
      );
    }
    if (fmt.sectionRule === 'dashed-line') {
      return (
        <div className="mb-1.5">
          <div className="flex items-center justify-between pb-0.5">
            <h2 style={{ color: accent }} className="text-[14px] font-bold tracking-wide">
              {titleEl}
            </h2>
            {actionBtns}
          </div>
          <div
            style={{ borderBottomWidth: `${rulePx}px`, borderBottomStyle: 'dashed', borderBottomColor: accent }}
            className="w-full"
          />
        </div>
      );
    }
    if (fmt.sectionRule === 'accent-bar') {
      return (
        <div className="mb-2 flex items-center gap-2.5">
          <h2 style={{ color: accent }} className="text-[15px] font-bold shrink-0">
            {titleEl}
          </h2>
          <div
            style={{ borderBottomWidth: `${rulePx}px`, borderBottomStyle: 'solid', borderBottomColor: accent }}
            className="flex-1 opacity-85"
          />
          {actionBtns}
        </div>
      );
    }
    if (fmt.sectionRule === 'none') {
      return (
        <div className="flex items-center justify-between mb-1.5">
          <h2 style={{ color: accent }} className="text-[15px] font-bold uppercase tracking-wide">
            {titleEl}
          </h2>
          {actionBtns}
        </div>
      );
    }
    // Default 'thick-gray' (Campus Bar): use real CSS border-bottom so it ALWAYS prints in every browser even if "Background graphics" is unchecked!
    const thickPx = fmt.ruleThickness === 'thin' ? '1.5px' : fmt.ruleThickness === 'thick' ? '3.5px' : '2.5px';
    return (
      <div className="mb-2">
        <div className="flex items-center justify-between">
          <h2 className="text-[15.2px] font-normal text-[#141414] pb-0.5">{titleEl}</h2>
          {actionBtns}
        </div>
        <div
          style={{ borderBottomWidth: thickPx, borderBottomStyle: 'solid', borderBottomColor: '#BEBEBE' }}
          className="w-full"
        />
      </div>
    );
  };

  const renderCustomSectionNode = (cs: CustomSection) => {
    const valid = editable
      ? cs.items
      : cs.items.filter((it) => it.title.trim() || it.description.trim() || it.bullets.some((bl) => bl.trim()));
    if (valid.length === 0 && !editable) return null;

    const updateCs = (updater: (sec: CustomSection) => CustomSection) => {
      onChangeCv?.((prev) => ({
        ...prev,
        customSections: (prev.customSections || []).map((s) => (s.id === cs.id ? updater(s) : s)),
      }));
    };

    return (
      <section
        key={cs.id}
        onClick={() => onSelectSection?.(cs.id)}
        className={`${sectionGap} ${sectionWrapClass(cs.id)}`}
      >
        {renderSectionHeading(
          cs.heading || 'Additional Section',
          (v) => updateCs((s) => ({ ...s, heading: v })),
          cs.id,
          () =>
            updateCs((s) => ({
              ...s,
              items: [
                ...s.items,
                {
                  id: `item-${Date.now()}`,
                  title: 'New Item Title',
                  subtitle: '',
                  periodOrMeta: '',
                  linkLabel: '',
                  linkUrl: '',
                  description: '',
                  bullets: ['Click to edit detail...'],
                },
              ],
            })),
          'Add Entry',
          () =>
            onChangeCv?.((prev) => ({
              ...prev,
              customSections: (prev.customSections || []).filter((s) => s.id !== cs.id),
            }))
        )}
        <div className="space-y-2.5">
          {valid.map((it) => (
            <div key={it.id}>
              {(it.title.trim() || it.subtitle?.trim() || it.periodOrMeta?.trim() || it.linkUrl?.trim() || editable) && (
                <div className="flex justify-between items-baseline gap-2">
                  <div>
                    <InlineEditable
                      editable={editable}
                      placeholder="Item Title"
                      value={it.title}
                      onFocusSection={() => onSelectSection?.(cs.id)}
                      onChange={(v) =>
                        updateCs((s) => ({
                          ...s,
                          items: s.items.map((x) => (x.id === it.id ? { ...x, title: v } : x)),
                        }))
                      }
                      className="font-bold text-[#141414]"
                    />
                    {(it.subtitle?.trim() || editable) && (
                      <>
                        <span className="mx-1.5 text-gray-400">|</span>
                        <InlineEditable
                          editable={editable}
                          placeholder="Subtitle / Org"
                          value={it.subtitle || ''}
                          onFocusSection={() => onSelectSection?.(cs.id)}
                          onChange={(v) =>
                            updateCs((s) => ({
                              ...s,
                              items: s.items.map((x) => (x.id === it.id ? { ...x, subtitle: v } : x)),
                            }))
                          }
                          className="italic text-[#333]"
                        />
                      </>
                    )}
                  </div>
                  <div className="text-[11.5px] shrink-0 flex items-center gap-1.5 text-[#444]">
                    {(it.periodOrMeta?.trim() || editable) && (
                      <InlineEditable
                        editable={editable}
                        placeholder="Year"
                        value={it.periodOrMeta || ''}
                        onFocusSection={() => onSelectSection?.(cs.id)}
                        onChange={(v) =>
                          updateCs((s) => ({
                            ...s,
                            items: s.items.map((x) => (x.id === it.id ? { ...x, periodOrMeta: v } : x)),
                          }))
                        }
                      />
                    )}
                    {it.periodOrMeta?.trim() && it.linkUrl?.trim() && <span className="text-gray-400">|</span>}
                    {it.linkUrl?.trim() && (
                      <a
                        href={cleanUrl(it.linkUrl)}
                        target="_blank"
                        rel="noreferrer"
                        style={{ color: accent }}
                        className="hover:underline"
                      >
                        {it.linkLabel?.trim() || 'Link'}
                      </a>
                    )}
                  </div>
                </div>
              )}
              {(it.description.trim() || editable) && (
                <InlineEditable
                  tag="p"
                  editable={editable}
                  placeholder="Optional description..."
                  value={it.description}
                  onFocusSection={() => onSelectSection?.(cs.id)}
                  onChange={(v) =>
                    updateCs((s) => ({
                      ...s,
                      items: s.items.map((x) => (x.id === it.id ? { ...x, description: v } : x)),
                    }))
                  }
                  className={`${it.title.trim() ? 'pl-3.5' : ''} text-[#222] mt-0.5 block`}
                />
              )}
              {(it.bullets.some((bl) => bl.trim()) || editable) && (
                <ul className={`${listMarkerClass} mt-0.5 space-y-0.5`}>
                  {it.bullets.map((bl, idx) =>
                    !editable && !bl.trim() ? null : (
                      <li key={idx} className="group/bullet relative">
                        <InlineEditable
                          tag="div"
                          editable={editable}
                          placeholder="List item..."
                          value={bl}
                          onFocusSection={() => onSelectSection?.(cs.id)}
                          onChange={(v) =>
                            updateCs((s) => ({
                              ...s,
                              items: s.items.map((x) =>
                                x.id === it.id
                                  ? { ...x, bullets: x.bullets.map((bItem, i) => (i === idx ? v : bItem)) }
                                  : x
                              ),
                            }))
                          }
                        />
                        {editable && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              updateCs((s) => ({
                                ...s,
                                items: s.items.map((x) =>
                                  x.id === it.id ? { ...x, bullets: x.bullets.filter((_, i) => i !== idx) } : x
                                ),
                              }));
                            }}
                            title="Delete this line"
                            className="print:hidden opacity-0 group-hover/bullet:opacity-100 absolute -right-4 top-0 text-[10px] text-rose-500 hover:text-rose-700 font-bold px-1"
                          >
                            ✕
                          </button>
                        )}
                      </li>
                    )
                  )}
                </ul>
              )}
            </div>
          ))}
        </div>
      </section>
    );
  };

  const sectionNodes: Record<string, React.ReactNode> = {
    summary:
      !isSectionHidden(cv, 'summary') && (b.summary.trim() || editable) ? (
        <section
          key="summary"
          onClick={() => onSelectSection?.('basics')}
          className={`${sectionGap} ${sectionWrapClass('basics')} ${
            !b.summary.trim() ? 'print:hidden opacity-75 hover:opacity-100' : ''
          }`}
        >
          {renderSectionHeading(
            getSectionHeading(cv, 'summary', 'Summary'),
            (v) => renameBuiltinTitle('summary', v),
            'basics',
            undefined,
            undefined,
            () => hideBuiltinSection('summary')
          )}
          <InlineEditable
            tag="p"
            editable={editable}
            placeholder="Click here to write a 2–3 sentence summary..."
            value={b.summary}
            onFocusSection={() => onSelectSection?.('basics')}
            onChange={(v) => onChangeCv?.((p) => ({ ...p, basics: { ...p.basics, summary: v } }))}
            className="text-[#1c1c1c] block"
          />
        </section>
      ) : null,

    education:
      !isSectionHidden(cv, 'education') && cv.education.length > 0 ? (
        <section
          key="education"
          onClick={() => onSelectSection?.('education')}
          className={`${sectionGap} ${sectionWrapClass('education')}`}
        >
          {renderSectionHeading(
            getSectionHeading(cv, 'education', isIITBoxed ? 'Academic Qualifications' : 'Education'),
            (v) => renameBuiltinTitle('education', v),
            'education',
            () =>
              onChangeCv?.((p) => ({
                ...p,
                education: [
                  ...p.education,
                  {
                    id: `edu-${Date.now()}`,
                    degree: 'New Qualification',
                    institution: 'Institution Name',
                    period: '2024–2028',
                    score: 'CGPA: 9.0',
                    details: [],
                  },
                ],
              })),
            'Add Education',
            () => hideBuiltinSection('education')
          )}
          {isIITBoxed ? (
            <div className="space-y-1.5">
              <table className="w-full border-collapse text-[11.8px] border border-slate-300">
                <thead>
                  <tr className="bg-slate-100 text-left">
                    <th className="border border-slate-300 px-2.5 py-1 font-bold">Qualification</th>
                    <th className="border border-slate-300 px-2.5 py-1 font-bold">Institution / Board</th>
                    <th className="border border-slate-300 px-2.5 py-1 font-bold">Year</th>
                    <th className="border border-slate-300 px-2.5 py-1 font-bold text-right">CGPA / %</th>
                  </tr>
                </thead>
                <tbody>
                  {cv.education.map((e) => (
                    <tr key={e.id} className="break-inside-avoid">
                      <td className="border border-slate-300 px-2.5 py-1 font-medium">
                        <InlineEditable
                          editable={editable}
                          value={e.degree}
                          onFocusSection={() => onSelectSection?.('education')}
                          onChange={(v) =>
                            onChangeCv?.((p) => ({
                              ...p,
                              education: p.education.map((x) => (x.id === e.id ? { ...x, degree: v } : x)),
                            }))
                          }
                        />
                      </td>
                      <td className="border border-slate-300 px-2.5 py-1">
                        <InlineEditable
                          editable={editable}
                          value={e.institution}
                          onFocusSection={() => onSelectSection?.('education')}
                          onChange={(v) =>
                            onChangeCv?.((p) => ({
                              ...p,
                              education: p.education.map((x) => (x.id === e.id ? { ...x, institution: v } : x)),
                            }))
                          }
                        />
                      </td>
                      <td className="border border-slate-300 px-2.5 py-1">
                        <InlineEditable
                          editable={editable}
                          value={e.period}
                          onFocusSection={() => onSelectSection?.('education')}
                          onChange={(v) =>
                            onChangeCv?.((p) => ({
                              ...p,
                              education: p.education.map((x) => (x.id === e.id ? { ...x, period: v } : x)),
                            }))
                          }
                        />
                      </td>
                      <td className="border border-slate-300 px-2.5 py-1 text-right font-bold">
                        <InlineEditable
                          editable={editable}
                          value={e.score}
                          onFocusSection={() => onSelectSection?.('education')}
                          onChange={(v) =>
                            onChangeCv?.((p) => ({
                              ...p,
                              education: p.education.map((x) => (x.id === e.id ? { ...x, score: v } : x)),
                            }))
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className={fmt.educationStyle === 'stacked' ? 'space-y-2' : 'space-y-1.5'}>
              {cv.education.map((edu) => (
                <div key={edu.id} className={fmt.dateGutter ? 'grid grid-cols-[minmax(70px,21%)_minmax(0,1fr)] gap-x-3' : ''}>
                  {fmt.dateGutter && <InlineEditable editable={editable} value={edu.period} onFocusSection={() => onSelectSection?.('education')} onChange={(v) => onChangeCv?.((p) => ({...p, education: p.education.map(x => x.id === edu.id ? {...x, period: v} : x)}))} className="text-right text-[11px] text-[#555]" />}
                  <div className="min-w-0">
                  {fmt.educationStyle === 'stacked' ? (
                    <>
                      <div className="flex flex-wrap justify-between items-baseline gap-2">
                        <InlineEditable
                          editable={editable}
                          value={edu.institution}
                          onFocusSection={() => onSelectSection?.('education')}
                          onChange={(v) =>
                            onChangeCv?.((p) => ({
                              ...p,
                              education: p.education.map((x) => (x.id === edu.id ? { ...x, institution: v } : x)),
                            }))
                          }
                          className="font-bold text-[#141414]"
                        />
                        {!fmt.dateGutter && <InlineEditable
                          editable={editable}
                          value={edu.period}
                          onFocusSection={() => onSelectSection?.('education')}
                          onChange={(v) =>
                            onChangeCv?.((p) => ({
                              ...p,
                              education: p.education.map((x) => (x.id === edu.id ? { ...x, period: v } : x)),
                            }))
                          }
                          className="text-right text-[#222]"
                        />}
                      </div>
                      <div className="text-[#1c1c1c]">
                        <InlineEditable
                          editable={editable}
                          value={edu.degree}
                          onFocusSection={() => onSelectSection?.('education')}
                          onChange={(v) =>
                            onChangeCv?.((p) => ({
                              ...p,
                              education: p.education.map((x) => (x.id === edu.id ? { ...x, degree: v } : x)),
                            }))
                          }
                        />
                        {(edu.score?.trim() || editable) && (
                          <>
                            <span> — </span>
                            <strong className="font-bold">
                              <InlineEditable
                                editable={editable}
                                value={edu.score}
                                onFocusSection={() => onSelectSection?.('education')}
                                onChange={(v) =>
                                  onChangeCv?.((p) => ({
                                    ...p,
                                    education: p.education.map((x) => (x.id === edu.id ? { ...x, score: v } : x)),
                                  }))
                                }
                              />
                            </strong>
                          </>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-wrap justify-between items-baseline gap-2">
                      <InlineEditable
                        editable={editable}
                        value={edu.degree}
                        onFocusSection={() => onSelectSection?.('education')}
                        onChange={(v) =>
                          onChangeCv?.((p) => ({
                            ...p,
                            education: p.education.map((x) => (x.id === edu.id ? { ...x, degree: v } : x)),
                          }))
                        }
                        className="font-semibold text-[#141414]"
                      />
                      <span className="text-right text-[#222]">
                        <InlineEditable
                          editable={editable}
                          value={edu.institution}
                          onFocusSection={() => onSelectSection?.('education')}
                          onChange={(v) =>
                            onChangeCv?.((p) => ({
                              ...p,
                              education: p.education.map((x) => (x.id === edu.id ? { ...x, institution: v } : x)),
                            }))
                          }
                        />{' '}
                        {!fmt.dateGutter && <> |{' '}
                        <InlineEditable
                          editable={editable}
                          value={edu.period}
                          onFocusSection={() => onSelectSection?.('education')}
                          onChange={(v) =>
                            onChangeCv?.((p) => ({
                              ...p,
                              education: p.education.map((x) => (x.id === edu.id ? { ...x, period: v } : x)),
                            }))
                          }
                        />{' '}</>}
                        |{' '}
                        <strong className="font-bold">
                          <InlineEditable
                            editable={editable}
                            value={edu.score}
                            onFocusSection={() => onSelectSection?.('education')}
                            onChange={(v) =>
                              onChangeCv?.((p) => ({
                                ...p,
                                education: p.education.map((x) => (x.id === edu.id ? { ...x, score: v } : x)),
                              }))
                            }
                          />
                        </strong>
                      </span>
                    </div>
                  )}
                  {(edu.details || []).some((d) => d.trim()) && (
                    <ul className={`${listMarkerClass} mt-0.5 space-y-0.5 text-[11.8px] text-[#333]`}>
                      {(edu.details || []).map((d, idx) =>
                        !editable && !d.trim() ? null : (
                          <li key={idx} className="group/bullet relative">
                            <InlineEditable
                              tag="div"
                              editable={editable}
                              value={d}
                              onFocusSection={() => onSelectSection?.('education')}
                              onChange={(v) =>
                                onChangeCv?.((p) => ({
                                  ...p,
                                  education: p.education.map((x) =>
                                    x.id === edu.id
                                      ? { ...x, details: (x.details || []).map((it, i) => (i === idx ? v : it)) }
                                      : x
                                  ),
                                }))
                              }
                            />
                            {editable && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onChangeCv?.((p) => ({
                                    ...p,
                                    education: p.education.map((x) =>
                                      x.id === edu.id
                                        ? { ...x, details: (x.details || []).filter((_, i) => i !== idx) }
                                        : x
                                    ),
                                  }));
                                }}
                                title="Delete this line"
                                className="print:hidden opacity-0 group-hover/bullet:opacity-100 absolute -right-4 top-0 text-[10px] text-rose-500 hover:text-rose-700 font-bold px-1"
                              >
                                ✕
                              </button>
                            )}
                          </li>
                        )
                      )}
                    </ul>
                  )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : null,

    experience:
      !isSectionHidden(cv, 'experience') && cv.experience.length > 0 ? (
        <section
          key="experience"
          onClick={() => onSelectSection?.('experience')}
          className={`${sectionGap} ${sectionWrapClass('experience')}`}
        >
          {renderSectionHeading(
            getSectionHeading(cv, 'experience', 'Experience'),
            (v) => renameBuiltinTitle('experience', v),
            'experience',
            () =>
              onChangeCv?.((p) => ({
                ...p,
                experience: [
                  ...p.experience,
                  {
                    id: `exp-${Date.now()}`,
                    role: 'Software Engineering Intern',
                    company: 'Company Name',
                    period: 'Summer 2026',
                    location: 'Remote',
                    bullets: ['Click here to describe what you built and achieved.'],
                  },
                ],
              })),
            'Add Role',
            () => hideBuiltinSection('experience')
          )}
          <div className="space-y-2.5">
            {cv.experience.map((ex) => (
              <div key={ex.id} className={fmt.dateGutter ? 'grid grid-cols-[minmax(70px,21%)_minmax(0,1fr)] gap-x-3' : ''}>
                {fmt.dateGutter && <InlineEditable editable={editable} value={ex.period} onFocusSection={() => onSelectSection?.('experience')} onChange={(v) => onChangeCv?.((p) => ({...p, experience: p.experience.map(x => x.id === ex.id ? {...x, period: v} : x)}))} className="text-right text-[11px] text-[#555]" />}
                <div className="min-w-0">
                <div className="flex justify-between items-baseline gap-2">
                  <div>
                    <InlineEditable
                      editable={editable}
                      value={ex.role}
                      onFocusSection={() => onSelectSection?.('experience')}
                      onChange={(v) =>
                        onChangeCv?.((p) => ({
                          ...p,
                          experience: p.experience.map((x) => (x.id === ex.id ? { ...x, role: v } : x)),
                        }))
                      }
                      className="font-bold"
                    />
                    <span className="mx-1.5 text-gray-400">|</span>
                    <InlineEditable
                      editable={editable}
                      placeholder="Company"
                      value={ex.company}
                      onFocusSection={() => onSelectSection?.('experience')}
                      onChange={(v) =>
                        onChangeCv?.((p) => ({
                          ...p,
                          experience: p.experience.map((x) => (x.id === ex.id ? { ...x, company: v } : x)),
                        }))
                      }
                      className="italic text-[#333]"
                    />
                  </div>
                  {!fmt.dateGutter && <InlineEditable
                    editable={editable}
                    placeholder="Dates"
                    value={ex.period}
                    onFocusSection={() => onSelectSection?.('experience')}
                    onChange={(v) =>
                      onChangeCv?.((p) => ({
                        ...p,
                        experience: p.experience.map((x) => (x.id === ex.id ? { ...x, period: v } : x)),
                      }))
                    }
                    className="text-[11.5px] text-[#444] shrink-0"
                  />}
                </div>
                <ul className={`${listMarkerClass} mt-0.5 space-y-0.5`}>
                  {ex.bullets.map((bl, idx) =>
                    !editable && !bl.trim() ? null : (
                      <li key={idx} className="group/bullet relative">
                        <InlineEditable
                          tag="div"
                          editable={editable}
                          placeholder="Impact bullet..."
                          value={bl}
                          onFocusSection={() => onSelectSection?.('experience')}
                          onChange={(v) =>
                            onChangeCv?.((p) => ({
                              ...p,
                              experience: p.experience.map((x) =>
                                x.id === ex.id ? { ...x, bullets: x.bullets.map((bItem, i) => (i === idx ? v : bItem)) } : x
                              ),
                            }))
                          }
                        />
                        {editable && (
                          <div className="print:hidden opacity-0 group-hover/bullet:opacity-100 absolute -right-12 top-0 flex items-center gap-0.5 bg-white/95 border border-slate-200 rounded px-1 shadow-sm">
                            {idx > 0 && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onChangeCv?.((p) => ({
                                    ...p,
                                    experience: p.experience.map((x) => {
                                      if (x.id !== ex.id) return x;
                                      const arr = [...x.bullets];
                                      [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
                                      return { ...x, bullets: arr };
                                    }),
                                  }));
                                }}
                                title="Move line up"
                                className="text-[10px] text-slate-500 hover:text-emerald-700 px-0.5"
                              >
                                ↑
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onChangeCv?.((p) => ({
                                  ...p,
                                  experience: p.experience.map((x) =>
                                    x.id === ex.id ? { ...x, bullets: x.bullets.filter((_, i) => i !== idx) } : x
                                  ),
                                }));
                              }}
                              title="Delete line"
                              className="text-[10px] text-rose-500 hover:text-rose-700 font-bold px-0.5"
                            >
                              ✕
                            </button>
                          </div>
                        )}
                      </li>
                    )
                  )}
                </ul>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null,

    projects:
      !isSectionHidden(cv, 'projects') && cv.projects.length > 0 ? (
        <section
          key="projects"
          onClick={() => onSelectSection?.('projects')}
          className={`${sectionGap} ${sectionWrapClass('projects')}`}
        >
          {renderSectionHeading(
            getSectionHeading(cv, 'projects', 'Projects'),
            (v) => renameBuiltinTitle('projects', v),
            'projects',
            () =>
              onChangeCv?.((p) => ({
                ...p,
                projects: [
                  ...p.projects,
                  {
                    id: `proj-${Date.now()}`,
                    title: 'New Project Title',
                    techStack: 'Python, React',
                    githubUrl: '',
                    liveUrl: '',
                    bullets: ['Click directly on this bullet or edit on the left panel!'],
                  },
                ],
              })),
            'Add Project',
            () => hideBuiltinSection('projects')
          )}
          <div className="space-y-2.5">
            {cv.projects.map((p) => {
              const pLinks: Array<{ label: string; url: string }> = [];
              if (p.liveUrl) pLinks.push({ label: 'Live Demo', url: p.liveUrl });
              if (p.githubUrl) pLinks.push({ label: 'GitHub', url: p.githubUrl });
              for (const exL of p.extraLinks || []) {
                if (exL.label.trim() && exL.url.trim()) pLinks.push({ label: exL.label.trim(), url: exL.url.trim() });
              }
              return (
                <div key={p.id}>
                  <div className="flex justify-between items-baseline gap-2">
                    <div>
                      <InlineEditable
                        editable={editable}
                        value={p.title}
                        onFocusSection={() => onSelectSection?.('projects')}
                        onChange={(v) =>
                          onChangeCv?.((prev) => ({
                            ...prev,
                            projects: prev.projects.map((x) => (x.id === p.id ? { ...x, title: v } : x)),
                          }))
                        }
                        className="font-bold"
                      />
                      {fmt.projectTechStyle !== 'tools-bullet' && (p.techStack || editable) && (
                        <>
                          <span className="mx-1.5 text-gray-400">|</span>
                          <InlineEditable
                            editable={editable}
                            placeholder="Tech Stack"
                            value={p.techStack}
                            onFocusSection={() => onSelectSection?.('projects')}
                            onChange={(v) =>
                              onChangeCv?.((prev) => ({
                                ...prev,
                                projects: prev.projects.map((x) => (x.id === p.id ? { ...x, techStack: v } : x)),
                              }))
                            }
                            className="italic text-[#2b2b2b]"
                          />
                        </>
                      )}
                    </div>
                    <div className="text-[11.5px] shrink-0 flex items-center gap-1.5">
                      {p.period?.trim() && <span className="text-[#444]">{p.period}</span>}
                      {pLinks.map((pl, idx) => (
                        <React.Fragment key={pl.label + idx}>
                          {(idx > 0 || p.period?.trim()) && <span className="text-gray-400">|</span>}
                          <a
                            href={cleanUrl(pl.url)}
                            target="_blank"
                            rel="noreferrer"
                            style={{ color: accent }}
                            className="hover:underline"
                          >
                            {pl.label}
                          </a>
                        </React.Fragment>
                      ))}
                      {editable && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onChangeCv?.((prev) => ({
                              ...prev,
                              projects: prev.projects.map((x) =>
                                x.id === p.id ? { ...x, bullets: [...x.bullets, 'New bullet point...'] } : x
                              ),
                            }));
                          }}
                          className="print:hidden opacity-0 group-hover/sec:opacity-100 ml-1 px-1.5 py-0.2 rounded bg-slate-100 hover:bg-emerald-100 text-emerald-800 text-[10px] font-sans font-semibold"
                          title="Add bullet point to this project"
                        >
                          + Bullet
                        </button>
                      )}
                    </div>
                  </div>
                  <ul className={`${listMarkerClass} mt-0.5 space-y-0.5`}>
                    {p.bullets.map((bl, idx) =>
                      !editable && !bl.trim() ? null : (
                        <li key={idx} className="group/bullet relative">
                          <InlineEditable
                            tag="div"
                            editable={editable}
                            placeholder="Describe what you built..."
                            value={bl}
                            onFocusSection={() => onSelectSection?.('projects')}
                            onChange={(v) =>
                              onChangeCv?.((prev) => ({
                                ...prev,
                                projects: prev.projects.map((x) =>
                                  x.id === p.id
                                    ? { ...x, bullets: x.bullets.map((bItem, i) => (i === idx ? v : bItem)) }
                                    : x
                                ),
                              }))
                            }
                          />
                          {editable && (
                            <div className="print:hidden opacity-0 group-hover/bullet:opacity-100 absolute -right-14 top-0 flex items-center gap-0.5 bg-white/95 border border-slate-200 rounded px-1 shadow-sm">
                              {idx > 0 && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onChangeCv?.((prev) => ({
                                      ...prev,
                                      projects: prev.projects.map((x) => {
                                        if (x.id !== p.id) return x;
                                        const arr = [...x.bullets];
                                        [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
                                        return { ...x, bullets: arr };
                                      }),
                                    }));
                                  }}
                                  title="Move line up"
                                  className="text-[10px] text-slate-500 hover:text-emerald-700 px-0.5"
                                >
                                  ↑
                                </button>
                              )}
                              {idx < p.bullets.length - 1 && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onChangeCv?.((prev) => ({
                                      ...prev,
                                      projects: prev.projects.map((x) => {
                                        if (x.id !== p.id) return x;
                                        const arr = [...x.bullets];
                                        [arr[idx], arr[idx + 1]] = [arr[idx + 1], arr[idx]];
                                        return { ...x, bullets: arr };
                                      }),
                                    }));
                                  }}
                                  title="Move line down"
                                  className="text-[10px] text-slate-500 hover:text-emerald-700 px-0.5"
                                >
                                  ↓
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onChangeCv?.((prev) => ({
                                    ...prev,
                                    projects: prev.projects.map((x) =>
                                      x.id === p.id ? { ...x, bullets: x.bullets.filter((_, i) => i !== idx) } : x
                                    ),
                                  }));
                                }}
                                title="Delete line"
                                className="text-[10px] text-rose-500 hover:text-rose-700 font-bold px-0.5"
                              >
                                ✕
                              </button>
                            </div>
                          )}
                        </li>
                      )
                    )}
                    {fmt.projectTechStyle === 'tools-bullet' && (p.techStack?.trim() || editable) && (
                      <li>
                        <span>Tools Used: </span>
                        <InlineEditable
                          editable={editable}
                          placeholder="Python, React, FastAPI..."
                          value={p.techStack}
                          onFocusSection={() => onSelectSection?.('projects')}
                          onChange={(v) =>
                            onChangeCv?.((prev) => ({
                              ...prev,
                              projects: prev.projects.map((x) => (x.id === p.id ? { ...x, techStack: v } : x)),
                            }))
                          }
                        />
                      </li>
                    )}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>
      ) : null,

    skills:
      !isSectionHidden(cv, 'skills') && cv.skills.length > 0 ? (
        <section
          key="skills"
          onClick={() => onSelectSection?.('skills')}
          className={`${sectionGap} ${sectionWrapClass('skills')}`}
        >
          {renderSectionHeading(
            getSectionHeading(cv, 'skills', 'Technical Skills'),
            (v) => renameBuiltinTitle('skills', v),
            'skills',
            () =>
              onChangeCv?.((p) => ({
                ...p,
                skills: [...p.skills, { id: `sk-${Date.now()}`, category: 'New Category', items: 'Skill 1, Skill 2' }],
              })),
            'Add Row',
            () => hideBuiltinSection('skills')
          )}
          <div className="space-y-1">
            {cv.skills.map((s) => (
              <div key={s.id} className="grid grid-cols-[198px_1fr] gap-2.5">
                <span className="font-bold text-[#141414]">
                  <InlineEditable
                    editable={editable}
                    value={s.category}
                    onFocusSection={() => onSelectSection?.('skills')}
                    onChange={(v) =>
                      onChangeCv?.((p) => ({
                        ...p,
                        skills: p.skills.map((x) => (x.id === s.id ? { ...x, category: v } : x)),
                      }))
                    }
                  />
                  :
                </span>
                <InlineEditable
                  editable={editable}
                  value={s.items}
                  onFocusSection={() => onSelectSection?.('skills')}
                  onChange={(v) =>
                    onChangeCv?.((p) => ({
                      ...p,
                      skills: p.skills.map((x) => (x.id === s.id ? { ...x, items: v } : x)),
                    }))
                  }
                />
              </div>
            ))}
          </div>
        </section>
      ) : null,

    achievements:
      !isSectionHidden(cv, 'achievements') && cv.achievements.length > 0 ? (
        <section
          key="achievements"
          onClick={() => onSelectSection?.('achievements')}
          className={`${sectionGap} ${sectionWrapClass('achievements')}`}
        >
          {renderSectionHeading(
            getSectionHeading(cv, 'achievements', 'Achievements & Leadership'),
            (v) => renameBuiltinTitle('achievements', v),
            'achievements',
            () =>
              onChangeCv?.((p) => ({
                ...p,
                achievements: [
                  ...p.achievements,
                  {
                    id: `ach-${Date.now()}`,
                    title: 'New Achievement',
                    description: 'Click here to describe what you achieved.',
                  },
                ],
              })),
            'Add Achievement',
            () => hideBuiltinSection('achievements')
          )}
          {fmt.bulletStyle === 'circle' ? (
            <ul className={`${listMarkerClass} space-y-1.5`}>
              {cv.achievements.map((a) => (
                <li key={a.id}>
                  <InlineEditable
                    editable={editable}
                    value={a.title}
                    onFocusSection={() => onSelectSection?.('achievements')}
                    onChange={(v) =>
                      onChangeCv?.((p) => ({
                        ...p,
                        achievements: p.achievements.map((x) => (x.id === a.id ? { ...x, title: v } : x)),
                      }))
                    }
                    className="font-bold"
                  />
                  {a.subtitleOrDate?.trim() && (
                    <>
                      {' '}
                      (
                      <InlineEditable
                        editable={editable}
                        value={a.subtitleOrDate}
                        onFocusSection={() => onSelectSection?.('achievements')}
                        onChange={(v) =>
                          onChangeCv?.((p) => ({
                            ...p,
                            achievements: p.achievements.map((x) => (x.id === a.id ? { ...x, subtitleOrDate: v } : x)),
                          }))
                        }
                      />
                      )
                    </>
                  )}
                  {(a.description.trim() || editable) && (
                    <>
                      <span>: </span>
                      <InlineEditable
                        editable={editable}
                        placeholder="Achievement description..."
                        value={a.description}
                        onFocusSection={() => onSelectSection?.('achievements')}
                        onChange={(v) =>
                          onChangeCv?.((p) => ({
                            ...p,
                            achievements: p.achievements.map((x) => (x.id === a.id ? { ...x, description: v } : x)),
                          }))
                        }
                        className="text-[#222]"
                      />
                    </>
                  )}
                  {a.linkUrl && (
                    <>
                      {' '}
                      (
                      <a
                        href={cleanUrl(a.linkUrl)}
                        target="_blank"
                        rel="noreferrer"
                        style={{ color: accent }}
                        className="hover:underline"
                      >
                        Link
                      </a>
                      )
                    </>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <div className="space-y-2">
              {cv.achievements.map((a) => (
                <div key={a.id}>
                  <div className="flex justify-between items-baseline gap-2">
                    <InlineEditable
                      editable={editable}
                      value={a.title}
                      onFocusSection={() => onSelectSection?.('achievements')}
                      onChange={(v) =>
                        onChangeCv?.((p) => ({
                          ...p,
                          achievements: p.achievements.map((x) => (x.id === a.id ? { ...x, title: v } : x)),
                        }))
                      }
                      className="font-bold"
                    />
                    {a.subtitleOrDate?.trim() && (
                      <InlineEditable
                        editable={editable}
                        value={a.subtitleOrDate}
                        onFocusSection={() => onSelectSection?.('achievements')}
                        onChange={(v) =>
                          onChangeCv?.((p) => ({
                            ...p,
                            achievements: p.achievements.map((x) => (x.id === a.id ? { ...x, subtitleOrDate: v } : x)),
                          }))
                        }
                        className="text-[11.5px] italic text-[#444] shrink-0"
                      />
                    )}
                  </div>
                  {(a.description.trim() || editable) && (
                    <p className="pl-3.5 text-[#222] mt-0.5">
                      <InlineEditable
                        editable={editable}
                        placeholder="Achievement description..."
                        value={a.description}
                        onFocusSection={() => onSelectSection?.('achievements')}
                        onChange={(v) =>
                          onChangeCv?.((p) => ({
                            ...p,
                            achievements: p.achievements.map((x) => (x.id === a.id ? { ...x, description: v } : x)),
                          }))
                        }
                      />
                      {a.linkUrl && (
                        <>
                          {' '}
                          (
                          <a
                            href={cleanUrl(a.linkUrl)}
                            target="_blank"
                            rel="noreferrer"
                            style={{ color: accent }}
                            className="hover:underline"
                          >
                            Link
                          </a>
                          )
                        </>
                      )}
                    </p>
                  )}
                  {(a.bullets || []).some((bl) => bl.trim()) && (
                    <ul className="list-disc pl-7 mt-0.5 space-y-0.5">
                      {(a.bullets || []).map((bl, idx) =>
                        !editable && !bl.trim() ? null : (
                          <li key={idx}>
                            <InlineEditable
                              tag="div"
                              editable={editable}
                              value={bl}
                              onFocusSection={() => onSelectSection?.('achievements')}
                              onChange={(v) =>
                                onChangeCv?.((p) => ({
                                  ...p,
                                  achievements: p.achievements.map((x) =>
                                    x.id === a.id
                                      ? { ...x, bullets: (x.bullets || []).map((it, i) => (i === idx ? v : it)) }
                                      : x
                                  ),
                                }))
                              }
                            />
                          </li>
                        )
                      )}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      ) : null,

    competencies:
      !isSectionHidden(cv, 'competencies') && (cv.softSkills.trim() || editable) ? (
        <section
          key="competencies"
          onClick={() => onSelectSection?.('competencies')}
          className={`${sectionGap} ${sectionWrapClass('competencies')} ${
            !cv.softSkills.trim() ? 'print:hidden opacity-75 hover:opacity-100' : ''
          }`}
        >
          {renderSectionHeading(
            getSectionHeading(cv, 'competencies', 'Core Competencies'),
            (v) => renameBuiltinTitle('competencies', v),
            'competencies',
            undefined,
            undefined,
            () => hideBuiltinSection('competencies')
          )}
          <InlineEditable
            tag="p"
            editable={editable}
            placeholder="Click here to add Core Competencies (e.g., Leadership • Problem Solving • Communication)..."
            value={cv.softSkills}
            onFocusSection={() => onSelectSection?.('competencies')}
            onChange={(v) => onChangeCv?.((p) => ({ ...p, softSkills: v }))}
            className="block"
          />
        </section>
      ) : null,

    currentFocus:
      !isSectionHidden(cv, 'currentFocus') && (cv.currentFocus.trim() || editable) ? (
        <section
          key="currentFocus"
          onClick={() => onSelectSection?.('currentFocus')}
          className={`${sectionGap} ${sectionWrapClass('currentFocus')} ${
            !cv.currentFocus.trim() ? 'print:hidden opacity-75 hover:opacity-100' : ''
          }`}
        >
          {renderSectionHeading(
            getSectionHeading(cv, 'currentFocus', 'Current Focus'),
            (v) => renameBuiltinTitle('currentFocus', v),
            'currentFocus',
            undefined,
            undefined,
            () => hideBuiltinSection('currentFocus')
          )}
          <InlineEditable
            tag="p"
            editable={editable}
            placeholder="Click here to add Current Focus (e.g., Deepening DSA, System Design & AI/ML applications)..."
            value={cv.currentFocus}
            onFocusSection={() => onSelectSection?.('currentFocus')}
            onChange={(v) => onChangeCv?.((p) => ({ ...p, currentFocus: v }))}
            className="block"
          />
        </section>
      ) : null,
  };

  for (const cs of cv.customSections || []) {
    sectionNodes[cs.id] = renderCustomSectionNode(cs);
  }

  return (
    <div
      id={thumbnail ? undefined : "cv-print-sheet"}
      className={`bg-white text-[#141414] shadow-2xl mx-auto w-[794px] min-h-[1122px] ${padClass} ${fontClass}`}
    >
      {renderHeader()}
      {fmt.sectionOrder.map((secKey) => sectionNodes[secKey])}
    </div>
  );
}

function TwoColumnPreview({
  cv,
  thumbnail,
  fmt,
  activeSection,
  editable,
  onChangeCv,
  onSelectSection,
}: InnerPreviewProps) {
  const b = cv.basics;
  const accent = fmt.accentColor || '#2563EB';
  const leftSidebar = fmt.layoutColumns === 'two-left';
  const fontClass = fmt.fontFamily === 'serif' || fmt.fontFamily === 'charter' ? 'font-serif' : 'font-sans';
  const fontSizeClass =
    fmt.fontSizeScale === 'small' ? 'text-[11px]' : fmt.fontSizeScale === 'large' ? 'text-[13px]' : 'text-[12px]';
  const lineSpacingClass =
    fmt.lineSpacing === 'tight' ? 'leading-[1.26]' : fmt.lineSpacing === 'relaxed' ? 'leading-[1.52]' : 'leading-[1.38]';
  const padClass =
    fmt.pageMargins === 'narrow'
      ? 'p-[22px_28px]'
      : fmt.pageMargins === 'wide'
      ? 'p-[46px_54px]'
      : fmt.density === 'compact'
      ? 'p-[30px_36px]'
      : fmt.density === 'spacious'
      ? 'p-[46px_50px]'
      : 'p-[36px_42px]';
  const listMarker2 =
    fmt.bulletStyle === 'circle'
      ? 'list-[circle] pl-4'
      : fmt.bulletStyle === 'dash'
      ? "list-['–_'] pl-4"
      : fmt.bulletStyle === 'arrow'
      ? "list-['▸_'] pl-4"
      : fmt.bulletStyle === 'square'
      ? 'list-[square] pl-4'
      : 'list-disc pl-4';
  const colGap = fmt.density === 'compact' ? 'space-y-3' : fmt.density === 'spacious' ? 'space-y-5' : 'space-y-4';

  const secBox = (secId: PreviewFocusSection) =>
    editable
      ? `group/sec rounded transition-all ${
          activeSection === secId
            ? 'ring-2 ring-emerald-500/40 bg-emerald-50/20 p-1 -m-1 print:ring-0 print:bg-transparent print:p-0 print:m-0'
            : 'hover:ring-1 hover:ring-slate-300 p-1 -m-1 print:ring-0 print:p-0 print:m-0'
        }`
      : '';

  const renameBuiltinTitle = (key: BuiltinSectionKey, nextTitle: string) => {
    onChangeCv?.((prev) => ({
      ...prev,
      sectionTitles: { ...(prev.sectionTitles || {}), [key]: nextTitle },
    }));
  };

  const hideBuiltin2Col = (key: BuiltinSectionKey) => {
    onChangeCv?.((prev) => {
      const cur = new Set(prev.hiddenSections || []);
      cur.add(key);
      return { ...prev, hiddenSections: Array.from(cur) };
    });
  };

  const getHeadingIconNode = (focusSec?: PreviewFocusSection) => {
    if (!fmt.headingIcons) return null;
    const cls = 'w-3.5 h-3.5 text-slate-700 shrink-0 mr-1.5 inline-block align-[-2px]';
    if (focusSec === 'basics') return <UserRound className={cls} />;
    if (focusSec === 'skills' || focusSec === 'competencies') return <Wrench className={cls} />;
    if (focusSec === 'experience') return <Briefcase className={cls} />;
    if (focusSec === 'education') return <GraduationCap className={cls} />;
    if (focusSec === 'projects') return <FolderGit2 className={cls} />;
    if (focusSec === 'achievements') return <Award className={cls} />;
    return <Sparkles className={cls} />;
  };

  const renderTwoColHeading = (
    title: string,
    onRename?: (v: string) => void,
    focusSec?: PreviewFocusSection,
    onRemoveSec?: () => void
  ) => {
    const iconNode = getHeadingIconNode(focusSec);
    const caseClass = fmt.headingCase === 'titlecase' ? '' : 'uppercase tracking-wider';
    const headingTextColor = fmt.headingIcons ? '#0F172A' : accent;
    const inner = (
      <span className="inline-flex items-center">
        {iconNode}
        <InlineEditable
          editable={editable && Boolean(onRename)}
          value={title}
          onFocusSection={() => focusSec && onSelectSection?.(focusSec)}
          onChange={onRename}
        />
      </span>
    );
    const removeBtn =
      editable && onRemoveSec ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemoveSec();
          }}
          title="Remove / hide this section from CV"
          className="print:hidden opacity-0 group-hover/sec:opacity-100 ml-1.5 px-1.5 py-0.5 rounded bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 text-[9px] font-sans font-semibold normal-case tracking-normal shrink-0"
        >
          ✕ Remove
        </button>
      ) : null;
    const rulePx2 = fmt.ruleThickness === 'thin' ? '1px' : fmt.ruleThickness === 'thick' ? '3px' : '1.75px';
    if (fmt.sectionRule === 'shaded-box') {
      return (
        <div
          style={{
            backgroundColor: `${accent}16`,
            borderLeftWidth: '3px',
            borderLeftStyle: 'solid',
            borderLeftColor: accent,
            borderBottomWidth: '1px',
            borderBottomStyle: 'solid',
            borderBottomColor: `${accent}40`,
          }}
          className={`px-2 py-0.5 mb-2 ${caseClass} text-[11.5px] font-bold flex items-center justify-between`}
        >
          <span style={{ color: headingTextColor }}>{inner}</span>
          {removeBtn}
        </div>
      );
    }
    if (fmt.sectionRule === 'thick-gray') {
      return (
        <div className="mb-2">
          <div className="flex items-center justify-between pb-0.5">
            <h2 className={`text-[13px] font-bold text-slate-900 ${caseClass}`}>{inner}</h2>
            {removeBtn}
          </div>
          <div style={{ borderBottomWidth: rulePx2, borderBottomStyle: 'solid', borderBottomColor: '#BEBEBE' }} className="w-full" />
        </div>
      );
    }
    if (fmt.sectionRule === 'double-line') {
      return (
        <h2
          style={{ color: headingTextColor, borderBottomWidth: '4px', borderBottomStyle: 'double', borderBottomColor: accent }}
          className={`text-[12.5px] font-bold ${caseClass} pb-0.5 mb-2 flex items-center justify-between`}
        >
          <span>{inner}</span>
          {removeBtn}
        </h2>
      );
    }
    if (fmt.sectionRule === 'dashed-line') {
      return (
        <h2
          style={{ color: headingTextColor, borderBottomWidth: rulePx2, borderBottomStyle: 'dashed', borderBottomColor: accent }}
          className={`text-[12.5px] font-bold ${caseClass} pb-0.5 mb-2 flex items-center justify-between`}
        >
          <span>{inner}</span>
          {removeBtn}
        </h2>
      );
    }
    if (fmt.sectionRule === 'accent-bar') {
      return (
        <div className="mb-2 flex items-center gap-2">
          <h2 style={{ color: headingTextColor }} className={`text-[13px] font-bold shrink-0 ${caseClass}`}>
            {inner}
          </h2>
          <div style={{ borderBottomWidth: rulePx2, borderBottomStyle: 'solid', borderBottomColor: accent }} className="flex-1 opacity-85" />
          {removeBtn}
        </div>
      );
    }
    if (fmt.sectionRule === 'none') {
      return (
        <h2 style={{ color: headingTextColor }} className={`text-[13px] font-bold ${caseClass} mb-1.5 flex items-center justify-between`}>
          <span>{inner}</span>
          {removeBtn}
        </h2>
      );
    }
    return (
      <h2
        style={{ color: headingTextColor, borderBottomWidth: rulePx2, borderBottomStyle: 'solid', borderBottomColor: accent }}
        className={`text-[12.5px] font-bold ${caseClass} pb-1 mb-2.5 flex items-center justify-between`}
      >
        <span>{inner}</span>
        {removeBtn}
      </h2>
    );
  };

  const renderCustomTwoCol = (cs: CustomSection) => {
    const valid = editable
      ? cs.items
      : cs.items.filter((it) => it.title.trim() || it.description.trim() || it.bullets.some((bl) => bl.trim()));
    if (valid.length === 0 && !editable) return null;

    const updateCs = (updater: (sec: CustomSection) => CustomSection) => {
      onChangeCv?.((prev) => ({
        ...prev,
        customSections: (prev.customSections || []).map((s) => (s.id === cs.id ? updater(s) : s)),
      }));
    };

    return (
      <section key={cs.id} onClick={() => onSelectSection?.(cs.id)} className={secBox(cs.id)}>
        {renderTwoColHeading(
          cs.heading || 'Additional Section',
          (v) => updateCs((s) => ({ ...s, heading: v })),
          cs.id,
          () =>
            onChangeCv?.((prev) => ({
              ...prev,
              customSections: (prev.customSections || []).filter((s) => s.id !== cs.id),
            }))
        )}
        <div className="space-y-2 text-[11.4px]">
          {valid.map((it) => (
            <div key={it.id}>
              {(it.title.trim() || it.periodOrMeta?.trim() || editable) && (
                <div className="flex justify-between items-baseline gap-2">
                  <div>
                    <InlineEditable
                      editable={editable}
                      placeholder="Title"
                      value={it.title}
                      onFocusSection={() => onSelectSection?.(cs.id)}
                      onChange={(v) =>
                        updateCs((s) => ({
                          ...s,
                          items: s.items.map((x) => (x.id === it.id ? { ...x, title: v } : x)),
                        }))
                      }
                      className="font-bold text-slate-900"
                    />
                    {it.subtitle?.trim() && <span className="italic text-slate-600"> | {it.subtitle}</span>}
                  </div>
                  <div className="text-[10.8px] text-slate-500 shrink-0">{it.periodOrMeta}</div>
                </div>
              )}
              {(it.description.trim() || editable) && (
                <InlineEditable
                  tag="p"
                  editable={editable}
                  placeholder="Description..."
                  value={it.description}
                  onFocusSection={() => onSelectSection?.(cs.id)}
                  onChange={(v) =>
                    updateCs((s) => ({
                      ...s,
                      items: s.items.map((x) => (x.id === it.id ? { ...x, description: v } : x)),
                    }))
                  }
                  className="text-slate-700 leading-snug block"
                />
              )}
              {it.bullets.some((bl) => bl.trim()) && (
                <ul className={`${listMarker2} mt-0.5 space-y-0.5 text-slate-800`}>
                  {it.bullets.map((bl, i) =>
                    !editable && !bl.trim() ? null : (
                      <li key={i}>
                        <InlineEditable
                          tag="div"
                          editable={editable}
                          value={bl}
                          onFocusSection={() => onSelectSection?.(cs.id)}
                          onChange={(v) =>
                            updateCs((s) => ({
                              ...s,
                              items: s.items.map((x) =>
                                x.id === it.id
                                  ? { ...x, bullets: x.bullets.map((bItem, bi) => (bi === i ? v : bItem)) }
                                  : x
                              ),
                            }))
                          }
                        />
                      </li>
                    )
                  )}
                </ul>
              )}
            </div>
          ))}
        </div>
      </section>
    );
  };

  // When skills are styled as sidebar pills (e.g. Chidinma Eze layout), Education lives in the wider main column with Experience/Projects!
  const eduNode2Col =
    !isSectionHidden(cv, 'education') && cv.education.length > 0 ? (
      <section key="education" onClick={() => onSelectSection?.('education')} className={secBox('education')}>
        {renderTwoColHeading(
          getSectionHeading(cv, 'education', 'Education'),
          (v) => renameBuiltinTitle('education', v),
          'education',
          () => hideBuiltin2Col('education')
        )}
        <div className="space-y-2.5 text-[11.5px]">
          {cv.education.map((e) => (
            <div key={e.id}>
              <div>
                <InlineEditable
                  editable={editable}
                  value={e.institution}
                  onFocusSection={() => onSelectSection?.('education')}
                  onChange={(v) =>
                    onChangeCv?.((p) => ({
                      ...p,
                      education: p.education.map((x) => (x.id === e.id ? { ...x, institution: v } : x)),
                    }))
                  }
                  className="font-bold text-slate-900"
                />
                {fmt.skillDisplayStyle === 'pills' ? (
                  <>
                    <span>, </span>
                    <InlineEditable
                      editable={editable}
                      value={e.degree}
                      onFocusSection={() => onSelectSection?.('education')}
                      onChange={(v) =>
                        onChangeCv?.((p) => ({
                          ...p,
                          education: p.education.map((x) => (x.id === e.id ? { ...x, degree: v } : x)),
                        }))
                      }
                      className="italic text-slate-800"
                    />
                  </>
                ) : (
                  <InlineEditable
                    tag="div"
                    editable={editable}
                    value={e.degree}
                    onFocusSection={() => onSelectSection?.('education')}
                    onChange={(v) =>
                      onChangeCv?.((p) => ({
                        ...p,
                        education: p.education.map((x) => (x.id === e.id ? { ...x, degree: v } : x)),
                      }))
                    }
                    className="italic text-slate-700 block"
                  />
                )}
              </div>
              <div className="text-slate-600">
                <InlineEditable
                  editable={editable}
                  value={e.period}
                  onFocusSection={() => onSelectSection?.('education')}
                  onChange={(v) =>
                    onChangeCv?.((p) => ({
                      ...p,
                      education: p.education.map((x) => (x.id === e.id ? { ...x, period: v } : x)),
                    }))
                  }
                />
                {e.score?.trim() && (
                  <>
                    {' | '}
                    <strong>
                      <InlineEditable
                        editable={editable}
                        value={e.score}
                        onFocusSection={() => onSelectSection?.('education')}
                        onChange={(v) =>
                          onChangeCv?.((p) => ({
                            ...p,
                            education: p.education.map((x) => (x.id === e.id ? { ...x, score: v } : x)),
                          }))
                        }
                      />
                    </strong>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    ) : null;

  const sidebarKeys = new Set(fmt.skillDisplayStyle === 'pills' ? ['skills', 'competencies'] : ['education', 'skills', 'competencies']);
  const sidebarNodeMap: Record<string, React.ReactNode> = {
    education: eduNode2Col,

    skills:
      !isSectionHidden(cv, 'skills') && cv.skills.length > 0 ? (
        <section key="skills" onClick={() => onSelectSection?.('skills')} className={secBox('skills')}>
          {renderTwoColHeading(
            getSectionHeading(cv, 'skills', 'Skills'),
            (v) => renameBuiltinTitle('skills', v),
            'skills',
            () => hideBuiltin2Col('skills')
          )}
          {fmt.skillDisplayStyle === 'pills' ? (
            <div className="flex flex-col items-start gap-1.5 text-[11px]">
              {Array.from(
                new Set(
                  cv.skills
                    .flatMap((s) =>
                      // Split on commas/bullets outside parentheses so "JavaScript (ES6+)" stays intact while "(Groq, Gemini)" doesn't leave orphan parens!
                      s.items
                        .replace(/\([^)]*\)/g, (m) => (m.includes(',') ? '' : m))
                        .split(/\s*[,•|]\s*/)
                    )
                    .map((tok) => tok.trim())
                    .filter(Boolean)
                )
              )
                .slice(0, 14)
                .map((skillTag, idx) => (
                  <span
                    key={`${skillTag}-${idx}`}
                    className="inline-block px-2.5 py-1 rounded-[5px] border border-slate-700 text-slate-900 font-medium leading-tight bg-white"
                  >
                    {skillTag}
                  </span>
                ))}
            </div>
          ) : (
            <div className="space-y-2 text-[11.4px]">
              {cv.skills.map((s) => (
                <div key={s.id}>
                  <InlineEditable
                    tag="div"
                    editable={editable}
                    value={s.category}
                    onFocusSection={() => onSelectSection?.('skills')}
                    onChange={(v) =>
                      onChangeCv?.((p) => ({
                        ...p,
                        skills: p.skills.map((x) => (x.id === s.id ? { ...x, category: v } : x)),
                      }))
                    }
                    className="font-bold text-slate-900 block"
                  />
                  <InlineEditable
                    tag="div"
                    editable={editable}
                    value={s.items}
                    onFocusSection={() => onSelectSection?.('skills')}
                    onChange={(v) =>
                      onChangeCv?.((p) => ({
                        ...p,
                        skills: p.skills.map((x) => (x.id === s.id ? { ...x, items: v } : x)),
                      }))
                    }
                    className="text-slate-700 leading-snug block"
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      ) : null,

    competencies:
      !isSectionHidden(cv, 'competencies') && (cv.softSkills.trim() || editable) ? (
        <section
          key="competencies"
          onClick={() => onSelectSection?.('competencies')}
          className={`${secBox('competencies')} ${
            !cv.softSkills.trim() ? 'print:hidden opacity-75 hover:opacity-100' : ''
          }`}
        >
          {renderTwoColHeading(
            getSectionHeading(cv, 'competencies', 'Core Competencies'),
            (v) => renameBuiltinTitle('competencies', v),
            'competencies',
            () => hideBuiltin2Col('competencies')
          )}
          <InlineEditable
            tag="p"
            editable={editable}
            placeholder="Click here to add Core Competencies..."
            value={cv.softSkills}
            onFocusSection={() => onSelectSection?.('competencies')}
            onChange={(v) => onChangeCv?.((p) => ({ ...p, softSkills: v }))}
            className="text-[11.2px] text-slate-700 leading-relaxed block"
          />
        </section>
      ) : null,
  };

  const mainNodeMap: Record<string, React.ReactNode> = {
    summary: !isSectionHidden(cv, 'summary') && b.summary.trim() ? (
      <section key="summary" onClick={() => onSelectSection?.('basics')} className={secBox('basics')}>
        {renderTwoColHeading(
          getSectionHeading(cv, 'summary', 'Profile'),
          (v) => renameBuiltinTitle('summary', v),
          'basics',
          () => hideBuiltin2Col('summary')
        )}
        <InlineEditable
          tag="p"
          editable={editable}
          value={b.summary}
          onFocusSection={() => onSelectSection?.('basics')}
          onChange={(v) => onChangeCv?.((p) => ({ ...p, basics: { ...p.basics, summary: v } }))}
          className="text-[11.6px] text-slate-800 leading-relaxed block"
        />
      </section>
    ) : null,

    education: eduNode2Col,

    experience:
      !isSectionHidden(cv, 'experience') && cv.experience.length > 0 ? (
        <section key="experience" onClick={() => onSelectSection?.('experience')} className={secBox('experience')}>
          {renderTwoColHeading(
            getSectionHeading(cv, 'experience', 'Experience'),
            (v) => renameBuiltinTitle('experience', v),
            'experience',
            () => hideBuiltin2Col('experience')
          )}
          <div className="space-y-2.5 text-[11.6px]">
            {cv.experience.map((ex) => (
              <div key={ex.id}>
                <div className="flex justify-between items-baseline gap-2">
                  <div>
                    <InlineEditable
                      editable={editable}
                      value={ex.role}
                      onFocusSection={() => onSelectSection?.('experience')}
                      onChange={(v) =>
                        onChangeCv?.((p) => ({
                          ...p,
                          experience: p.experience.map((x) => (x.id === ex.id ? { ...x, role: v } : x)),
                        }))
                      }
                      className="font-bold text-slate-900"
                    />
                    {ex.company && <span className="italic text-slate-600"> | {ex.company}</span>}
                  </div>
                  <span className="text-[11px] text-slate-500 shrink-0">{ex.period}</span>
                </div>
                <ul className={`${listMarker2} mt-0.5 space-y-0.5 text-slate-800`}>
                  {ex.bullets.map((bl, i) =>
                    !editable && !bl.trim() ? null : (
                      <li key={i}>
                        <InlineEditable
                          tag="div"
                          editable={editable}
                          value={bl}
                          onFocusSection={() => onSelectSection?.('experience')}
                          onChange={(v) =>
                            onChangeCv?.((p) => ({
                              ...p,
                              experience: p.experience.map((x) =>
                                x.id === ex.id
                                  ? { ...x, bullets: x.bullets.map((bItem, bi) => (bi === i ? v : bItem)) }
                                  : x
                              ),
                            }))
                          }
                        />
                      </li>
                    )
                  )}
                </ul>
              </div>
            ))}
          </div>
        </section>
      ) : null,

    projects:
      !isSectionHidden(cv, 'projects') && cv.projects.length > 0 ? (
        <section key="projects" onClick={() => onSelectSection?.('projects')} className={secBox('projects')}>
          {renderTwoColHeading(
            getSectionHeading(cv, 'projects', 'Projects'),
            (v) => renameBuiltinTitle('projects', v),
            'projects',
            () => hideBuiltin2Col('projects')
          )}
          <div className="space-y-2.5 text-[11.6px]">
            {cv.projects.map((p) => (
              <div key={p.id}>
                <div className="flex justify-between items-baseline gap-2">
                  <div>
                    <InlineEditable
                      editable={editable}
                      value={p.title}
                      onFocusSection={() => onSelectSection?.('projects')}
                      onChange={(v) =>
                        onChangeCv?.((prev) => ({
                          ...prev,
                          projects: prev.projects.map((x) => (x.id === p.id ? { ...x, title: v } : x)),
                        }))
                      }
                      className="font-bold text-slate-900"
                    />
                    {p.techStack && (
                      <>
                        <span className="text-slate-400"> | </span>
                        <InlineEditable
                          editable={editable}
                          value={p.techStack}
                          onFocusSection={() => onSelectSection?.('projects')}
                          onChange={(v) =>
                            onChangeCv?.((prev) => ({
                              ...prev,
                              projects: prev.projects.map((x) => (x.id === p.id ? { ...x, techStack: v } : x)),
                            }))
                          }
                          className="italic text-slate-600"
                        />
                      </>
                    )}
                  </div>
                  <div className="text-[11px] space-x-1 shrink-0">
                    {p.liveUrl && (
                      <a href={cleanUrl(p.liveUrl)} target="_blank" rel="noreferrer" style={{ color: accent }} className="underline">
                        Live
                      </a>
                    )}
                    {p.githubUrl && (
                      <a href={cleanUrl(p.githubUrl)} target="_blank" rel="noreferrer" style={{ color: accent }} className="underline">
                        GitHub
                      </a>
                    )}
                  </div>
                </div>
                <ul className="list-disc pl-4 mt-0.5 space-y-0.5 text-slate-800">
                  {p.bullets.map((bl, i) =>
                    !editable && !bl.trim() ? null : (
                      <li key={i}>
                        <InlineEditable
                          tag="div"
                          editable={editable}
                          value={bl}
                          onFocusSection={() => onSelectSection?.('projects')}
                          onChange={(v) =>
                            onChangeCv?.((prev) => ({
                              ...prev,
                              projects: prev.projects.map((x) =>
                                x.id === p.id
                                  ? { ...x, bullets: x.bullets.map((bItem, bi) => (bi === i ? v : bItem)) }
                                  : x
                              ),
                            }))
                          }
                        />
                      </li>
                    )
                  )}
                </ul>
              </div>
            ))}
          </div>
        </section>
      ) : null,

    achievements:
      !isSectionHidden(cv, 'achievements') && cv.achievements.length > 0 ? (
        <section key="achievements" onClick={() => onSelectSection?.('achievements')} className={secBox('achievements')}>
          {renderTwoColHeading(
            getSectionHeading(cv, 'achievements', 'Achievements & Leadership'),
            (v) => renameBuiltinTitle('achievements', v),
            'achievements',
            () => hideBuiltin2Col('achievements')
          )}
          <ul className={`${listMarker2} space-y-1 text-[11.4px] text-slate-800`}>
            {cv.achievements.map((a) => (
              <li key={a.id}>
                <strong>
                  <InlineEditable
                    editable={editable}
                    value={a.title}
                    onFocusSection={() => onSelectSection?.('achievements')}
                    onChange={(v) =>
                      onChangeCv?.((p) => ({
                        ...p,
                        achievements: p.achievements.map((x) => (x.id === a.id ? { ...x, title: v } : x)),
                      }))
                    }
                  />
                  :
                </strong>{' '}
                <InlineEditable
                  editable={editable}
                  value={a.description}
                  onFocusSection={() => onSelectSection?.('achievements')}
                  onChange={(v) =>
                    onChangeCv?.((p) => ({
                      ...p,
                      achievements: p.achievements.map((x) => (x.id === a.id ? { ...x, description: v } : x)),
                    }))
                  }
                />
              </li>
            ))}
          </ul>
        </section>
      ) : null,

    currentFocus:
      !isSectionHidden(cv, 'currentFocus') && (cv.currentFocus.trim() || editable) ? (
        <section
          key="currentFocus"
          onClick={() => onSelectSection?.('currentFocus')}
          className={`${secBox('currentFocus')} ${
            !cv.currentFocus.trim() ? 'print:hidden opacity-75 hover:opacity-100' : ''
          }`}
        >
          {renderTwoColHeading(
            getSectionHeading(cv, 'currentFocus', 'Current Focus'),
            (v) => renameBuiltinTitle('currentFocus', v),
            'currentFocus',
            () => hideBuiltin2Col('currentFocus')
          )}
          <InlineEditable
            tag="p"
            editable={editable}
            placeholder="Click here to add Current Focus..."
            value={cv.currentFocus}
            onFocusSection={() => onSelectSection?.('currentFocus')}
            onChange={(v) => onChangeCv?.((p) => ({ ...p, currentFocus: v }))}
            className="text-[11.4px] text-slate-800 leading-relaxed block"
          />
        </section>
      ) : null,
  };

  for (const cs of cv.customSections || []) {
    if (cs.placement === 'sidebar') {
      sidebarKeys.add(cs.id);
      sidebarNodeMap[cs.id] = renderCustomTwoCol(cs);
    } else {
      mainNodeMap[cs.id] = renderCustomTwoCol(cs);
    }
  }

  const sidebar = (
    <div
      style={fmt.sidebarTintedBg ? { backgroundColor: `${accent}0E` } : undefined}
      className={`${colGap} ${fmt.sidebarTintedBg ? 'p-3.5 rounded-lg border border-slate-200/70 self-start' : ''}`}
    >
      {fmt.sectionOrder.filter((k) => sidebarKeys.has(k)).map((k) => sidebarNodeMap[k])}
    </div>
  );

  const mainCol = (
    <div className={colGap}>
      {fmt.sectionOrder.filter((k) => !sidebarKeys.has(k)).map((k) => mainNodeMap[k])}
    </div>
  );

  const showRightLogo = fmt.headerAlign === 'split-logo' && Boolean(b.logoDataUrl);
  const showLeftAvatar = fmt.headerAlign === 'avatar-left';
  const toTitleCase2Col = (raw: string) => {
    if (!raw) return '';
    if (raw === raw.toUpperCase() && /[A-Z]/.test(raw)) {
      return raw
        .toLowerCase()
        .replace(/\b([a-z])/g, (ch) => ch.toUpperCase())
        .replace(/\b([A-Za-z])\./g, (_, ch) => `${ch.toUpperCase()}.`);
    }
    return raw;
  };
  const displayName2Col =
    fmt.nameCase === 'titlecase' ? toTitleCase2Col(b.fullName || 'Your Full Name') : b.fullName || 'YOUR FULL NAME';
  const initials = (b.fullName || 'CV')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  const renderBadgeIcon = (icon: React.ReactNode) => (
    <span
      style={{ backgroundColor: accent }}
      className="inline-flex items-center justify-center w-[17px] h-[17px] rounded-[4px] text-white shrink-0 mr-1.5"
    >
      {icon}
    </span>
  );

  const isBannerHeader = Boolean(fmt.headerBannerBg);

  return (
    <div id={thumbnail ? undefined : "cv-print-sheet"} className={`bg-white text-slate-900 shadow-2xl mx-auto w-[794px] min-h-[1122px] ${padClass} ${fontClass} ${fontSizeClass} ${lineSpacingClass}`}>
      <div
        onClick={() => onSelectSection?.('basics')}
        style={
          isBannerHeader
            ? { backgroundColor: accent, color: '#FFFFFF' }
            : fmt.headerDivider === false
            ? undefined
            : {
                borderBottomWidth: fmt.ruleThickness === 'thick' ? '2.5px' : '1.2px',
                borderBottomStyle: 'solid',
                borderBottomColor: fmt.headerDivider ? accent : '#CBD5E1',
              }
        }
        className={`${isBannerHeader ? 'px-6 py-4 rounded-lg mb-5' : 'pb-3 mb-5'} ${secBox('basics')} ${
          fmt.headerAlign === 'center'
            ? 'text-center'
            : showLeftAvatar
            ? 'flex items-center gap-5 text-left'
            : 'flex items-center justify-between gap-4 text-left'
        }`}
      >
        {showLeftAvatar && (
          <div className="shrink-0">
            {b.logoDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={b.logoDataUrl}
                alt="Profile"
                className="w-[88px] h-[88px] rounded-full object-cover border border-slate-200 shadow-sm"
              />
            ) : (
              <div
                style={
                  isBannerHeader
                    ? { backgroundColor: 'rgba(255,255,255,0.18)', color: '#FFFFFF', borderColor: 'rgba(255,255,255,0.45)' }
                    : { backgroundColor: `${accent}16`, color: accent, borderColor: `${accent}45` }
                }
                className="w-[88px] h-[88px] rounded-full border-2 flex items-center justify-center text-2xl font-bold tracking-wider select-none"
              >
                {initials || 'CV'}
              </div>
            )}
          </div>
        )}

        <div className="flex-1 min-w-0">
          {showLeftAvatar ? (
            <div className="flex flex-wrap items-baseline gap-x-2.5">
              <InlineEditable
                tag="h1"
                editable={editable}
                value={displayName2Col}
                onFocusSection={() => onSelectSection?.('basics')}
                onChange={(v) => onChangeCv?.((p) => ({ ...p, basics: { ...p.basics, fullName: v } }))}
                className={`text-[27px] font-bold tracking-tight leading-tight ${isBannerHeader ? 'text-white' : 'text-slate-950'}`}
              />
              {b.collegeOrTitle && (
                <InlineEditable
                  tag="span"
                  editable={editable}
                  value={b.collegeOrTitle}
                  onFocusSection={() => onSelectSection?.('basics')}
                  onChange={(v) => onChangeCv?.((p) => ({ ...p, basics: { ...p.basics, collegeOrTitle: v } }))}
                  className={`text-[18px] italic font-normal ${isBannerHeader ? 'text-white/90' : 'text-slate-800'}`}
                />
              )}
            </div>
          ) : (
            <>
              <InlineEditable
                tag="h1"
                editable={editable}
                value={displayName2Col}
                onFocusSection={() => onSelectSection?.('basics')}
                onChange={(v) => onChangeCv?.((p) => ({ ...p, basics: { ...p.basics, fullName: v } }))}
                style={{ color: isBannerHeader ? '#FFFFFF' : accent }}
                className="text-[26px] font-bold tracking-tight leading-tight block"
              />
              {b.collegeOrTitle && (
                <InlineEditable
                  tag="div"
                  editable={editable}
                  value={b.collegeOrTitle}
                  onFocusSection={() => onSelectSection?.('basics')}
                  onChange={(v) => onChangeCv?.((p) => ({ ...p, basics: { ...p.basics, collegeOrTitle: v } }))}
                  className={`text-[12.5px] mt-0.5 block ${isBannerHeader ? 'text-white/90' : 'text-slate-600'}`}
                />
              )}
            </>
          )}

          {fmt.contactStyle === 'badge-icons' ? (
            <div className={`text-[11.2px] mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 ${isBannerHeader ? 'text-white' : 'text-slate-800'}`}>
              {b.location && (
                <span className="inline-flex items-center">
                  {renderBadgeIcon(<MapPin className="w-2.5 h-2.5" />)}
                  <InlineEditable
                    editable={editable}
                    value={b.location}
                    onFocusSection={() => onSelectSection?.('basics')}
                    onChange={(v) => onChangeCv?.((p) => ({ ...p, basics: { ...p.basics, location: v } }))}
                  />
                </span>
              )}
              {b.email && (
                <span className="inline-flex items-center">
                  {renderBadgeIcon(<Mail className="w-2.5 h-2.5" />)}
                  <InlineEditable
                    editable={editable}
                    value={b.email}
                    onFocusSection={() => onSelectSection?.('basics')}
                    onChange={(v) => onChangeCv?.((p) => ({ ...p, basics: { ...p.basics, email: v } }))}
                  />
                </span>
              )}
              {b.phone && (
                <span className="inline-flex items-center">
                  {renderBadgeIcon(<Phone className="w-2.5 h-2.5" />)}
                  <InlineEditable
                    editable={editable}
                    value={b.phone}
                    onFocusSection={() => onSelectSection?.('basics')}
                    onChange={(v) => onChangeCv?.((p) => ({ ...p, basics: { ...p.basics, phone: v } }))}
                  />
                </span>
              )}
              {b.linkedinUrl && (
                <a href={cleanUrl(b.linkedinUrl)} className="inline-flex items-center hover:underline text-slate-800">
                  {renderBadgeIcon(<span className="text-[9.5px] font-black leading-none">in</span>)}
                  <span>{b.linkedinUrl.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}</span>
                </a>
              )}
              {b.githubUrl && (
                <a href={cleanUrl(b.githubUrl)} className="inline-flex items-center hover:underline text-slate-800">
                  {renderBadgeIcon(<Globe className="w-2.5 h-2.5" />)}
                  <span>{b.githubUrl.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}</span>
                </a>
              )}
              {(b.extraLinks || [])
                .filter((l) => l.label.trim() && l.url.trim())
                .map((l) => (
                  <a key={l.id} href={cleanUrl(l.url)} className="inline-flex items-center hover:underline text-slate-800">
                    {renderBadgeIcon(<Globe className="w-2.5 h-2.5" />)}
                    <span>{l.label}</span>
                  </a>
                ))}
            </div>
          ) : (
            <div
              className={`text-[11.2px] mt-1 flex flex-wrap gap-x-2 ${
                isBannerHeader ? 'text-white/95' : 'text-slate-600'
              } ${fmt.headerAlign === 'center' ? 'justify-center' : 'justify-start'}`}
            >
              {b.email && (
                <InlineEditable
                  editable={editable}
                  value={b.email}
                  onFocusSection={() => onSelectSection?.('basics')}
                  onChange={(v) => onChangeCv?.((p) => ({ ...p, basics: { ...p.basics, email: v } }))}
                />
              )}
              {b.phone && (
                <span>
                  •{' '}
                  <InlineEditable
                    editable={editable}
                    value={b.phone}
                    onFocusSection={() => onSelectSection?.('basics')}
                    onChange={(v) => onChangeCv?.((p) => ({ ...p, basics: { ...p.basics, phone: v } }))}
                  />
                </span>
              )}
              {b.githubUrl && (
                <a href={cleanUrl(b.githubUrl)} style={{ color: isBannerHeader ? '#FFFFFF' : accent }} className="underline">
                  • GitHub
                </a>
              )}
              {b.linkedinUrl && (
                <a href={cleanUrl(b.linkedinUrl)} style={{ color: isBannerHeader ? '#FFFFFF' : accent }} className="underline">
                  • LinkedIn
                </a>
              )}
              {(b.extraLinks || [])
                .filter((l) => l.label.trim() && l.url.trim())
                .map((l) => (
                  <a key={l.id} href={cleanUrl(l.url)} style={{ color: isBannerHeader ? '#FFFFFF' : accent }} className="underline">
                    • {l.label}
                  </a>
                ))}
            </div>
          )}
        </div>
        {showRightLogo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={b.logoDataUrl} alt="Logo" className="w-[84px] h-[84px] object-contain shrink-0" />
        )}
      </div>

      <div className={`grid gap-6 ${leftSidebar ? 'grid-cols-[220px_1fr]' : 'grid-cols-[1fr_220px]'}`}>
        {leftSidebar ? (
          <>
            {sidebar}
            {mainCol}
          </>
        ) : (
          <>
            {mainCol}
            {sidebar}
          </>
        )}
      </div>
    </div>
  );
}
