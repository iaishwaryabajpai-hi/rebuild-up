'use client';

import { useEffect, useRef, useState } from 'react';
import { useClinicianAuth } from '../context/ClinicianAuthContext';

const endpoint = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1') + '/auth/sessions';
type Session = { id: string; deviceInfo: string | null; createdAt: string; expiresAt: string; current: boolean };
const format = (date: string) => new Date(date).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

export default function ActiveSessions() {
  const { authFetch } = useClinicianAuth();
  const fetchRef = useRef(authFetch);
  fetchRef.current = authFetch;
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetchRef.current(endpoint, { signal: controller.signal, cache: 'no-store' }).then(async response => {
      if (!response.ok) throw new Error('Could not load active sessions.');
      const data: Session[] = await response.json();
      if (!controller.signal.aborted) setSessions(data);
    }).catch(() => {
      if (!controller.signal.aborted) setError('Could not load active sessions.');
    });
    return () => controller.abort();
  }, [revision]);

  async function revoke(session: Session) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const response = await authFetch(endpoint + '/' + session.id + '/revoke', { method: 'POST' });
      if (!response.ok) throw new Error();
      setSessions(current => current?.filter(row => row.id !== session.id) ?? null);
      setNotice('Session signed out.');
    } catch {
      setError('Could not sign out that session. Try again.');
    } finally { setBusy(false); }
  }

  return <section className="wp-panel">
    <h2>Active sessions</h2>
    {error && <p role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {sessions === null && !error && <p>Loading sessions…</p>}
    {sessions?.map(session => <div className="wp-row" key={session.id}>
      <div><strong>{session.current ? 'This session' : session.deviceInfo || 'Other session'}</strong>
        <p>Signed in {format(session.createdAt)} · Expires {format(session.expiresAt)}</p></div>
      {!session.current && <button disabled={busy} onClick={() => void revoke(session)}>Sign out session</button>}
    </div>)}
    <button disabled={busy} onClick={() => { setError(''); setRevision(value => value + 1); }}>Refresh sessions</button>
  </section>;
}
