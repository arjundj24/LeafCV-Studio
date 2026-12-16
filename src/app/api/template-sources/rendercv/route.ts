import { NextResponse } from 'next/server';

// Fixed, reviewed upstream only: no user-supplied URLs or external code execution.
const UPSTREAM = 'https://api.github.com/repos/rendercv/rendercv/contents/docs/assets/images/examples?ref=main';
export const runtime = 'nodejs';

export async function GET() {
  try {
    const response = await fetch(UPSTREAM, {
      headers: { 'User-Agent': 'LeafCV-Template-Discovery', 'Accept': 'application/vnd.github+json' },
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 3600 },
    });
    if (!response.ok) throw new Error(`Upstream returned ${response.status}`);
    const body: unknown = await response.json();
    if (!Array.isArray(body)) throw new Error('Unexpected upstream response');
    const items = body.slice(0, 100).flatMap((item: unknown) => {
      if (!item || typeof item !== 'object') return [];
      const file = item as Record<string, unknown>;
      if (file.type !== 'file' || typeof file.name !== 'string' || !/^[a-z0-9_-]{1,64}\.png$/i.test(file.name)) return [];
      const slug = file.name.slice(0, -4).toLowerCase();
      const importable = ['classic','ember','engineeringclassic','engineeringresumes','harvard','ink','moderncv','opal','sb2nov'].includes(slug);
      return [{ id: slug, name: `${slug.charAt(0).toUpperCase()}${slug.slice(1)} — RenderCV`,
        imageUrl: `https://raw.githubusercontent.com/rendercv/rendercv/main/docs/assets/images/examples/${encodeURIComponent(file.name)}`,
        sourceUrl: `https://github.com/rendercv/rendercv/blob/main/docs/assets/images/examples/${encodeURIComponent(file.name)}`,
        description: `Resume theme preview from RenderCV: ${slug}.`, importable }];
    });
    return NextResponse.json({ source: 'RenderCV', cacheSeconds: 3600, items });
  } catch {
    return NextResponse.json({ error: 'RenderCV is temporarily unavailable. Please try again later.' }, { status: 503 });
  }
}
