'use client';

import React, { useEffect, useState } from 'react';
import { CustomFormatConfig } from '@/types/cv';
import { DEFAULT_CUSTOM_FORMAT } from '@/lib/sampleData';
import FormatThumbnail from '@/components/FormatThumbnail';
import { formatMatches } from '@/lib/formatSearch';
import { TemplateId } from '@/types/cv';

// A data-only index can enable reviewed adapters, but cannot add URLs, code, or import permissions.
const CATALOG_BASE = (process.env.NEXT_PUBLIC_CATALOG_BASE || 'https://raw.githubusercontent.com/arjundj24/LeafCV-Template-Catalog/main').replace(/\/$/, '');
type ExtensionId = 'curated' | 'jsonresume' | 'rendercv';
type EnabledSources = Record<ExtensionId, boolean>;
const DEFAULT_SOURCES: EnabledSources = {curated: true, jsonresume: true, rendercv: true};
function readExtensionIndex(value: unknown): EnabledSources {
  if (!value || typeof value !== 'object') throw new Error('Invalid source index');
  const v = value as {schemaVersion?: unknown; extensions?: unknown};
  if (v.schemaVersion !== 1 || !Array.isArray(v.extensions) || v.extensions.length > 20) throw new Error('Invalid source index');
  const allowed: Record<ExtensionId, {kind: string; manifest?: string}> = {
    curated: {kind: 'catalog-v1', manifest: 'catalog.json'},
    jsonresume: {kind: 'jsonresume-v1', manifest: 'jsonresume.json'},
    rendercv: {kind: 'built-in-rendercv-v1'},
  };
  const found: Partial<EnabledSources> = {};
  for (const raw of v.extensions) {
    if (!raw || typeof raw !== 'object') continue;
    const e = raw as Record<string, unknown>;
    if (typeof e.id !== 'string' || !Object.prototype.hasOwnProperty.call(allowed, e.id)) continue;
    const id = e.id as ExtensionId, rule = allowed[id];
    if (id in found || e.kind !== rule.kind || e.manifest !== rule.manifest || typeof e.enabled !== 'boolean') throw new Error('Invalid approved extension');
    found[id] = e.enabled;
  }
  if (Object.keys(found).length !== 3) throw new Error('Incomplete source index');
  return found as EnabledSources;
}
type Preset = 'developer' | 'classic';
type Upstream = { id: string; name: string; description: string; imageUrl: string; sourceUrl: string; importable: boolean };
type JsonPreset = 'json-harvard-classic' | 'json-first-role' | 'json-academic-classic';
const JSON_PRESETS: Record<string, JsonPreset> = {'harvard-classic':'json-harvard-classic', 'first-role':'json-first-role', 'academic-classic':'json-academic-classic'};
type JsonTheme = {id: string; name: string; sourceUrl: string; previewUrl?: string; attribution?: string; licenseUrl?: string; preset?: JsonPreset};
function readJsonCatalog(data: unknown): JsonTheme[] {
  if (!data || typeof data !== 'object') throw new Error('Invalid catalogue');
  const d = data as {schemaVersion?: unknown; source?: unknown; themes?: unknown};
  if (d.schemaVersion !== 1 || d.source !== 'JSON Resume' || !Array.isArray(d.themes) || d.themes.length > 500) throw new Error('Invalid catalogue');
  return d.themes.flatMap((raw: unknown) => {
    if (!raw || typeof raw !== 'object') return [];
    const v = raw as Record<string, unknown>;
    if ( typeof v.id !== 'string' || !/^[a-z0-9-]{1,70}$/.test(v.id) || typeof v.name !== 'string' || !v.name.length || v.name.length > 150) return [];
    const expected = `https://github.com/jsonresume/jsonresume.org/tree/master/packages/themes/jsonresume-theme-${v.id}`;
    if (v.sourceUrl !== expected) return [];
    const item: JsonTheme = {id: v.id, name: v.name, sourceUrl: expected};
    if (Object.prototype.hasOwnProperty.call(JSON_PRESETS, v.id) && v.leafcvPreset === JSON_PRESETS[v.id]) item.preset = JSON_PRESETS[v.id];
    if (v.sourcePreviewUrl === `https://jsonresume.org/img/themes/${v.id}.webp`) { item.previewUrl = v.sourcePreviewUrl as string; item.attribution = 'Original preview from JSON Resume'; item.licenseUrl = 'https://github.com/jsonresume/jsonresume.org/blob/master/LICENSE'; }
    const p = v.preview && typeof v.preview === 'object' ? v.preview as Record<string, unknown> : null;
    if (v.licenseStatus === 'reviewed' && p && typeof p.path === 'string' && /^previews\/[a-z0-9-]+\.(png|jpg|jpeg|webp)$/.test(p.path) && typeof p.attribution === 'string' && p.attribution.length > 0 && p.attribution.length < 500 && typeof p.licenseUrl === 'string' && /^https:\/\//.test(p.licenseUrl)) {
      item.previewUrl = `${CATALOG_BASE}/${p.path}`; item.attribution = p.attribution; item.licenseUrl = p.licenseUrl;
    }
    return [item];
  });
}
type Entry = { id: string; name: string; description: string; tags: string[]; sourceName: string; sourceUrl: string; licenseNote: string; preset: Preset };

