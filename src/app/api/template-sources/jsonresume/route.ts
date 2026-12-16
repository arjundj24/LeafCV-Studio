import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
const UPSTREAM = 'https://api.github.com/repos/jsonresume/jsonresume.org/contents/packages/themes?ref=master';
export async function GET() {
  try {
    const response = await fetch(UPSTREAM, { headers: { 'User-Agent': 'LeafCV-Template-Discovery', Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(8000), next: { revalidate: 3600 } });
    if (!response.ok) throw new Error('Source unavailable');
    const result: unknown = await response.json();
    if (!Array.isArray(result)) throw new Error('Invalid source response');
    const items = result.flatMap((value: unknown) => {
      if (!value || typeof value !== 'object') return [];
      const v = value as Record<string, unknown>;
      if (v.type !== 'dir' || typeof v.name !== 'string' || !/^jsonresume-theme-[a-z0-9-]{1,70}$/.test(v.name)) return [];
      const slug = v.name.substring('jsonresume-theme-'.length);
      return [{ id: slug, name: slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '), sourceUrl: `https://github.com/jsonresume/jsonresume.org/tree/master/packages/themes/${v.name}` }];
    }).slice(0, 500);
    return NextResponse.json({ source: 'JSON Resume', cacheSeconds: 3600, items });
  } catch {
    return NextResponse.json({ error: 'JSON Resume is temporarily unavailable.' }, { status: 503 });
  }
}
