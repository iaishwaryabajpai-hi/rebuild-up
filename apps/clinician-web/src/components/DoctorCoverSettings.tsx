'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useClinicianAuth } from '../context/ClinicianAuthContext';

export const doctorCoverEndpoint = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1') + '/doctor-profile/cover';
type Cover = { replacementId: string; startsAt: string; endsAt: string };
export type CoverSettings = { cover: Cover | null; candidates: { id:string; name:string }[] };

function localInput(iso?:string) {
  if (!iso) return '';
  const date = new Date(iso);
  return new Date(+date - date.getTimezoneOffset() * 60_000).toISOString().slice(0,16);
}

export default function DoctorCoverSettings() {
  const {authFetch} = useClinicianAuth();
  const fetchRef = useRef(authFetch);
  fetchRef.current = authFetch;
  const [settings, setSettings] = useState<CoverSettings | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchRef.current(doctorCoverEndpoint, {signal:controller.signal, cache:'no-store'}).then(async response => {
      if (!response.ok) throw new Error();
      const result: CoverSettings = await response.json();
      if (!controller.signal.aborted) setSettings(result);
    }).catch(() => { if (!controller.signal.aborted) setError('Could not load cover settings.'); });
    return () => controller.abort();
  }, [attempt]);

  async function update(method: 'PUT' | 'DELETE', body?: Cover) {
    setError(''); setNotice(''); setBusy(true);
    try {
      const response = await authFetch(doctorCoverEndpoint, {
        method, ...(body ? {headers:{'Content-Type':'application/json'},body:JSON.stringify(body)} : {}),
      });
      const result = response.status === 204 ? null : await response.json();
      if (!response.ok) throw new Error(typeof result?.message === 'string' ? result.message : 'Check your cover settings.');
      setSettings(current => current ? {...current, cover:result} : null);
      setNotice(method === 'PUT' ? 'Cover window saved.' : 'Cover window removed.');
    } catch (error) { setError((error as Error).message); }
    finally { setBusy(false); }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const starts = new Date(String(data.get('starts')));
    const ends = new Date(String(data.get('ends')));
    if (!Number.isFinite(+starts) || !Number.isFinite(+ends) || ends <= starts) {
      setError('Enter an end time after the start time.');
      return;
    }
    void update('PUT', {replacementId:String(data.get('doctor')),startsAt:starts.toISOString(),endsAt:ends.toISOString()});
  }

  return <section className="wp-panel">
    <h2>Out-of-office cover</h2>
    <p>During the cover window, you can hand off unscheduled Program intakes from the queue.</p>
    {error && <p role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {!settings && (error ? <button onClick={()=>{setError('');setAttempt(value=>value+1);}}>Retry</button> : <p>Loading cover settings…</p>)}
    {settings && !settings.candidates.length && <p>No other verified clinician in your clinic or organization is available.</p>}
    {settings && <form className="wp-message" key={JSON.stringify(settings.cover)} onSubmit={save}>
      <label>Covering clinician <select name="doctor" required defaultValue={settings.cover?.replacementId || ''}>
        <option value="">Select a covering clinician</option>
        {settings.candidates.map(doctor=><option value={doctor.id} key={doctor.id}>{doctor.name}</option>)}
      </select></label>
      <label>Start time <input type="datetime-local" name="starts" required defaultValue={localInput(settings.cover?.startsAt)} /></label>
      <label>End time <input type="datetime-local" name="ends" required defaultValue={localInput(settings.cover?.endsAt)} /></label>
      <p>Times use this device’s time zone.</p>
      <button disabled={busy || !settings.candidates.length}>Save cover window</button>
      {settings.cover && <button type="button" disabled={busy} onClick={()=>void update('DELETE')}>Remove cover window</button>}
    </form>}
  </section>;
}