function validEntry(value: unknown): value is Entry {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  if (![v.id, v.name, v.description, v.sourceName, v.sourceUrl, v.licenseNote].every(x => typeof x === 'string' && x.length > 0 && x.length < 1000)) return false;
  if (v.preset !== 'developer' && v.preset !== 'classic') return false;
  if (!Array.isArray(v.tags) || v.tags.length > 30 || !v.tags.every(t => typeof t === 'string' && t.length < 100)) return false;
  try { return new URL(v.sourceUrl as string).protocol === 'https:'; } catch { return false; }
}

function formatFor(preset: Preset): CustomFormatConfig {
  return { ...DEFAULT_CUSTOM_FORMAT, layoutColumns: 'single', headerAlign: 'center',
    fontFamily: preset === 'developer' ? 'serif' : 'sans',
    accentColor: preset === 'developer' ? '#111827' : '#004f90', sectionRule: 'thin-line',
    density: preset === 'developer' ? 'compact' : 'balanced', headerDivider: false,
    sectionOrder: ['education', 'experience', 'projects', 'skills', 'summary', 'achievements', 'competencies', 'currentFocus'] };
}

function jsonFormatFor(preset: JsonPreset): CustomFormatConfig {
  const base: CustomFormatConfig = {...DEFAULT_CUSTOM_FORMAT, layoutColumns: 'single', headerAlign: 'left', fontFamily: 'sans', accentColor: '#204d79', sectionRule: 'thin-line', sectionHeadingLayout: 'left-no-rule', headingCase: 'titlecase', density: 'balanced', hideCollegeSubtitle: false, sectionOrder: ['summary','education','projects','experience','skills','achievements','competencies','currentFocus']};
  if (preset === 'json-harvard-classic') return {...base, headerAlign: 'center', fontFamily: 'serif', accentColor: '#111111', sectionHeadingLayout: undefined, sectionRule: 'thin-line', headingCase: 'uppercase', sectionOrder: ['summary','experience','education','projects','skills','achievements','competencies','currentFocus']};
  if (preset === 'json-academic-classic') return {...base, fontFamily: 'serif', sectionHeadingLayout: undefined, sectionRule: 'thin-line', dateGutter: true, nameUsesAccent: true, sectionOrder: ['summary','education','experience','projects','skills','achievements','competencies','currentFocus']};
  return base;
}

