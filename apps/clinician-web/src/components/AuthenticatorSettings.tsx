'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useClinicianAuth } from '../context/ClinicianAuthContext';

const endpoint = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1') + '/auth/authenticator';

export default function AuthenticatorSettings() {
  const { authFetch } = useClinicianAuth();
  const fetchRef = useRef(authFetch);
  fetchRef.current = authFetch;
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [pending, setPending] = useState<{ setupKey: string; ticket: string } | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const request = new AbortController();
    fetchRef.current(endpoint, {signal: request.signal, cache:'no-store'}).then(async response => {
      if (!response.ok) throw new Error();
      const result = await response.json();
      if (!request.signal.aborted) setEnabled(result.enabled);
    }).catch(() => { if (!request.signal.aborted) setError('Could not load two-factor sign-in settings.'); });
    return () => request.abort();
  }, [loadAttempt]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setError('');
    try {
      const response = await authFetch(endpoint + (pending ? '/confirm' : '/start'), {
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify(pending ? {ticket:pending.ticket, code:data.get('code')} : {password:data.get('password')}),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(typeof result.message === 'string' ? result.message : 'Check the details and try again.');
      if (pending) {
        setEnabled(true);
        setPending(null);
        setRecoveryCodes(result.recoveryCodes);
      } else {
        form.reset();
        setPending(result);
      }
    } catch (error) { setError((error as Error).message); }
    finally { setBusy(false); }
  }

  return <section className="wp-panel">
    <h2>Two-factor sign-in</h2>
    {error && <p role="alert">{error}</p>}
    {enabled === null && (error ? <button onClick={()=>{setError('');setLoadAttempt(value=>value+1);}}>Retry</button> : <p>Loading…</p>)}
    {enabled && <p>Your authenticator is enabled.</p>}
    {recoveryCodes.length > 0 && <div>
      <h3>One-time recovery codes</h3>
      <p>Save these somewhere secure now. Each code can be used once if you lose access to your authenticator app.</p>
      <ul>{recoveryCodes.map(code=><li key={code}><code>{code}</code></li>)}</ul>
      <button onClick={()=>setRecoveryCodes([])}>I’ve saved my recovery codes</button>
    </div>}
    {enabled === false && <form key={pending ? 'confirm' : 'start'} className="wp-message" onSubmit={save}>
      {pending ? <>
        <p>Add this setup key to your authenticator app as a time-based account, then enter the current six-digit code.</p>
        <p><code>{pending.setupKey}</code></p>
        <label>Six-digit code <input name="code" inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9]{6}" /></label>
        <button disabled={busy}>Enable two-factor sign-in</button>
        <button type="button" disabled={busy} onClick={()=>{setPending(null);setError('');}}>Start over</button>
      </> : <>
        <label>Current password <input name="password" type="password" autoComplete="current-password" required maxLength={200} /></label>
        <button disabled={busy}>Set up authenticator</button>
      </>}
    </form>}
  </section>;
}
