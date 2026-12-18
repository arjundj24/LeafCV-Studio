import { createServerClient } from '@supabase/ssr';
import { NextRequest, NextResponse } from 'next/server';
import { publicAuthConfig } from '@/lib/supabase/publicConfig';
export const dynamic = 'force-dynamic';

/** Session identity is verified with Supabase, not trusted from raw cookies. */
export async function GET(request: NextRequest) {
  const config = publicAuthConfig();
  const response = NextResponse.json({authenticated: false, configured: Boolean(config)}, {headers: {'Cache-Control':'private, no-store'}});
  if (!config) return response;
  const writes: Array<{name:string; value:string; options:Parameters<typeof response.cookies.set>[2]}> = [];
  const supabase = createServerClient(config.url, config.key, {cookies: {
    getAll: () => request.cookies.getAll(),
    setAll: (items) => { items.forEach(({name,value,options}) => writes.push({name,value,options})); },
  }});
  const {data, error} = await supabase.auth.getUser();
  const result = NextResponse.json({configured:true, authenticated:!error && Boolean(data.user), email: !error ? data.user?.email ?? null : null}, {headers:{'Cache-Control':'private, no-store'}});
  writes.forEach(({name,value,options}) => result.cookies.set(name,value,options));
  return result;
}
