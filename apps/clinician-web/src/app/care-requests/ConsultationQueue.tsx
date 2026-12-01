'use client';

import { doctorCoverEndpoint, type CoverSettings } from '../../components/DoctorCoverSettings';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { DelegateTask } from '../../components/NursingTasks';
import { CareOperations } from './CareOperations';
import { useClinicianAuth } from '../../context/ClinicianAuthContext';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';
const displayTime = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata',
});
const planNames: Record<string, string> = { core: 'Core', premium: 'Premium', max: 'Max' };

interface CareRequest {
  patientId: string;
  clinicianId?:string;
  id: string;
  basic: { firstName: string; lastName: string; age: number; phone: string; heightCm: number; weightKg: number; city?: string; pincode?: string; activity?: string; priority?: string; targetWeightKg?: number; previousAttempts?: string };
  plan: string;
  intake: { goals: string; conditions: string; medications: string; allergies: string; otherDetails: string; availability?: string; relevantTests?: string };
  submittedAt: string;
  scheduledAt: string | null;
  callPreferredAt?: string | null;
  preparationDone?: string[];
  callMethod?: 'phone' | 'video' | null;
  callJoinUrl?: string | null;
  dailyRoom?: string | null;
  clinician: { profile: { firstName: string; lastName: string } | null } | null;
}

interface Message {
  id: string;
  text: string;
  mine: boolean;
}

