'use client';

import React, { useEffect, useState } from 'react';
import { CustomFormatConfig } from '@/types/cv';
import { DEFAULT_CUSTOM_FORMAT } from '@/lib/sampleData';

const CATALOG_URL = 'https://raw.githubusercontent.com/arjundj24/LeafCV-Template-Catalog/main/catalog.json';
type Preset = 'developer' | 'classic';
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

export default function TemplateCatalog({ onSelect }: { onSelect: (format: CustomFormatConfig, name: string) => void }) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [search, setSearch] = useState('');
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [reload, setReload] = useState(0);
  const [selected, setSelected] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    setState('loading');
    fetch(CATALOG_URL, { cache: 'no-store', signal: controller.signal })
      .then(async response => { if (!response.ok) throw new Error('Catalogue unavailable'); return response.json(); })
      .then(data => {
        if (data?.schemaVersion !== 1 || !Array.isArray(data.templates) || data.templates.length > 500) throw new Error('Invalid catalogue');
        setEntries(data.templates.filter(validEntry)); setState('ready');
      })
      .catch(() => { if (!controller.signal.aborted) setState('error'); });
    return () => controller.abort();
  }, [reload]);
  const query = search.trim().toLowerCase();
  const matches = entries.filter(e => [e.name, e.description, e.sourceName, ...e.tags].join(' ').toLowerCase().includes(query));
  return <section className="rounded-2xl border border-emerald-200 bg-white p-5 space-y-4" aria-label="External template catalogue">
    <div><h3 className="font-bold text-slate-900">Explore external formats</h3>
      <p className="text-sm text-slate-600">Search reviewed designs inspired by open-source templates. LeafCV applies an approximate editable format, not the original file or personal data.</p></div>
    <div className="flex flex-wrap gap-2"><input aria-label="Search external formats" placeholder="Search formats, e.g. developer or classic" value={search} onChange={e => setSearch(e.target.value)} className="flex-1 min-w-[200px] border border-slate-300 rounded-xl p-2 text-sm" />
      <button type="button" onClick={() => setReload(n => n + 1)} className="border border-slate-300 rounded-xl px-4 py-2 text-sm">Refresh catalogue</button></div>
    {state === 'loading' && <p role="status" className="text-sm text-slate-500">Loading catalogue…</p>}
    {state === 'error' && <p role="alert" className="text-sm text-rose-700">Catalogue unavailable. Check your connection or try again. Built-in formats still work.</p>}
    {state === 'ready' && matches.length === 0 && <p className="text-sm text-slate-500">No matching formats found.</p>}
    {state === 'ready' && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{matches.map(item => <article key={item.id} className="rounded-xl border border-slate-200 p-4 space-y-2">
      <h4 className="font-semibold text-slate-900">{item.name}</h4><p className="text-sm text-slate-600">{item.description}</p>
      <p className="text-xs text-slate-500">{item.tags.join(' · ')}</p>
      <p className="text-xs text-slate-600">Source: <a className="text-emerald-700 underline" href={item.sourceUrl} target="_blank" rel="noopener noreferrer">{item.sourceName}</a></p>
      <p className="text-xs text-slate-500">{item.licenseNote}</p>
      <button type="button" className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white" onClick={() => { onSelect(formatFor(item.preset), item.name); setSelected(item.id); }}>{selected === item.id ? 'Applied' : 'Use this format'}</button>
    </article>)}</div>}
    <p className="text-xs text-slate-500">The catalogue is checked when this page opens. New source designs and broken connectors require review; external changes are not imported automatically.</p>
  </section>;
}
