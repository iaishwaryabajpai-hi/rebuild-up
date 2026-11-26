'use client';

import { FormEvent, Suspense, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Activity, ArrowRight, Lock, UserCheck } from 'lucide-react';
import { SmoothInput } from '../../components/ui/skiper-ui/skiper106';

const googleClient = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
  '397236612778-c0b5tnjv98frbo1tfuuha5vkme3cmq4s.apps.googleusercontent.com';
type GoogleSdk = {
  accounts: { id: {
    initialize: (options: { client_id: string; callback: (response: { credential?: string }) => void; auto_select: boolean }) => void;
    renderButton: (element: HTMLElement, options: Record<string, string | number>) => void;
    disableAutoSelect: () => void;
  } };
};
const input = 'w-full min-w-0 bg-transparent px-4 py-3 text-[15px] text-[#faf8f5] outline-none placeholder:text-[#a1b3a7]';
const wrapper = 'min-w-0 flex-1 max-w-none rounded-none bg-transparent p-0 text-[#b9dcb0] has-[:focus-visible]:outline-none';
const field = 'flex min-h-[58px] items-center rounded-xl border border-[#345043] bg-[#14281c] focus-within:border-[#74ba8c] focus-within:ring-2 focus-within:ring-[#2d6549]';

function sdk() {
  return (window as Window & { google?: GoogleSdk }).google?.accounts.id;
}

