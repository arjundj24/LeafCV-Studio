import { createServerClient } from '@supabase/ssr';
import { NextRequest, NextResponse } from 'next/server';
import { publicAuthConfig } from '@/lib/supabase/publicConfig';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const config = publicAuthConfig();
  const code = request.nextUrl.searchParams.get('code');
  const error = () => NextResponse.redirect(new URL('/account?result=error', request.url), {headers:{'Cache-Control':'private, no-store'}});
  if (!config || !code) return error();
  // Fixed internal destination; never accept an arbitrary redirect from the URL.
  const response = NextResponse.redirect(new URL('/account?result=success', request.url), {headers:{'Cache-Control':'private, no-store'}});
  const supabase = createServerClient(config.url,config.key,{cookies:{
    getAll:()=>request.cookies.getAll(),
    setAll:(items)=>{items.forEach(({name,value,options})=>response.cookies.set(name,value,options));},
  }});
  try {
    const result=await supabase.auth.exchangeCodeForSession(code);
    return result.error ? error() : response;
  } catch { return error(); }
}