export default function TemplateCatalog({ onSelect, onBuiltin, initialSearch = '' }: { onSelect: (format: CustomFormatConfig, name: string) => void; onBuiltin: (template: TemplateId) => void; initialSearch?: string }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [sources, setSources] = useState<EnabledSources | null>(null);
  const [indexFallback, setIndexFallback] = useState(false);
  const [sourceFilter, setSourceFilter] = useState('all');
  const [careerFilter, setCareerFilter] = useState('all');
  const [accessFilter, setAccessFilter] = useState('all');
  const [styleFilter, setStyleFilter] = useState('all');
  const [jsonThemes, setJsonThemes] = useState<JsonTheme[]>([]);
  const [jsonState, setJsonState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [jsonOrigin, setJsonOrigin] = useState<'catalogue' | 'fallback' | null>(null);
  const [visibleCount, setVisibleCount] = useState(24);
  const [search, setSearch] = useState(initialSearch);
  const [searchDraft, setSearchDraft] = useState(initialSearch);
  useEffect(() => { setSearch(initialSearch); setSearchDraft(initialSearch); }, [initialSearch]);
  const [preview, setPreview] = useState<{ title: string; template?: TemplateId; format?: CustomFormatConfig; imageUrl?: string; upstreamId?: string; sourceOnly?: boolean; sourcePreviewSelectable?: boolean } | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [reload, setReload] = useState(0);
  const [selected, setSelected] = useState('');
  const [importing, setImporting] = useState<string | null>(null);
  const [importError, setImportError] = useState('');
  useEffect(() => {
    if (!preview) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setPreview(null); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [preview]);
  const [upstream, setUpstream] = useState<Upstream[]>([]);
  const [sourceState, setSourceState] = useState<'loading' | 'ready' | 'error'>('loading');
  useEffect(() => {
    const controller = new AbortController();
    setSources(null); setIndexFallback(false);
    fetch(`${CATALOG_BASE}/extensions.json`, {cache: 'no-store', signal: controller.signal})
      .then(async r => { if (!r.ok) throw new Error('Index unavailable'); return readExtensionIndex(await r.json()); })
      .then(setSources)
      .catch(() => { if (!controller.signal.aborted) { setIndexFallback(true); setSources({...DEFAULT_SOURCES}); } });
    return () => controller.abort();
  }, [reload]);
  useEffect(() => {
    if (!sources) return;
    if (!sources.curated) { setEntries([]); setState('ready'); return; }
    const controller = new AbortController();
    setState('loading');
    fetch(`${CATALOG_BASE}/catalog.json`, { cache: 'no-store', signal: controller.signal })
      .then(async response => { if (!response.ok) throw new Error('Catalogue unavailable'); return response.json(); })
      .then(data => {
        if (data?.schemaVersion !== 1 || !Array.isArray(data.templates) || data.templates.length > 500) throw new Error('Invalid catalogue');
        setEntries(data.templates.filter(validEntry)); setState('ready');
      })
      .catch(() => { if (!controller.signal.aborted) setState('error'); });
    return () => controller.abort();
  }, [reload, sources]);
  useEffect(() => {
    if (!sources) return;
    if (!sources.rendercv) { setUpstream([]); setSourceState('ready'); return; }
    const controller = new AbortController();
    setSourceState('loading');
    fetch('/api/template-sources/rendercv', { signal: controller.signal })
      .then(async r => { if (!r.ok) throw new Error('Source unavailable'); return r.json(); })
      .then(data => {
        if (!Array.isArray(data.items)) throw new Error('Invalid source response');
        setUpstream(data.items); setSourceState('ready');
      }).catch(() => { if (!controller.signal.aborted) setSourceState('error'); });
    return () => controller.abort();
  }, [reload, sources]);
  useEffect(() => {
    if (!sources) return;
    if (!sources.jsonresume) { setJsonThemes([]); setJsonState('ready'); return; }
    const controller = new AbortController();
    setJsonState('loading'); setJsonOrigin(null);
    fetch(`${CATALOG_BASE}/jsonresume.json`, { cache: 'no-store', signal: controller.signal })
      .then(async r => { if (!r.ok) throw new Error('Catalogue not yet published'); return {items: readJsonCatalog(await r.json()), origin: 'catalogue' as const}; })
      .catch(async () => {
        if (controller.signal.aborted) throw new Error('Cancelled');
        const r = await fetch('/api/template-sources/jsonresume', { signal: controller.signal });
        if (!r.ok) throw new Error('Source unavailable');
        const data = await r.json(); if (!Array.isArray(data.items)) throw new Error('Invalid response'); return {items: data.items as JsonTheme[], origin: 'fallback' as const};
      })
      .then(result => { setJsonThemes(result.items); setJsonOrigin(result.origin); setJsonState('ready'); })
      .catch(() => { if (!controller.signal.aborted) setJsonState('error'); });
    return () => controller.abort();
  }, [reload, sources]);
  useEffect(() => { setVisibleCount(24); }, [search, sourceFilter, careerFilter, accessFilter, styleFilter]);
  async function importSource(item: Upstream) {
    setImportError(''); setImporting(item.id);
    try {
      const res = await fetch('/api/template-sources/rendercv/import', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({id: item.id})});
      const data = await res.json();
      if (!res.ok || !data.detectedFormat) throw new Error(data.error || 'Unable to analyze this format.');
      onSelect(data.detectedFormat as CustomFormatConfig, item.name);
    } catch (err) { setImportError(err instanceof Error ? err.message : 'Unable to analyze this format.'); }
    finally { setImporting(null); }
  }
  const query = search.trim().toLowerCase();
  const builtins: Array<{ id: TemplateId; title: string; description: string; tags: string[] }> = [
    { id: 'campus-emblem', title: 'Campus Logo Format', description: 'A campus-focused layout with a college emblem.', tags: ['college','student','campus','academic','single-column','classic'] },
    { id: 'jakes-ats', title: "Jake’s 1-Page ATS", description: 'A concise, single-column technical resume.', tags: ['software','developer','engineering','student','ats','minimal','single-column','classic'] },
    { id: 'iit-placement', title: 'IIT / NIT Boxed Table', description: 'A structured academic placement format.', tags: ['college','student','campus','academic','placement','single-column'] },
    { id: 'deedy-twocol', title: 'Deedy 2-Column Modern', description: 'A two-column layout with an education and skills sidebar.', tags: ['student','college','software','developer','two-column','modern'] },
    { id: 'awesome-cv', title: 'Awesome-CV Executive', description: 'A modern accent-led professional layout.', tags: ['professional','executive','modern','single-column'] },
    { id: 'custom-studio', title: 'Custom Format Studio', description: 'Design or clone a format of your own.', tags: ['custom','design'] },
  ];
  const upstreamTags: Record<string, string[]> = {
    classic: ['professional','academic','student','college','single-column','classic'],
    sb2nov: ['software','developer','engineering','student','college','ats','classic','single-column'],
    engineeringresumes: ['software','developer','engineering','student','ats','single-column','classic'],
    engineeringclassic: ['engineering','student','college','single-column','classic'],
    harvard: ['academic','college','student','single-column','classic'],
    moderncv: ['professional','modern','single-column'],
  };
  const careerKeywords: Record<string, string[]> = {
    student: ['student','college','campus','graduate','intern','entry','apprentice'],
    technology: ['software','developer','engineering','engineer','technology','tech','programmer'],
    academic: ['academic','research','university','scholar','faculty','phd'],
    healthcare: ['healthcare','medical','nurse','nursing','clinical','physician'],
    business: ['business','executive','management','manager','corporate','finance','leadership'],
    creative: ['creative','designer','design','artist','art-','portfolio','marketing'],
  };
  const inCareer = (fields: string[]) => careerFilter === 'all' || (careerKeywords[careerFilter] || []).some(word => fields.join(' ').toLowerCase().includes(word));
  const styleKeywords: Record<string, string[]> = { 'single': ['single-column','single column','one-column','onepage'], 'two': ['two-column','two column','sidebar','two-col'], minimal: ['minimal','simple','clean'], classic: ['classic','traditional'], modern: ['modern','contemporary'] };
  const inStyle = (fields: string[]) => styleFilter === 'all' || (styleKeywords[styleFilter] || []).some(word => fields.join(' ').toLowerCase().includes(word));
  const builtMatches = builtins.filter(e => (sourceFilter === 'all' || sourceFilter === 'leafcv') && accessFilter !== 'source-only' && inCareer([e.title, e.description, ...e.tags]) && inStyle([e.title, e.description, ...e.tags]) && formatMatches(query, [e.title, e.description, ...e.tags]));
  const upstreamMatches = upstream.filter(e => (sourceFilter === 'all' || sourceFilter === 'rendercv') && (accessFilter === 'all' || (accessFilter === 'selectable' ? e.importable : !e.importable)) && inCareer([e.name, e.description, ...(upstreamTags[e.id] || [])]) && inStyle([e.name, e.description, ...(upstreamTags[e.id] || [])]) && formatMatches(query, [e.name, e.description, 'rendercv', ...(upstreamTags[e.id] || [])]));
  const matches = entries.filter(e => (sourceFilter === 'all' || sourceFilter === 'curated') && accessFilter !== 'source-only' && inCareer([e.name, e.description, ...e.tags]) && inStyle([e.name, e.description, ...e.tags]) && formatMatches(query, [e.name, e.description, e.sourceName, ...e.tags, ...(e.preset === 'developer' ? ['student','college'] : ['student','college','academic'])]));
  const jsonMatches = jsonThemes.filter(e => (sourceFilter === 'all' || sourceFilter === 'jsonresume') && (accessFilter === 'all' || (accessFilter === 'selectable' ? Boolean(e.preset) : !e.preset)) && inCareer([e.id, e.name]) && inStyle([e.id, e.name]) && formatMatches(query, [e.id, e.name, 'JSON Resume']));
  if (!mounted) return <section aria-label="External template catalogue" role="status" className="rounded-2xl border border-emerald-200 bg-white p-5 text-sm text-slate-500">Loading formats…</section>;
  return <section className="rounded-2xl border border-emerald-200 bg-white p-5 space-y-4" aria-label="External template catalogue">
    <div><h3 className="font-bold text-slate-900">Find your format</h3>
      <p className="text-sm text-slate-600">Search built-in and external designs by role, style or experience. External imports are approximations.</p></div>
    <div className="flex flex-wrap gap-2"><form className="flex flex-1 min-w-[220px] gap-2" onSubmit={e => { e.preventDefault(); setSearch(searchDraft); }}><input aria-label="Search CV and resume formats" placeholder="Try college student resume or software engineer" value={searchDraft} onChange={e => setSearchDraft(e.target.value)} className="flex-1 min-w-0 border border-slate-300 rounded-xl p-2 text-sm" />
      <button type="submit" className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white">Search</button></form>
      <button type="button" onClick={() => setReload(n => n + 1)} className="border border-slate-300 rounded-xl px-4 py-2 text-sm">Refresh catalogue</button></div>
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4" aria-label="Format filters">
      <label className="text-xs font-semibold text-slate-700">Source<select aria-label="Filter by source" value={sourceFilter} onChange={e => setSourceFilter(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal"><option value="all">All sources</option><option value="leafcv">LeafCV</option><option value="curated">Curated catalogue</option><option value="rendercv">RenderCV</option><option value="jsonresume">JSON Resume</option></select></label>
      <label className="text-xs font-semibold text-slate-700">Career / audience<select aria-label="Filter by career" value={careerFilter} onChange={e => setCareerFilter(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal"><option value="all">All careers</option><option value="student">Students &amp; entry-level</option><option value="technology">Technology &amp; engineering</option><option value="academic">Academic &amp; research</option><option value="healthcare">Healthcare</option><option value="business">Business &amp; leadership</option><option value="creative">Creative &amp; design</option></select></label>
      <label className="text-xs font-semibold text-slate-700">Style<select aria-label="Filter by style" value={styleFilter} onChange={e => setStyleFilter(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal"><option value="all">All styles</option><option value="single">Single column</option><option value="two">Two column / sidebar</option><option value="minimal">Minimal</option><option value="classic">Classic</option><option value="modern">Modern</option></select></label>
      <label className="text-xs font-semibold text-slate-700">Availability<select aria-label="Filter by availability" value={accessFilter} onChange={e => setAccessFilter(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal"><option value="all">All results</option><option value="selectable">Use in LeafCV</option><option value="source-only">Source only</option></select></label>
    </div>
    {sources && <p role="status" className={`text-xs ${indexFallback ? 'text-amber-700' : 'text-emerald-700'}`}>{indexFallback ? 'Source index unavailable or invalid; using built-in source settings.' : 'Catalogue source index connected.'}</p>}
    <p className="text-xs text-slate-500">Career and style filters use available names and tags; some relevant formats may not be tagged yet.</p>
    {(sourceFilter === 'all' || sourceFilter === 'leafcv') && <>
    <h4 className="font-semibold text-slate-900">LeafCV formats</h4>
    {builtMatches.length === 0 && <p className="text-sm text-slate-500">No matching LeafCV formats.</p>}
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">{builtMatches.map(item => <article key={item.id} className="rounded-xl border border-slate-200 p-4 space-y-2">
      <FormatThumbnail template={item.id} /><h5 className="font-semibold text-slate-900">{item.title}</h5><p className="text-sm text-slate-600">{item.description}</p>
      <div className="flex flex-wrap gap-2"><button type="button" onClick={() => setPreview({ title: item.title, template: item.id })} className="rounded-lg border px-3 py-2 text-sm">View preview</button>
      <button type="button" onClick={() => onBuiltin(item.id)} className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white">Select format</button></div>
    </article>)}</div>
    </>}
    {(sourceFilter === 'all' || sourceFilter === 'curated') && <>
    <h4 className="font-semibold text-slate-900 border-t pt-4">Curated external formats</h4>
    {state === 'loading' && <p role="status" className="text-sm text-slate-500">Loading catalogue…</p>}
    {state === 'error' && <p role="alert" className="text-sm text-rose-700">Catalogue unavailable. Check your connection or try again. Built-in formats still work.</p>}
    {sources && !sources.curated && <p className="text-sm text-slate-500">This source is disabled in the catalogue index.</p>}
    {sources?.curated && state === 'ready' && matches.length === 0 && <p className="text-sm text-slate-500">No matching curated formats found.</p>}
    {state === 'ready' && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{matches.map(item => <article key={item.id} className="rounded-xl border border-slate-200 p-4 space-y-2">
      <FormatThumbnail template="custom-studio" format={formatFor(item.preset)} /><h4 className="font-semibold text-slate-900">{item.name}</h4><p className="text-sm text-slate-600">{item.description}</p>
      <p className="text-xs text-slate-500">{item.tags.join(' · ')}</p>
      <p className="text-xs text-slate-600">Source: <a className="text-emerald-700 underline" href={item.sourceUrl} target="_blank" rel="noopener noreferrer">{item.sourceName}</a></p>
      <p className="text-xs text-slate-500">{item.licenseNote}</p>
      <button type="button" className="rounded-lg border px-3 py-2 text-sm mr-2" onClick={() => setPreview({title: item.name, template: 'custom-studio', format: formatFor(item.preset)})}>View preview</button><button type="button" className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white" onClick={() => { onSelect(formatFor(item.preset), item.name); setSelected(item.id); }}>{selected === item.id ? 'Applied' : 'Use this format'}</button>
    </article>)}</div>}
    </>}
    {(sourceFilter === 'all' || sourceFilter === 'rendercv') && <div className="border-t border-slate-200 pt-4 space-y-3">
      <h4 className="font-semibold text-slate-900">Discover from RenderCV</h4>
      <p className="text-xs text-slate-600">Original example previews from RenderCV. Supported examples are analyzed into approximate LeafCV layouts; personal sample content is not imported.</p>
      {importError && <p role="alert" className="text-sm text-rose-700">{importError}</p>}
      {sourceState === 'loading' && <p role="status" className="text-sm text-slate-500">Checking RenderCV…</p>}
      {sourceState === 'error' && <p role="status" className="text-sm text-amber-700">RenderCV is unavailable right now. Curated formats above are unaffected.</p>}
      {sources && !sources.rendercv && <p className="text-sm text-slate-500">This source is disabled in the catalogue index.</p>}
      {sources?.rendercv && sourceState === 'ready' && upstreamMatches.length === 0 && <p className="text-sm text-slate-500">No RenderCV matches.</p>}
      {sourceState === 'ready' && <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">{upstreamMatches.map(item => <article key={item.id} className="rounded-xl border border-slate-200 p-4 space-y-2">
        {/* Images are loaded from RenderCV's public GitHub repository, not user-provided URLs. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={item.imageUrl} alt={`Original RenderCV preview for ${item.name}`} loading="lazy" referrerPolicy="no-referrer" className="w-full h-56 object-contain bg-slate-100 rounded-lg" />
        <h5 className="font-semibold text-slate-900">{item.name}</h5><p className="text-sm text-slate-600">{item.description}</p>
        {item.importable && <p className="text-xs text-amber-700">{item.id === 'moderncv' ? 'Approximate import: education and experience use a date gutter; other details may differ.' : 'Approximate import: output can differ from the original preview.'}</p>}
        <button type="button" className="rounded-lg border px-3 py-2 text-sm" onClick={() => setPreview({title: item.name, imageUrl: item.imageUrl, upstreamId: item.id})}>View preview</button>
        <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" className="block text-xs underline text-emerald-700">View original preview on GitHub</a>
        {item.importable ? <button type="button" disabled={importing !== null} className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50" onClick={() => importSource(item)}>{importing === item.id ? 'Analyzing source…' : 'Analyze & use format'}</button> : <p className="text-xs text-slate-500">LeafCV import not yet supported.</p>}
      </article>)}</div>}
      <p className="text-xs text-slate-500">Images provided by RenderCV contributors. See <a href="https://github.com/rendercv/rendercv/blob/main/LICENSE" target="_blank" rel="noopener noreferrer" className="underline">source license</a> and <a href="/third-party-notices.txt" target="_blank" rel="noopener noreferrer" className="underline">third-party notices</a>. Individual assets should be reviewed before public release.</p>
    </div>}
    {(sourceFilter === 'all' || sourceFilter === 'jsonresume') && <section className="border-t border-slate-200 pt-4 space-y-3" aria-label="JSON Resume themes">
      <h4 className="font-semibold text-slate-900">Discover from JSON Resume</h4>
      <p className="text-xs text-slate-600">Themes from the JSON Resume open-source repository. Some have independently built LeafCV approximations; other themes are source-only. Source images and assets require rights review before public release.</p>
      {jsonState === 'loading' && <p role="status" className="text-sm text-slate-500">Checking JSON Resume…</p>}
      {jsonState === 'error' && <p role="status" className="text-sm text-amber-700">JSON Resume is unavailable right now. Other sources are unaffected.</p>}
      {sources && !sources.jsonresume && <p className="text-sm text-slate-500">This source is disabled in the catalogue index.</p>}
      {sources?.jsonresume && jsonState === 'ready' && <><p role="status" className="text-xs text-slate-500">{jsonOrigin === 'catalogue' ? 'Loaded from catalogue snapshot.' : 'Catalogue snapshot unavailable; showing live discovery fallback.'}</p><p className="text-xs text-slate-500">{jsonMatches.length} matching themes</p>
        {jsonMatches.length === 0 && <p className="text-sm text-slate-500">No matching JSON Resume themes.</p>}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">{jsonMatches.slice(0, visibleCount).map(item => <article key={item.id} className="rounded-xl border border-slate-200 p-4 space-y-2">
          {item.previewUrl ? <><img src={item.previewUrl} alt={`Source preview of ${item.name}`} loading="lazy" referrerPolicy="no-referrer" onError={e => { e.currentTarget.style.display = 'none'; }} className="w-full h-56 object-contain bg-slate-100 rounded-lg" /><button type="button" onClick={() => setPreview({title: item.name, imageUrl: item.previewUrl, sourceOnly: true, sourcePreviewSelectable: Boolean(item.preset)})} className="rounded-lg border px-3 py-2 text-sm">View preview</button><p className="text-xs text-slate-500">{item.attribution} · <a className="underline" href={item.licenseUrl} target="_blank" rel="noopener noreferrer">License</a></p></> : <div className="rounded-lg bg-slate-100 py-6 text-center text-xs text-slate-500">Source preview unavailable</div>}
          <h5 className="font-semibold text-slate-900">{item.name}</h5><p className="text-sm text-slate-600">JSON Resume community theme</p>
          <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-block text-sm text-emerald-700 underline">View original source ↗</a>
          {item.preset ? <div className="space-y-2"><p className="text-xs text-amber-700">Approximate LeafCV mapping · may differ from the original</p><div className="flex flex-wrap gap-2"><button type="button" className="rounded-lg border px-3 py-2 text-sm" onClick={() => setPreview({title: `${item.name} — LeafCV approximation`, template:'custom-studio', format: jsonFormatFor(item.preset!)})}>View LeafCV version</button><button type="button" className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white" onClick={() => onSelect(jsonFormatFor(item.preset!), `${item.name} — JSON Resume approximation`)}>Use approximate format</button></div></div> : <p className="text-xs text-slate-500">Source only · import not yet supported</p>}
        </article>)}</div>
        {visibleCount < jsonMatches.length && <button type="button" onClick={() => setVisibleCount(n => n + 24)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold">Show more themes</button>}
      </>}
    </section>}
    {preview && <div className="fixed inset-0 z-50 bg-slate-950/70 p-4 flex items-center justify-center" onClick={() => setPreview(null)}>
      <div role="dialog" aria-modal="true" aria-label={`${preview.title} preview`} className="bg-white rounded-2xl p-5 w-full max-w-xl max-h-[90vh] overflow-auto space-y-3" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between gap-3"><h3 className="font-bold">{preview.title}</h3><button type="button" onClick={() => setPreview(null)} className="underline">Close</button></div>
        {preview.imageUrl ? <img src={preview.imageUrl} alt={`Original preview of ${preview.title}`} className="w-full h-auto" referrerPolicy="no-referrer" /> : <FormatThumbnail template={preview.template!} format={preview.format} large />}
        <p className="text-xs text-slate-500">{preview.sourceOnly ? (preview.sourcePreviewSelectable ? 'Original source preview. A separate approximate LeafCV version is available on the card.' : 'Source preview only; this theme cannot yet be applied in LeafCV.') : preview.imageUrl ? 'Original source example; LeafCV will create an approximate layout without importing its personal details.' : 'LeafCV preview with sample content.'}</p>
        {importError && <p role="alert" className="text-sm text-rose-700">{importError}</p>}
        {preview.sourceOnly ? <p className="text-sm text-slate-500">{preview.sourcePreviewSelectable ? 'Close this preview to view or select the approximate LeafCV version.' : 'Source only · import not yet supported.'}</p> : preview.upstreamId ? (() => {
          const item = upstream.find(e => e.id === preview.upstreamId);
          return item?.importable ? <button type="button" disabled={importing !== null} onClick={() => importSource(item)} className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{importing ? 'Analyzing source…' : 'Analyze & use format'}</button> : <p className="text-sm text-slate-500">LeafCV import not yet supported.</p>;
        })() : <button type="button" onClick={() => { if (preview.format) onSelect(preview.format, preview.title); else if (preview.template) onBuiltin(preview.template); }} className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white">Select this format</button>}
      </div>
    </div>}
    <p className="text-xs text-slate-500">Refresh rechecks the catalogue and sources; RenderCV discovery and the JSON Resume fallback may still use a cache of up to one hour. Changes to upstream structure or new import mappings require maintenance.</p>
  </section>;
}