function PatientLogin() {
  const params = useSearchParams();
  const requested = params.get('redirect') || '/care';
  const destination = /^\/(care|checkout|orders)(\?|$)/.test(requested) ? requested : '/care';
  const clearing = params.get('clear-saved') === '1';
  const [setup, setSetup] = useState<{ token: string; email: string } | null>(null);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [cleared, setCleared] = useState(false);
  const googleButton = useRef<HTMLDivElement>(null);
  const googleCallback = useRef<(response: { credential?: string }) => void>(() => {});

  async function authenticate(path: string, payload: object) {
    setError('');
    setBusy(true);
    try {
      const response = await fetch(`/api/auth/${path}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) {
        const message = data.message || data.error;
        throw new Error(Array.isArray(message) ? message.join(' ') : message || 'Sign-in failed.');
      }
      if (data.setupRequired && data.setupToken) {
        setSetup({ token: data.setupToken, email: data.email });
        setIdentifier('');
        setPassword('');
        return;
      }
      if (!data.accessToken || !data.user) throw new Error('Your session could not be created.');
      localStorage.setItem('rebuildup_auth_token', data.accessToken);
      localStorage.setItem('rebuildup_user', JSON.stringify(data.user));
      window.location.assign(destination);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  googleCallback.current = ({ credential }) => {
    if (credential) void authenticate('google', { idToken: credential });
  };

  useEffect(() => {
    if (!clearing) return;
    localStorage.removeItem('rebuildup_auth_token');
    localStorage.removeItem('rebuildup_user');
    document.cookie = 'rebuildup_auth_token=; Max-Age=0; Path=/; SameSite=Lax';
    sdk()?.disableAutoSelect();
    const url = new URL(window.location.href);
    url.searchParams.delete('clear-saved');
    window.history.replaceState(null, '', url);
    setCleared(true);
  }, [clearing]);

  const returning = !params.has('redirect');
  useEffect(() => {
    if (returning && !clearing && !cleared && localStorage.getItem('rebuildup_auth_token')) {
      window.location.assign('/care');
    }
  }, [returning, clearing, cleared]);

  useEffect(() => {
    if (setup) return;
    const existing = document.getElementById('google-gsi-client');
    const script = existing || document.createElement('script');
    function render() {
      const google = sdk();
      const button = googleButton.current;
      if (!google || !button) return;
      google.initialize({ client_id: googleClient, callback: response => googleCallback.current(response), auto_select: false });
      button.replaceChildren();
      google.renderButton(button, { type: 'standard', theme: 'filled_black', size: 'large', text: 'continue_with', shape: 'pill', width: Math.min(360, button.clientWidth) });
    }
    const fail = () => setError('Google sign-in could not load. Returning patients can sign in with a password.');
    script.addEventListener('load', render);
    script.addEventListener('error', fail);
    if (sdk()) render();
    else if (!existing && script instanceof HTMLScriptElement) {
      script.id = 'google-gsi-client';
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      document.head.appendChild(script);
    }
    return () => {
      script.removeEventListener('load', render);
      script.removeEventListener('error', fail);
    };
  }, [setup]);

  function submit(event: FormEvent) {
    event.preventDefault();
    const name = identifier.trim();
    if (setup) void authenticate('google/setup', { setupToken: setup.token, username: name, password });
    else void authenticate('login', { ...(name.includes('@') ? { email: name } : { username: name }), password });
  }

  const usernameLabel = setup ? 'Choose a username' : 'Username or email';
  const passwordLabel = setup ? 'Choose a password' : 'Password';
  return (
    <div className="grid min-h-screen place-items-center bg-[#040805] px-4 py-6 text-[#faf8f5] sm:px-8">
      <div className="grid w-full max-w-[1180px] overflow-hidden rounded-[28px] bg-[#102016] p-3 md:grid-cols-[1fr_0.95fr] md:p-5">
        <section className="flex min-w-0 flex-col px-5 py-7 sm:px-10 lg:px-14 lg:py-10">
          <Link href="/" className="mb-10 inline-flex w-fit items-center gap-3 text-sm font-bold tracking-[0.08em] text-[#b9dcb0] md:mb-16">
            <span className="grid h-9 w-9 place-items-center rounded-[11px] bg-[#173c2a] text-white"><Activity size={19} aria-hidden="true" /></span> REBUILD UP
          </Link>
          <h1 className="text-4xl font-semibold tracking-[-0.045em] sm:text-5xl">{setup ? 'Set up your login' : 'Welcome to Rebuild Up'}</h1>
          <p className="mb-6 mt-3 text-[15px] text-[#bdcbbf]">{setup ? `Google verified ${setup.email}. Choose a username and password for future visits.` : 'New here? Start with Google to create your patient account.'}</p>
          {cleared && <p role="status" className="mb-4 text-sm text-[#b9dcb0]">Saved Rebuild Up sign-in cleared from this browser.</p>}
          {error && <p role="alert" className="mb-4 rounded-xl bg-[#402321] p-3 text-sm text-[#ffd4cc]">{error}</p>}
          {!setup && <div className="mb-6">
            <div ref={googleButton} className="flex min-h-10 w-full justify-center" />
            <div className="mt-5 flex items-center gap-3 text-xs text-[#bdcbbf]"><span className="h-px flex-1 bg-[#304638]" /> or sign in with a password <span className="h-px flex-1 bg-[#304638]" /></div>
          </div>}
          <form onSubmit={submit} className="space-y-4">
            <label className="block space-y-1.5 text-sm font-medium">{usernameLabel}
              <span className={field}>
                <UserCheck size={18} aria-hidden="true" className="ml-4 shrink-0 text-[#9ac9a4]" />
                <SmoothInput aria-label={usernameLabel} wrapperClassName={wrapper} className={input} autoComplete="username"
                  required autoCapitalize="none" value={identifier} onChange={event => setIdentifier(event.target.value)} maxLength={setup ? 32 : 254}
                  pattern={setup ? '[A-Za-z0-9_.\\-]{3,32}' : undefined} />
              </span>
            </label>
            {setup && <p className="text-xs text-[#bdcbbf]">Use 3–32 letters, numbers, periods, underscores, or hyphens.</p>}
            <label className="block space-y-1.5 text-sm font-medium">{passwordLabel}
              <span className={field}>
                <Lock size={18} aria-hidden="true" className="ml-4 shrink-0 text-[#9ac9a4]" />
                <SmoothInput aria-label={passwordLabel} wrapperClassName={wrapper} className={input} type="password"
                  autoComplete={setup ? 'new-password' : 'current-password'} minLength={setup ? 8 : undefined} maxLength={setup ? 72 : undefined}
                  required value={password} onChange={event => setPassword(event.target.value)} />
              </span>
            </label>
            <button type="submit" disabled={busy} className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl bg-[#f4f1e7] px-5 font-semibold text-[#162e21] hover:bg-[#dfead8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9ec490] disabled:opacity-50">
              {busy ? 'Please wait…' : setup ? 'Save login and continue' : 'Sign in'} <ArrowRight size={17} aria-hidden="true" />
            </button>
            {setup && <button type="button" disabled={busy} className="text-sm text-[#b9dcb0] underline" onClick={() => { setSetup(null); setIdentifier(''); setPassword(''); setError(''); }}>Back to sign-in</button>}
          </form>
        </section>
        <aside className="relative hidden min-h-[590px] overflow-hidden rounded-bl-[8px] rounded-br-[42px] rounded-tl-[42px] rounded-tr-[8px] bg-[#173323] md:block">
          <Image src="/images/patient-login-editorial.jpg" alt="" fill priority sizes="(min-width: 768px) 48vw, 1px" className="object-cover object-center" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#081810]/95 via-[#081810]/10 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-8 text-white lg:p-11">
            <p className="max-w-[11ch] text-4xl font-semibold leading-[1.03] tracking-[-0.04em] lg:text-5xl">Care that fits your life.</p>
            <Link href="/program" className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/65 px-4 py-2 text-sm font-medium text-white hover:bg-white/15">Explore the program <ArrowRight size={15} aria-hidden="true" /></Link>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return <Suspense fallback={null}><PatientLogin /></Suspense>;
}
