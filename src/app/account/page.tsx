'use client';
import { createBrowserClient } from '@supabase/ssr';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { publicAuthConfig } from '@/lib/supabase/publicConfig';

type Session = {configured:boolean; authenticated:boolean; email?:string|null};
export default function AccountPage() {
  const [session,setSession]=useState<Session|null>(null);
  const [email,setEmail]=useState('');
  const [requestedEmail,setRequestedEmail]=useState('');
  const [code,setCode]=useState('');
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const refreshSequence=useRef(0);
  const refresh=useCallback(async()=>{
    const sequence=++refreshSequence.current;
    try {
      const r=await fetch('/api/account/session',{cache:'no-store'});
      if(!r.ok)throw Error();
      const latest:Session=await r.json();
      if(sequence!==refreshSequence.current)return;
      setSession(latest);
      if(latest.authenticated)setMessage('');
    } catch {if(sequence===refreshSequence.current)setMessage('Unable to check sign-in. Please try again.');}
  },[]);
  useEffect(()=>{
    void refresh();
    if(new URLSearchParams(window.location.search).get('result')==='error')setMessage('Sign-in could not be completed. Please try again.');
    // Cookies may change in another tab; revalidate with the server when this
    // tab becomes active again. Do not trust a browser event as authentication.
    const recheck=()=>{if(document.visibilityState==='visible')void refresh();};
    window.addEventListener('focus',recheck);
    window.addEventListener('pageshow',recheck);
    document.addEventListener('visibilitychange',recheck);
    return ()=>{refreshSequence.current++;window.removeEventListener('focus',recheck);window.removeEventListener('pageshow',recheck);document.removeEventListener('visibilitychange',recheck);};
  },[refresh]);
  const getClient=()=>{const c=publicAuthConfig();return c ? createBrowserClient(c.url,c.key) : null;};
  async function signIn(method:'email'|'google') {
    const client=getClient();if(!client)return;
    setBusy(true);setMessage('');
    try {
      const redirectTo=new URL('/auth/callback',window.location.origin).toString();
      const result=method==='email'
        ? await client.auth.signInWithOtp({email:email.trim(),options:{emailRedirectTo:redirectTo}})
        : await client.auth.signInWithOAuth({provider:'google',options:{redirectTo}});
      if(result.error) setMessage('Could not start sign-in. Check the configuration and try again.');
      else if(method==='email'){setRequestedEmail(email.trim());setCode('');setMessage('If this address can sign in, check your email. Enter the code below if one is provided.');}
    } catch {setMessage('Could not connect to sign-in. Please try again.');}
    finally {setBusy(false);}
  }
  async function verifyCode() {
    const client=getClient();if(!client || !requestedEmail)return;
    setBusy(true);setMessage('');
    try {
      const {error}=await client.auth.verifyOtp({email:requestedEmail,token:code.trim(),type:'email'});
      if(error){setMessage('That code is invalid or expired. Check the newest email or request another code.');return;}
      setCode('');
      await refresh();
    } catch {setMessage('Could not verify the code. Please try again.');}
    finally {setBusy(false);}
  }
  async function signOut(){
    const client=getClient();if(!client)return;setBusy(true);
    try {const {error}=await client.auth.signOut({scope:'local'});if(error)throw error;await refresh();setMessage('Signed out on this device. Your locally saved CV was not deleted.');}
    catch {setMessage('Could not sign out. Please try again.');}finally {setBusy(false);}
  }
  return <main className="min-h-screen bg-slate-50 px-5 py-10"><div className="mx-auto max-w-lg space-y-5 rounded-2xl border bg-white p-7 shadow-sm">
    <Link href="/" className="text-sm text-emerald-700 underline">← Back to LeafCV</Link>
    <h1 className="text-2xl font-bold text-slate-900">CareerLeaf account</h1>
    <p className="text-sm text-slate-600">Sign-in is being prepared for export tracking. Your existing CV remains in this browser; signing in does not upload it.</p>
    {!session ? <p role="status">Checking account settings…</p> : !session.configured ? <div className="space-y-3"><p role="status" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Account sign-in is not configured in this environment yet. These options are a preview and cannot be used until setup is complete.</p><button type="button" disabled className="w-full rounded-xl border px-4 py-3 text-sm font-semibold opacity-50">Continue with Google</button><label htmlFor="preview-email" className="block text-sm font-semibold">Email address</label><input id="preview-email" type="email" disabled placeholder="Sign-in setup required" className="w-full rounded-lg border px-3 py-2 opacity-50" /><button type="button" disabled className="w-full rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white opacity-50">Send sign-in email</button></div> : session.authenticated ? <><p className="text-sm">Signed in{session.email ? ` as ${session.email}` : ''}.</p><button onClick={signOut} disabled={busy} className="rounded-lg border px-4 py-2 text-sm font-semibold">Sign out on this device</button></> : <>
      <button type="button" onClick={()=>void signIn('google')} disabled={busy || process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED !== 'true'} className="w-full rounded-xl border px-4 py-3 text-sm font-semibold disabled:opacity-50">Continue with Google</button>
      {process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED !== 'true' && <p className="text-xs text-slate-500">Google sign-in is not configured yet.</p>}
      <form onSubmit={e=>{e.preventDefault();void signIn('email');}} className="space-y-3"><label htmlFor="account-email" className="block text-sm font-semibold">Email address</label><input id="account-email" type="email" required autoComplete="email" value={email} onChange={e=>{setEmail(e.target.value);setRequestedEmail('');setCode('');}} className="w-full rounded-lg border px-3 py-2" /><button type="submit" disabled={busy} className="w-full rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">Send sign-in email</button></form>
      {requestedEmail && <form onSubmit={e=>{e.preventDefault();void verifyCode();}} className="space-y-3 border-t border-slate-200 pt-4"><label htmlFor="account-code" className="block text-sm font-semibold">Email verification code</label><input id="account-code" type="text" inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9]{4,12}" maxLength={12} value={code} onChange={e=>setCode(e.target.value.replace(/[^0-9]/g,''))} className="w-full rounded-lg border px-3 py-2" /><button type="submit" disabled={busy} className="w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">Verify code and sign in</button><p className="text-xs text-slate-500">Use the newest code sent to this email. Never share it with anyone.</p></form>}
    </>}
    {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
  </div></main>;
}