export function ConsultationQueue({ initialRequestId = '', embedded = false }: { initialRequestId?: string; embedded?: boolean }) {
  const { authFetch, user } = useClinicianAuth();
  const fetchRef = useRef(authFetch);
  fetchRef.current = authFetch;
  const canSchedule = user?.role === 'CLINICIAN';
  const canAssign = user?.role === 'MEDICAL_ADMIN';
  const channel = canAssign ? 'care-team' : 'doctor';
  const [cover, setCover] = useState<CoverSettings | null>(null);
  useEffect(() => {
    if (!canSchedule) return;
    const controller = new AbortController();
    fetchRef.current(doctorCoverEndpoint, {signal:controller.signal,cache:'no-store'})
      .then(response => response.ok ? response.json() : null)
      .then(result => { if (!controller.signal.aborted) setCover(result); })
      .catch(() => { if (!controller.signal.aborted) setCover(null); });
    return () => controller.abort();
  }, [canSchedule]);
  const coverWindow = cover?.cover;
  const replacement = coverWindow && Date.parse(coverWindow.startsAt) <= Date.now() && Date.parse(coverWindow.endsAt) > Date.now()
    ? cover?.candidates.find(candidate=>candidate.id===coverWindow.replacementId) : undefined;
  const [doctors, setDoctors] = useState<{ userId: string; user: { profile: { firstName: string; lastName: string } | null } }[]>([]);
  const [doctorId, setDoctorId] = useState('');
  const [requests, setRequests] = useState<CareRequest[] | null>(null);
  const [tab, setTab] = useState('Intake');
  const [queueFilter, setQueueFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [threadReady, setThreadReady] = useState(false);
  const version = useRef(0);
  const [room,setRoom] = useState('');
  const [selectedId, setSelectedId] = useState(initialRequestId);
  const [scheduledAt, setScheduledAt] = useState('');
  const [callMethod, setCallMethod] = useState<'phone' | 'video'>('phone');
  const [callJoinUrl, setCallJoinUrl] = useState('');
  const [manualRoom, setManualRoom] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageText, setMessageText] = useState('');
  const [error, setError] = useState('');
  const [refreshError, setRefreshError] = useState('');
  const [busy, setBusy] = useState(false);
  const selected = requests?.find(({ id }) => id === selectedId);
  const status = (entry: CareRequest) => {
    if (entry.scheduledAt && (!entry.callMethod || (entry.callMethod === 'video' && !entry.dailyRoom && !entry.callJoinUrl))) return 'Joining details needed';
    if (entry.scheduledAt) return 'Scheduled';
    if (entry.callPreferredAt) return 'Call requested';
    return entry.clinician ? 'Awaiting scheduling' : 'Awaiting assignment';
  };
  const visible = requests?.filter(entry =>
    (queueFilter === 'All' || status(entry) === queueFilter) &&
    [entry.basic.firstName, entry.basic.lastName, planNames[entry.plan] || entry.plan].join(' ').toLowerCase().includes(search.trim().toLowerCase()),
  );

  async function requestApi(path: string, method = 'GET', body?: object) {
    const response = await fetchRef.current(`${API_BASE}/care-requests/${path}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    });
    const data = await response.json();
    if (!response.ok) throw new Error(Array.isArray(data.message) ? data.message.join(' ') : data.message || 'Care requests are unavailable.');
    return data;
  }

  useEffect(() => {
    let active = true;
    let loading = false;
    const refresh = async () => {
      if (loading) return;
      loading = true;
      try {
        const readVersion = version.current;
        const next: CareRequest[] = await requestApi('queue');
        if (!active) return;
        setRequests(next);
        const thread: Message[] = (canSchedule || canAssign) && next.some(({ id }) => id === selectedId) ? await requestApi(`${selectedId}/messages?channel=${channel}`) : [];
        if (!active) return;
        if (readVersion === version.current) setMessages(thread);
        setThreadReady(true);
        setRefreshError('');
      } catch (err) {
        if (active) setRefreshError((err as Error).message);
      } finally {
        loading = false;
      }
    };
    void refresh();
    const timer = window.setInterval(refresh, 8000);
    return () => { active = false; window.clearInterval(timer); };
  }, [selectedId, canSchedule, canAssign, channel]);

  useEffect(() => {
    if (!canAssign) return;
    let active = true;
    requestApi('assignable-doctors')
      .then((result) => { if (active) setDoctors(result); })
      .catch((err: Error) => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [canAssign]);

  useEffect(() => {
    if (!selected) return;
    setCallMethod(selected.callMethod || 'phone');
    setManualRoom(Boolean(selected.callJoinUrl && !selected.dailyRoom));
    setCallJoinUrl(selected.dailyRoom ? '' : selected.callJoinUrl || '');
  }, [selected?.id]);

  function selectRequest(id: string) {
    if (id === selectedId) return;
    setRoom('');
    version.current++;
    setThreadReady(false);
    setTab('Intake');
    setSelectedId(id);
    setMessages([]);
    setScheduledAt('');
    const entry = requests?.find(request => request.id === id);
    setCallMethod(entry?.callMethod || 'phone');
    setManualRoom(Boolean(entry?.callJoinUrl && !entry.dailyRoom));
    setCallJoinUrl(entry?.dailyRoom ? '' : entry?.callJoinUrl || '');
    setDoctorId('');
    setMessageText('');
    setError('');
  }

  async function assign(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const updated: CareRequest = await requestApi(`${selectedId}/assign`, 'PUT', { clinicianId: doctorId });
      setRequests((current) => current?.map((item) => item.id === updated.id ? updated : item) ?? null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function schedule(event: FormEvent) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const time = new Date(`${scheduledAt}:00+05:30`).toISOString();
      const updated: CareRequest = await requestApi(`${selectedId}/schedule`, 'PUT', { scheduledAt: time, method: callMethod, ...(callMethod === 'video' && manualRoom ? { joinUrl: callJoinUrl.trim() } : {}) });
      setRequests((current) => current?.map((item) => item.id === updated.id ? updated : item) ?? null);
      setScheduledAt('');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function joinVideo() {
    setError('');
    setBusy(true);
    try {
      const response = await fetchRef.current(`${API_BASE}/care-operations/${selectedId}/video`, { method: 'POST' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'The video room is unavailable.');
      const url = new URL(data.url);
      if (url.protocol !== 'https:' || !url.hostname.endsWith('.daily.co')) throw new Error('Unexpected video provider address.');
      setRoom(url.href);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function send(event: FormEvent) {
    event.preventDefault();
    if (!messageText.trim()) return;
    setError('');
    setBusy(true);
    try {
      const sent: Message = await requestApi(`${selectedId}/messages?channel=${channel}`, 'POST', { text: messageText });
      version.current++;
      setMessages((current) => current.some(({ id }) => id === sent.id) ? current : [...current, sent]);
      setMessageText('');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={'clinical-roster programs-queue' + (embedded ? ' programs-embedded' : '')}>
      {!embedded && <h1>Consultation queue</h1>}
      <div className="roster-layout"><aside className="roster-list"><h2>{canSchedule ? 'Assigned requests' : 'All requests'}</h2>
      <label>Search requests<input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Patient or plan" /></label>
      <label>Status<select value={queueFilter} onChange={event => setQueueFilter(event.target.value)}>
        {['All', 'Awaiting assignment', 'Awaiting scheduling', 'Call requested', 'Joining details needed', 'Scheduled'].map(value => <option key={value}>{value}</option>)}
      </select></label>
      {refreshError && <p role="alert">{refreshError}</p>}
      {!requests && !refreshError && <p role="status">Loading requests…</p>}
      {visible?.length === 0 && <p>{requests?.length ? 'No requests match these filters.' : 'No consultation requests available.'}</p>}
      <ul className="programs-request-list">
        {visible?.map(entry => <li key={entry.id}>
          <button type="button" disabled={busy} aria-pressed={selectedId === entry.id} onClick={() => selectRequest(entry.id)}>
            <strong>{entry.basic.firstName} {entry.basic.lastName}</strong>
            <span>{planNames[entry.plan] || entry.plan} · {status(entry)}</span>
          </button>
        </li>)}
      </ul>
      </aside>
      {!selected && <section className="record-placeholder"><h2>Select a patient</h2><p>{initialRequestId && requests ? 'The linked request could not be found in your queue.' : 'Open a request to review intake, appointment details and messages.'}</p></section>}
      {selected && (
        <article className="programs-detail">
          <h2>{selected.basic.firstName} {selected.basic.lastName}</h2>
          <p>{selected.basic.age} years · {selected.basic.weightKg} kg · {selected.basic.heightCm} cm · {selected.basic.phone}</p>
          <span className="wp-tag">{status(selected)}</span>
          <p>Program: {planNames[selected.plan] || selected.plan} · Requested {displayTime.format(new Date(selected.submittedAt))} IST</p>
          <nav className="record-tabs" aria-label="Patient record">{['Intake','Appointment',canAssign?'Operations':'Documents','Messages'].map(label=><button key={label} type="button" aria-pressed={tab===label} onClick={()=>setTab(label)}>{label}</button>)}</nav>
          {error && <p role="alert">{error}</p>}
          {tab==='Intake' && <>
          {canSchedule && replacement && selected.clinicianId === user?.id && !selected.scheduledAt &&
            <button type="button" disabled={busy} onClick={async () => {
              if (!window.confirm('Transfer this intake to '+replacement.name+'? It will leave your queue.')) return;
              setBusy(true);setError('');
              try {
                await requestApi(selected.id+'/cover-handoff','PUT');
                setRequests(current=>current?.filter(request=>request.id!==selected.id) ?? null);
                setSelectedId('');
              } catch (error) { setError((error as Error).message); }
              finally { setBusy(false); }
            }}>Hand off to {replacement.name}</button>}
          {selected.clinicianId && !selected.scheduledAt && (canSchedule || canAssign) && <details><summary>Reroute intake</summary><form key={selected.id} onSubmit={async event=>{
            event.preventDefault();const data=new FormData(event.currentTarget);setBusy(true);setError('');
            try {
              const updated=await requestApi(selected.id+'/route','PUT',{previousClinicianId:selected.clinicianId,nextClinicianId:data.get('next') || undefined,reason:data.get('reason')});
              setRequests(current=>canSchedule?current?.filter(r=>r.id!==selected.id) ?? null:current?.map(r=>r.id===selected.id?updated:r) ?? null);
              if(canSchedule) setSelectedId('');
            }catch(err){setError((err as Error).message)}finally{setBusy(false)}
          }}>{canAssign && <label>New assignment<select name="next"><option value="">Return to unassigned queue</option>{doctors.filter(d=>d.userId!==selected.clinicianId).map(d=><option key={d.userId} value={d.userId}>{d.user.profile?.firstName} {d.user.profile?.lastName}</option>)}</select></label>}
          <label>Reason<textarea name="reason" required minLength={3} maxLength={500}/></label><button disabled={busy}>Confirm rerouting</button></form></details>}
          <h3>Starting profile</h3>
          <dl>
            {([
              ['city', 'City'], ['pincode', 'PIN code'], ['priority', 'Main priority'],
              ['activity', 'Typical activity'], ['targetWeightKg', 'Target weight (kg)'], ['previousAttempts', 'Previous attempts'],
            ] as const).map(([key, label]) => selected.basic[key] && (
              <div key={key} style={{ marginBottom: 8 }}><dt><strong>{label}</strong></dt><dd style={{ margin: 0 }}>{selected.basic[key]}</dd></div>
            ))}
          </dl>
          <h3>Patient intake</h3>
          <dl style={{ overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' }}>
            {([
              ['goals', 'Goals'], ['conditions', 'Conditions and surgeries'],
              ['medications', 'Medications and supplements'], ['allergies', 'Allergies'],
              ['relevantTests', 'Recent tests'], ['availability', 'Preferred consultation times'], ['otherDetails', 'Additional details'],
            ] as const).map(([key, label]) => <div key={key} style={{ marginBottom: 10 }}><dt><strong>{label}</strong></dt><dd style={{ margin: 0 }}>{selected.intake[key] || 'Patient left this blank'}</dd></div>)}
          </dl>
          </>}
          {tab==='Appointment' && <>
          <h3>Consultation</h3>
          <p>Preparation checklist: {selected.preparationDone?.length ?? 0} of 3 complete</p>
          <p>{selected.scheduledAt ? `${displayTime.format(new Date(selected.scheduledAt))} IST` : 'Awaiting scheduling'}</p>
          {selected.callPreferredAt && !selected.scheduledAt && <p><strong>Patient’s preferred call time</strong> {displayTime.format(new Date(selected.callPreferredAt))} IST</p>}
          {canSchedule && selected.callMethod === 'phone' && selected.basic.phone && <p><a href={'tel:' + selected.basic.phone.replace(/[^+0-9]/g, '')}>Call patient</a></p>}
          {canSchedule && selected.callMethod === 'video' && !selected.dailyRoom && selected.callJoinUrl?.startsWith('https://') && <p><a href={selected.callJoinUrl} target="_blank" rel="noreferrer">Open meeting link</a></p>}
          {canSchedule && selected.patientId && <p><a href={'/workspace/patients/'+encodeURIComponent(selected.patientId)+'/visit'} target="_blank" rel="noreferrer">Open consultation notes in a new tab</a></p>}
          {room && <section><iframe title="Private telehealth consultation" src={room} allow="camera; microphone; fullscreen; display-capture" referrerPolicy="no-referrer" style={{width:"100%",height:"55vh",border:0}}/><button onClick={()=>setRoom('')}>Leave consultation</button></section>}
          {canSchedule && selected.dailyRoom && <DelegateTask key={selected.id} sourceId={selected.id} sourceType="VIDEO"/>}
          {canSchedule && selected.dailyRoom && !room && <button type="button" onClick={joinVideo} disabled={busy}>Join private video call</button>}
          {canAssign && !selected.clinician && (
            doctors.length ? <form onSubmit={assign}>
              <label>Assign a verified doctor{' '}
                <select required value={doctorId} onChange={(event) => setDoctorId(event.target.value)}>
                  <option value="">Choose a doctor</option>
                  {doctors.map(({ userId, user }) => <option key={userId} value={userId}>{user.profile ? `Dr. ${user.profile.firstName} ${user.profile.lastName}` : 'Verified doctor'}</option>)}
                </select>
              </label>{' '}
              <button type="submit" disabled={busy || !doctorId}>Assign doctor</button>
            </form> : <p>No verified doctors are available for assignment.</p>
          )}
          {canSchedule && (
            <>
              <form onSubmit={schedule} style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'end' }}>
                <label>Date and time in India (IST)<br /><input type="datetime-local" value={scheduledAt} onChange={(event) => setScheduledAt(event.target.value)} required /></label>
                <label>Call method<br />
                  <select value={callMethod} onChange={event => setCallMethod(event.target.value === 'video' ? 'video' : 'phone')}>
                    <option value="phone">Phone</option>
                    <option value="video">Video</option>
                  </select>
                </label>
                {callMethod === 'video' && (
                  <label className="text-sm">
                    <input type="checkbox" checked={manualRoom} onChange={event => setManualRoom(event.target.checked)} /> Use an existing meeting link
                  </label>
                )}
                {callMethod === 'video' && manualRoom && <label>Video meeting link<br /><input type="url" maxLength={2048} value={callJoinUrl} onChange={event => setCallJoinUrl(event.target.value)} required /></label>}
                <button type="submit" disabled={busy}>{selected.scheduledAt ? 'Send updated time' : 'Send time to patient'}</button>
              </form>
            </>
          )}
          </>}
          {(tab==='Documents' || tab==='Operations') && <div><p>Files shared by this patient, such as a lab report or prescription.</p><CareOperations key={selected.id} requestId={selected.id} canReviewDocuments={canSchedule} canProcessRefunds={canAssign} /></div>}
          {tab==='Messages' && (canSchedule || canAssign) && (
            <>
              <h3>Messages with {selected.basic.firstName} {selected.basic.lastName}</h3>
              <p>Appears in this patient’s My care → Messages → {canAssign ? 'Care team' : 'Doctor'}.</p>
              {!threadReady ? <p role="status">Loading conversation…</p> : messages.length === 0 && <p>No messages yet.</p>}
              <ul style={{ maxHeight: 280, overflow: 'auto', overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' }} aria-live="polite">
                {messages.map(({ id, mine, text }) => <li key={id}><strong>{mine ? 'You' : selected.basic.firstName}</strong> · {text}</li>)}
              </ul>
              <form onSubmit={send} style={{ display: 'flex', gap: 10 }}>
                <input aria-label={`Message to ${selected.basic.firstName} ${selected.basic.lastName}`} required maxLength={2000} value={messageText} onChange={(event) => setMessageText(event.target.value)} style={{ flex: 1 }} />
                <button type="submit" disabled={busy || !threadReady || !messageText.trim()}>Send</button>
              </form>
            </>
          )}
        </article>
      )}
      </div>
    </section>
  );
}
