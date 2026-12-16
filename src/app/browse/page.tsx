'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import TemplateCatalog from '@/components/TemplateCatalog';
import { CustomFormatConfig, TemplateId } from '@/types/cv';

export default function BrowseFormats() {
  const [error, setError] = useState('');
  const [initialSearch, setInitialSearch] = useState('');
  useEffect(() => { setInitialSearch(new URLSearchParams(window.location.search).get('q') || ''); }, []);
  function select(selection: { template: TemplateId; format?: CustomFormatConfig; name?: string }) {
    try {
      sessionStorage.setItem('leafcv_pending_format_v1', JSON.stringify(selection));
      window.location.assign('/');
    } catch {
      setError('Unable to save your selection in this browser. Please enable browser storage and try again.');
    }
  }
  return <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900">
    <div className="mx-auto max-w-6xl space-y-5">
      <Link href="/" className="inline-flex text-sm font-semibold text-emerald-700 hover:underline">← Back to LeafCV Studio</Link>
      <div><p className="text-xs font-bold uppercase tracking-widest text-emerald-700">LeafCV format library</p>
        <h1 className="mt-2 text-3xl font-bold">Browse CV &amp; resume formats</h1>
        <p className="mt-2 text-slate-600">Explore, preview and choose a layout. Your existing CV content stays yours.</p></div>
      {error && <p role="alert" className="text-rose-700">{error}</p>}
      <TemplateCatalog initialSearch={initialSearch} onBuiltin={template => select({template})} onSelect={(format, name) => select({ template: 'custom-studio', format, name })} />
    </div>
  </main>;
}
