'use client';

import { exportCsv } from '../../../lib/exportCsv';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Activity, ArrowLeft, ArrowUpRight, Bell, BookOpen, CalendarDays, ClipboardList, Folder, HeartPulse, Home, Inbox, Package, Pill, Search, Send, Stethoscope, UserRound, Users } from 'lucide-react';
import { useClinicianAuth } from '../../../context/ClinicianAuthContext';
import { Timeline, Trends, VisitComparison, type Comparison } from './ChartPanels';
import { CareOperations } from '../../care-requests/CareOperations';
import { PatientIntake } from './PatientIntake';
import { TaskWriter, PrescriptionChange, PrescribeMedication } from './ChartActions';
import { CarePlanInitializer, ConstraintWriter, VitalRecorder } from './CarePlanExtras';
import { DelegateTask,NursingWorklist } from '../../../components/NursingTasks';
import { TemplateLibrary } from './TemplateLibrary';
import { VisitTemplates } from './VisitTemplates';
import PatientOverview from './PatientOverview';
import { ConsultationQueue } from '../../care-requests/ConsultationQueue';
import { ProgramOrders } from '../../orders/ProgramOrders';
import './programs.css';
import './workspace.css';
import './patient-overview.css';
import './inbox.css';

const base = '/workspace';
const api = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';
const nav = [
  ['Home', '', Home], ['Patients', '/patients', Users], ['Inbox', '/inbox', Inbox],
  ['Alerts', '/alerts', Bell], ['Programs', '/programs', Package],
  ['Library', '/library', BookOpen], ['Profile', '/profile', UserRound],
] as const;
const tiles = [
  ['Care plan', 'care-plan', ClipboardList], ['Medications', 'medications', Pill],
  ['Labs and reports', 'labs', Activity], ['Monitoring', 'monitoring', HeartPulse],
  ['Home care', 'home-care', CalendarDays], ['Documents', 'documents', Folder],
  ['Messages', 'messages', Inbox],
] as const;

type Patient = { latestWeight?: number | null; id: string; email?: string; status?: string; profile?: { allergiesMed?: string[]; allergiesFood?: string[]; dietType?: string; phone?: string; firstName?: string; lastName?: string; dateOfBirth?: string; heightCm?: number } };
type Alert = { snoozedUntil?:string; acknowledgedAt?:string; resolvedAt?:string; id: string; patientId: string; title?: string; severity?: string; status?: string; description?: string; triggeredAt?: string };
type CareRequestRow = { id: string; patientId: string; plan?: string; scheduledAt?: string | null; callPreferredAt?: string | null; callMethod?: string | null; submittedAt?: string; basic?: { firstName?: string; lastName?: string; phone?: string } };
const clinicZone = 'Asia/Kolkata';
const clinicDay = (date: Date) => date.toLocaleDateString('en-CA', { timeZone: clinicZone });

type Visit = { draft?: {revision: number} | null; id: string; patientId: string; visitType?: string; status?: string; scheduledAt?: string; startedAt?: string; completedAt?: string; meetingLink?: string; notes?: { noteType: string; content?:string }[] };
type ProgramOrder = { id: string; orderNumber?: string; status?: string; createdAt?: string; items?: { title: string }[]; patient?: Patient | null };
type InboxCategory = 'Urgent' | 'Unread' | 'Resolved' | 'All' | 'Alerts' | 'Appointments' | 'Program orders' | 'Messages';
const inboxCategories: InboxCategory[] = ['All','Urgent','Unread','Resolved', 'Alerts', 'Appointments', 'Program orders', 'Messages'];
type Message = { id: string; senderRole: string; content: string; createdAt: string };
type RecordEntry = { goalMetric?:string; recurrence?:string; route?:string; prescriptions?:{id:string;version:number;sigText:string;changeReason?:string;createdAt:string}[]; metric?:string; targetValue?:number; targetUnit?:string; testName?:string; referenceMin?:number; referenceMax?:number; collectedAt?:string; id: string; title?: string; name?: string; drugName?: string; genericName?: string; strength?: string; type?: string; vitalType?: string; value?: string | number; unit?: string; source?: string; recordedAt?: string; measuredAt?: string; status?: string; description?: string; version?: number };
const patientName = (patient?: Patient) => [patient?.profile?.firstName, patient?.profile?.lastName].filter(Boolean).join(' ') || patient?.email || 'Patient';
const time = (value?: string) => value ? new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: clinicZone }) : 'Time unavailable';
const list = <T,>(value: unknown, key: string): T[] => {
  if (Array.isArray(value)) return value;
  if (value && typeof value === 'object' && key in value) {
    const items = (value as Record<string, unknown>)[key];
    if (Array.isArray(items)) return items;
  }
  return [];
};
function Panel({ title, children }: { title: string; children: ReactNode }) {
  return <section className="wp-panel"><h2>{title}</h2>{children}</section>;
}
function Empty({ children }: { children: ReactNode }) {
  return <p className="wp-empty">{children}</p>;
}

const soapFields = ['Subjective', 'Objective', 'Assessment', 'Plan'];
const measures = [
  ['WEIGHT', 'Weight', 'kg'], ['HEIGHT', 'Height', 'cm'], ['WAIST_CIRCUMFERENCE', 'Waist', 'cm'],
  ['BLOOD_PRESSURE_SYSTOLIC', 'Systolic pressure', 'mmHg'], ['BLOOD_PRESSURE_DIASTOLIC', 'Diastolic pressure', 'mmHg'],
  ['HEART_RATE', 'Resting pulse', 'bpm'], ['STEPS', 'Steps', 'steps'],
];
const targetFields = ['Daily calories (kcal)', 'Daily protein (g)', 'Daily steps'];
const careFields = ['Eligibility', 'Program', 'Diet plan', 'Workout plan', ...targetFields, 'Monitoring', 'Follow-up'];
const programOptions = ['Core', 'Premium', 'Max'];
const programFocus: Record<string,string[]> = {
  Core: ['Review nutrition targets', 'Review metabolic labs'],
  Premium: ['Review medication tolerance', 'Coordinate nurse follow-up'],
  Max: ['Review cycle history', 'Coordinate specialist review'],
};
const prompts: Record<string, string[]> = {
  Brief: ['Initial consultation', 'Progress review', 'Follow-up after tests'],
  'Symptoms and tolerance': ['No symptoms reported', 'Nausea', 'Constipation', 'Fatigue', 'Reduced appetite'],
  Measurements: ['Patient-reported readings reviewed', 'Repeat measurement requested'],
  Subjective: ['Discussed treatment goals', 'Reviewed current concerns'],
  Objective: ['Reviewed home readings', 'Reviewed laboratory results'],
  Assessment: ['Follow-up assessment', 'Further evaluation needed'],
  Plan: ['Review results at follow-up', 'Continue monitoring'],
  'Diet plan': ['Meal timing', 'Protein sources', 'Hydration', 'Food preferences'],
  'Workout plan': ['Walking schedule', 'Resistance training', 'Mobility', 'Activity limitations'],
  Monitoring: ['Weight log', 'Symptom diary', 'Home blood pressure log'],
  'Follow-up': ['Arrange follow-up consultation', 'Review lab results'],
  Instructions: ['Log symptoms in the app', 'Contact the care team with questions'],
  'Patient summary': ['We reviewed your progress today.', 'Your care team will review your logs at follow-up.'],
};
const visitSteps = ['Brief', 'Symptoms and tolerance', 'Measurements', 'Notes', 'Care plan', 'Instructions', 'Patient summary'];
function VisitDraft({ storageKey, readings, heightCm, visits, patientId, initialVisit, refreshReadings, onSigned }: { initialVisit?: string; refreshReadings:()=>void; heightCm?: number; storageKey: string; readings: RecordEntry[]; visits: Visit[]; patientId: string; onSigned: () => void }) {
  const { authFetch, user } = useClinicianAuth();
  const [revision, setRevision] = useState(0);
  const [visitId, setVisitId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    try { setDraft(JSON.parse(sessionStorage.getItem(storageKey) || '{}')); }
    catch { setDraft({}); }
  }, [storageKey]);
  const [conflict, setConflict] = useState(false);
  async function loadVisit(chosen: string, useServer = false, newlyCreated = false) {
    if (!chosen) return;
    setBusy(true);
    setError('');
    try {
      const response = await authFetch(api + '/visits/' + encodeURIComponent(chosen) + '/draft');
      if (!response.ok) throw new Error('Could not load the visit draft.');
      const data = await response.json();
      const key = storageKey + chosen;
      const cached = sessionStorage.getItem(key);
      const localRevision = Number(sessionStorage.getItem(key + ':revision') || 0);
      const restore = !!cached && !useServer;
      const carryBrief = !visitId && !cached && (!data.revision || newlyCreated) && !useServer && Object.keys(draft).length > 0;
      const fields = restore ? JSON.parse(cached!) : carryBrief ? {...data.fields, ...draft} : data.fields;
      setDraft(fields);
      setRevision(restore ? localRevision : data.revision);
      setConflict(restore && localRevision !== data.revision);
      setSaved(restore || (carryBrief && Object.keys(fields).length > 0));
      setVisitId(chosen);
      if (useServer) {
        sessionStorage.removeItem(key);
        sessionStorage.removeItem(key + ':revision');
      } else if (carryBrief && Object.keys(fields).length) {
        sessionStorage.setItem(key, JSON.stringify(fields));
        sessionStorage.setItem(key + ':revision', String(data.revision));
        sessionStorage.removeItem(storageKey);
      }
    return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open the visit.');
      return false;
    } finally { setBusy(false); }
  }
  const [templates, setTemplates] = useState<{id:string; name:string}[]>([]);
  const [creating, setCreating] = useState(false);
  const [templateId, setTemplateId] = useState('');
  const opened = useRef('');
  useEffect(() => {
    if (!initialVisit || opened.current === initialVisit) return;
    const requested = visits.find(v => v.id === initialVisit);
    if (!requested) return;
    opened.current = initialVisit;
    if (['SCHEDULED', 'IN_PROGRESS'].includes(requested.status || '')) void loadVisit(requested.id);
  }, [initialVisit, visits]);
  async function chooseTemplate() {
    setBusy(true);
    setError('');
    try {
      const response = await authFetch(api + '/visits/templates?formType=VISIT');
      if (!response.ok) throw new Error('Could not load consultation templates.');
      const rows = (await response.json()) as {id:string; name:string; status:string}[];
      setTemplates(rows.filter(row => row.status === 'ACTIVE'));
      setCreating(true);
    } catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }
  async function startConsultation() {
    setBusy(true);
    setError('');
    const key = storageKey + ':start:' + templateId;
    try {
      const requestId = sessionStorage.getItem(key) || crypto.randomUUID();
      sessionStorage.setItem(key, requestId);
      const response = await authFetch(api + '/visits/start', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patientId, templateId, idempotencyKey: requestId }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Could not start consultation.');
      if (!await loadVisit(result.id, false, true)) return;
      sessionStorage.removeItem(key);
      setCreating(false);
      refreshReadings();
    } catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }
  const heading = visitSteps[step];
  const noteFields = draft.Notes ? ['Notes', ...soapFields] : soapFields;
  const reviewFields = visitSteps.flatMap(field => field === 'Notes' ? noteFields : field === 'Care plan' ? careFields : [field]);
  const measurements = measures.map(([type, label, unit]) => {
    const latest = readings.filter(r => r.type === type && r.unit?.toLowerCase() === unit.toLowerCase() && r.value != null)
      .sort((a,b) => (b.measuredAt || '').localeCompare(a.measuredAt || ''))[0];
    const previous = latest?.value ?? (type === 'HEIGHT' ? heightCm : undefined);
    const value = draft[type] ?? String(previous ?? '');
    const source = draft[type] !== undefined ? 'Visit entry' : latest ? (latest.source || 'Chart') + ' · ' + time(latest.measuredAt) : previous ? 'Patient profile' : '';
    return {type, label, unit, value, source};
  });
  function reviewValue(field: string) {
    if (field !== 'Measurements') return draft[field];
    return [...measurements.filter(m => m.value).map(m => m.label + ': ' + m.value + ' ' + m.unit + ' (' + m.source + ')'), draft.Measurements].filter(Boolean).join('\n');
  }
  function editField(field: string, value: string) {
    const next = { ...draft, [field]: value };
    if (field === 'Eligibility' && value !== 'Eligible') delete next.Program;
    setDraft(next);
    sessionStorage.setItem(storageKey + visitId, JSON.stringify(next));
    sessionStorage.setItem(storageKey + visitId + ':revision', String(revision));
    setSaved(true);
  }
  return <Panel title={heading || 'Review consultation draft'}>
    {user?.role === 'CLINICIAN' && !visitId && <div className="wp-actions">
      {!creating ? <button disabled={busy} onClick={chooseTemplate}>New consultation</button> : <>
        <label>Consultation template <select value={templateId} disabled={busy} onChange={e => setTemplateId(e.target.value)}>
          <option value="">Choose a published template</option>
          {templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
        {!templates.length && <span>No published visit templates are available.</span>}
        <button disabled={busy || !templateId} onClick={startConsultation}>Start consultation</button>
        <button disabled={busy} onClick={() => setCreating(false)}>Cancel</button></>}
    </div>}
    {user?.role === 'CLINICIAN' && <div className="wp-actions">        <label htmlFor="sign-visit">Consultation record</label>
        <select id="sign-visit" required value={visitId} disabled={busy} onChange={event => void loadVisit(event.target.value)}>
          <option value="">Select an active or scheduled visit</option>
          {visits.filter(v => ['SCHEDULED','IN_PROGRESS'].includes(v.status || '') && !v.notes?.some(n => n.noteType === 'INJECTION_DISPATCH')).map(v => <option value={v.id} key={v.id}>{time(v.scheduledAt || v.startedAt)} · {v.status} · {v.id.slice(-6)}</option>)}
        </select>
      <button disabled={!visitId || busy || conflict} onClick={async () => {
        setBusy(true); setError('');
        try {
          const response = await authFetch(api + '/visits/' + visitId + '/draft', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ revision, fields: draft }) });
          const result = await response.json();
          if (response.status === 409) setConflict(true);
          if (!response.ok) throw new Error(result.message || 'Draft save failed.');
          sessionStorage.removeItem(storageKey + visitId);
          sessionStorage.removeItem(storageKey + visitId + ':revision');
          setRevision(result.revision); setSaved(false);
        } catch (err) { setError(String(err)); } finally { setBusy(false); }
      }}>Save to visit</button></div>}
    <div className="wp-actions" aria-label="Visit sections">{[...visitSteps,'Review'].map((name,index)=><button key={name} disabled={busy} aria-pressed={index===step} onClick={()=>setStep(index)}>{name}</button>)}</div>
    {error && <p role="alert">{error}</p>}
    <p className="wp-empty" aria-live="polite">{saved ? 'Draft saved for this browser session.' : revision ? 'Draft saved to visit.' : 'Choose a visit to save or resume across devices.'}</p>
    {conflict && <div role="alert"><p>A newer draft was saved in another session. Copy any local edits you want to keep before loading it.</p>
      <button disabled={busy} onClick={() => void loadVisit(visitId, true)}>Replace local draft with latest saved version</button></div>}
    {heading === 'Brief' && !busy && <VisitTemplates insert={outline=>{
      const next=[draft.Brief,outline].filter(Boolean).join('\n\n');
      if(next.length>8000){setError('This outline exceeds the visit brief limit. Select the relevant prompts.');return}
      editField('Brief',next);
    }}/>}
    {heading === 'Notes' && <button type="button" disabled={busy} onClick={()=>{
      const next={...draft};
      for(const [field,prompt] of Object.entries({Subjective:'Patient concerns and tolerance:',Objective:'Measurements and findings:',Assessment:'Clinical impression:',Plan:'Agreed actions and follow-up:'})) {
        if(!next[field]?.trim()) next[field]=prompt;
      }
      setDraft(next);sessionStorage.setItem(storageKey+visitId,JSON.stringify(next));sessionStorage.setItem(storageKey+visitId+':revision',String(revision));setSaved(true);
    }}>Insert SOAP outline</button>}
    {heading === 'Measurements' && <button type="button" onClick={refreshReadings}>Refresh chart readings</button>}
    {heading === 'Measurements' && <div className="visit-measures">{measurements.map(m =>
      <label key={m.type}>{m.label} ({m.unit})
        <input type="number" min="0" step="any" disabled={busy} value={m.value} onChange={e => editField(m.type, e.target.value)} />
        <small>{m.source || 'No previous reading'}</small>
      </label>)}</div>}
    {heading ? (heading === 'Notes' ? noteFields : heading === 'Care plan' ? careFields : [heading]).map(field =>
      <div className="wp-message" key={field}>
        <label htmlFor={'visit-' + field}>{field === 'Notes' ? 'Existing consultation notes' : field}</label>
        {field === 'Eligibility' || field === 'Program' ? <select id={'visit-' + field} value={draft[field] || ''} disabled={busy || (field === 'Program' && draft.Eligibility !== 'Eligible')} onChange={e => editField(field,e.target.value)}>
          <option value="">Select {field.toLowerCase()}</option>
          {(field === 'Eligibility' ? ['Eligible','Deferred','Ineligible'] : programOptions).map(v => <option key={v}>{v}</option>)}
        </select> : targetFields.includes(field) ? <input type="number" min="1" step="1" id={'visit-' + field} disabled={busy} value={draft[field] || ''} onChange={e => editField(field,e.target.value)} /> : <>
        <div className="wp-actions">{[...(prompts[field] || []), ...(field === 'Monitoring' ? programFocus[draft.Program] || [] : [])].map(option => <button type="button" key={option} disabled={busy || draft[field]?.split('\n').includes(option)} onClick={() => editField(field,[draft[field],option].filter(Boolean).join('\n'))}>{option}</button>)}</div>
        <textarea id={'visit-' + field} disabled={busy} maxLength={8000} rows={heading === 'Notes' ? 3 : 5}
          value={draft[field] || ''} onChange={event => editField(field, event.target.value)} /></>}
      </div>) : <>
      {reviewFields.map(label => <div className="wp-row" key={label}><strong>{label}</strong><p style={{whiteSpace:'pre-wrap'}}>{reviewValue(label) || 'No entries'}</p></div>)}
      {user?.role === 'CLINICIAN' && <form className="wp-message" onSubmit={async event => {
        event.preventDefault();
        setBusy(true);
        setError('');
        try {
          const response = await authFetch(api + '/visits/' + encodeURIComponent(visitId) + '/sign', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ revision, patientId, notes: reviewFields.filter(field => reviewValue(field)?.trim()).map(field => field + '\n' + reviewValue(field)).join('\n\n'), summary: draft['Patient summary'], care: Object.fromEntries(careFields.map(f => [f, draft[f] || ''])), vitals: Object.fromEntries(measurements.filter(m => draft[m.type]?.trim()).map(m => [m.type, Number(m.value)])) }),
          });
          if (response.status === 409) setConflict(true);
          if (!response.ok) throw new Error((await response.json()).message || 'Signing failed.');
          sessionStorage.removeItem(storageKey + visitId + ':revision');
          sessionStorage.removeItem(storageKey + visitId);
          sessionStorage.removeItem(storageKey);
          onSigned();
        } catch (err) { setError(err instanceof Error ? err.message : 'Check visit status before retrying.'); }
        finally { setBusy(false); }
      }}>

        <button disabled={busy || conflict || !visitId || !draft['Patient summary']?.trim() || (draft.Eligibility === 'Eligible' && !draft.Program)}>Sign visit and send patient summary</button>
        {error && <p role="alert">{error}</p>}
      </form>}
    </>}
    {visits.flatMap(visit => (visit.notes || []).filter(note => note.noteType === 'SIGNED_CONSULTATION').map((note, index) =>
      <details key={visit.id + ':' + index} open={initialVisit === visit.id || undefined}><summary>Signed consultation · {time(visit.scheduledAt || visit.startedAt)}</summary>
        <p style={{ whiteSpace: 'pre-wrap' }}>{note.content}</p></details>))}
    <div className="wp-actions" style={{ marginTop: 16 }}>
      {step > 0 && <button onClick={() => setStep(step - 1)}>Previous step</button>}
      {heading && <button className="wp-primary" onClick={() => setStep(step + 1)}>{step === visitSteps.length - 1 ? 'Review draft' : 'Next'}</button>}
    </div>
  </Panel>;
}

export default function Workspace({ params }: { params: { path?: string[] } }) {
  const [section = '', id, tab, selectedVisit] = params.path ?? [];
  const { authFetch, user, logout, token } = useClinicianAuth();
  const fetchRef = useRef(authFetch);
  fetchRef.current = authFetch;
  const router = useRouter();
  const queryDialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState('');
  const [quickAction, setQuickAction] = useState('');
  const [searchText, setSearchText] = useState('');
  const [rosterPage, setRosterPage] = useState(0);
  const [viewName, setViewName] = useState('');
  const [views, setViews] = useState<{name:string; query:string; status:string}[]>([]);
  const viewsKey = 'clinician-roster-views:' + user?.id;
  useEffect(() => {
    try { const saved = JSON.parse(localStorage.getItem(viewsKey) || '[]'); setViews(Array.isArray(saved) ? saved.filter(v => typeof v?.name === 'string' && typeof v?.query === 'string' && typeof v?.status === 'string') : []); }
    catch { setViews([]); }
  }, [viewsKey]);
  const [rosterStatus, setRosterStatus] = useState('all');
  const [recipients,setRecipients]=useState<string[]>([]);
  const [batchText,setBatchText]=useState('');
  const scheduleKey=useRef({payload:'',key:''});
  const batchKey=useRef('');
  const [density,setDensity] = useState(false);
  const labKey=useRef({payload:'',key:''});
  const [labOrders,setLabOrders]=useState<{id:string;clinicianId:string;testName:string;clinicalReason:string;sentAt?:string;remoteId?:string}[]>([]);
  const [labSearch,setLabSearch]=useState('');
  const [homeFilter,setHomeFilter] = useState('All');
  const [threads,setThreads]=useState<{isOpen:boolean;readAt?:string;id:string;patientId:string;channel:string;content:string;createdAt:string;senderRole:string}[]>([]);
  const [meals,setMeals] = useState<{id:string;mealType:string;capturedAt:string;items:{name:string}[]}[]>([]);
  const [requestsForPatient,setRequestsForPatient] = useState<{id:string}[]>([]);
  const [filter, setFilter] = useState('All');
  const [patients, setPatients] = useState<Patient[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [careRequests, setCareRequests] = useState<CareRequestRow[]>([]);
  const [queryVisit, setQueryVisit] = useState('');
  const [logistics,setLogistics]=useState<{visits:{id:string;nurseId:string|null;scheduledAt:string;status:string}[];nurses:{id:string;name:string}[];shipments:{id:string;awbNumber?:string;events:{id:string;timestamp:string;tempCelsius:number}[]}[]} | null>(null);
  const [planId,setPlanId]=useState('');
  const [chartMeds,setChartMeds]=useState<RecordEntry[]>([]);
  const [comparison,setComparison] = useState<Comparison[]> ([]);
  const [history,setHistory] = useState<{id:string;days:string[];streak:number}[]>([]);
  const [records, setRecords] = useState<RecordEntry[]>([]);
  const [inboxCategory, setInboxCategory] = useState<InboxCategory>('All');
  const [inboxQuery, setInboxQuery] = useState('');
  const [orders, setOrders] = useState<ProgramOrder[]>([]);
  const lastBubble = useRef<HTMLDivElement>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [message, setMessage] = useState('');
  const [channel, setChannel] = useState<'DOCTOR' | 'NURSE' | 'INTERNAL'>('DOCTOR');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const patient = patients.find(item => item.id === id);
  const chart = section === 'patients' && !!id;
  const title = chart ? tiles.find(item => item[1] === tab)?.[0] || (tab === 'visit' ? 'Consultation' : 'Patient overview') :
    nav.find(item => item[1] === (section ? '/' + section : ''))?.[0] || 'Page unavailable';
  const chartHref = (patientId: string) => base + '/patients/' + encodeURIComponent(patientId);
  const isDoctor = user?.role === 'CLINICIAN' || user?.role === 'MEDICAL_ADMIN';
  const patientAlerts = alerts.filter(alert => alert.patientId === id);
  const patientVisits = visits.filter(visit => visit.patientId === id);
  useEffect(()=>{
    const sp = new URLSearchParams(window.location.search);
    if(section==='inbox' && id) setChannel(sp.get('channel')==='NURSE'?'NURSE':'DOCTOR');
    setQueryVisit(tab === 'visit' ? (sp.get('visit') || '') : '');
  },[section,id,tab]);
  const draftKey = 'workspace-draft:' + user?.id + ':' + id + ':' + channel;

  useEffect(() => {
    const open = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
        queryDialog.current?.showModal();
      }
    };
    window.addEventListener('keydown', open);
    return () => window.removeEventListener('keydown', open);
  }, []);

  useEffect(() => {
    if (section === 'inbox' && id) setMessage(sessionStorage.getItem(draftKey) || '');
  }, [section, id, draftKey]);

  useEffect(() => {
    if (messages.length) lastBubble.current?.scrollIntoView({ block: 'nearest' });
  }, [messages]);

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setLabOrders([]);setLogistics(null);setRecords([]);setPlanId('');
    setRequestsForPatient([]);
    setComparison([]);setHistory([]);
    setMeals([]);
    setMessages([]);
    const encodedId = encodeURIComponent(id || '');
    const requests: Promise<void>[] = [];
    function load<T>(path: string, key: string, setter: (items: T[]) => void, select: (data: unknown) => T[] = data => list<T>(data, key)) {
      requests.push((async () => {
        const response = await fetchRef.current(api + path, { signal: controller.signal });
        if (!response.ok) throw new Error(key);
        const data = await response.json();
        if (!controller.signal.aborted) setter(select(data));
      })());
    }
    if (searchOpen || ['', 'patients', 'inbox', 'alerts'].includes(section)) requests.push((async () => {
      const roster = new Map<string, Patient>();
      let offset = 0;
      do {
        const response = await fetchRef.current(api + '/patients?limit=100&offset=' + offset, { signal: controller.signal });
        if (!response.ok) throw new Error('patients');
        const result = await response.json();
        const rows = list<Patient>(result, 'patients');
        rows.forEach(patient => roster.set(patient.id, patient));
        offset += rows.length;
        if (!rows.length || !Number.isFinite(result.total) || offset >= result.total) break;
      } while (!controller.signal.aborted);
      if (!controller.signal.aborted) setPatients(Array.from(roster.values()));
    })());
    if (section === '' || section === 'alerts' || (section === 'inbox' && !id) || chart) load('/alerts', 'alerts', setAlerts);
    if (section === '' || section === 'patients' || (section === 'inbox' && !id) || chart) load('/visits', 'visits', setVisits);
    if (section === '' && isDoctor) load('/care-requests/queue', 'queue', setCareRequests);
    if ((searchOpen || section === 'inbox' && !id) && isDoctor) load('/checkout/clinician-orders', 'orders', setOrders);
    if (chart && ['labs','documents'].includes(tab || '') && user?.role === 'CLINICIAN') load('/patients/'+encodedId+'/document-requests','requests',setRequestsForPatient);
    if (user?.role==='CLINICIAN') load('/patients/inbox-threads','threads',setThreads);
    if (section === 'library') load('/visits/templates', 'templates', setRecords);
    if (section === 'inbox' && id) load('/patients/' + encodedId + '/messages?channel=' + channel, 'messages', setMessages);
    if(chart && tab==='home-care' && isDoctor) requests.push((async()=>{
      const response=await fetchRef.current(api+'/patients/'+encodedId+'/home-logistics',{signal:controller.signal});
      if(!response.ok) throw new Error('Home logistics unavailable');
      const result=await response.json();if(!controller.signal.aborted)setLogistics(result);
    })());
    if(chart && tab==='labs' && user?.role==='CLINICIAN') load('/patients/'+encodedId+'/lab-orders','orders',setLabOrders);
    if (chart && tab === 'labs' && isDoctor) load('/patients/'+encodedId+'/labs','labs',setRecords);
    if(chart && !tab && isDoctor) load('/patients/'+encodedId+'/visit-comparison','comparison',setComparison,data=>[data as Comparison]);
    if(chart && tab==='care-plan' && isDoctor) load('/patients/'+encodedId+'/task-history','history',setHistory);
    if(chart && !tab && isDoctor)load('/patients/'+encodedId+'/regimen','medications',setChartMeds);
    if (chart && tab === 'medications') load('/patients/' + encodedId + '/regimen', 'medications', setRecords);
    if (chart && tab === 'care-plan') load('/patients/'+encodedId+'/meals','meals',setMeals);
    if (chart && tab === 'care-plan') load('/patients/' + encodedId + '/today', 'care plan', setRecords, data => {
      setPlanId((data as {activeCarePlan?:{id:string}}).activeCarePlan?.id || '');
      const plan = (data as { activeCarePlan?: { currentVersion?: { tasks?: RecordEntry[]; goals?: RecordEntry[]; constraints?: RecordEntry[] } } }).activeCarePlan?.currentVersion;
      return [...(plan?.goals || []), ...(plan?.tasks || []), ...(plan?.constraints || [])];
    });
    if (chart && (!tab || ['monitoring', 'visit'].includes(tab))) load('/patients/' + encodedId + (tab === 'visit' ? '/vitals?latest=true' : '/vitals'), 'vitals', setRecords);
    Promise.allSettled(requests).then(results => {
      if (controller.signal.aborted) return;
      const failed = results.filter(result => result.status === 'rejected');
      if (failed.length) setError('Some records could not be loaded. Check your connection or access and retry.');
      setLoading(false);
    });
    return () => controller.abort();
  }, [token, section, id, tab, channel, chart, reload, searchOpen, isDoctor]);

  useEffect(() => {
    if (section !== 'inbox' || !id || !token) return;
    const controller = new AbortController();
    let active = false;
    const poll = window.setInterval(async () => {
      if (active || document.hidden) return;
      active = true;
      try {
        const response = await fetchRef.current(api + '/patients/' + encodeURIComponent(id) + '/messages?channel=' + channel, { signal: controller.signal, cache: 'no-store' });
        if (response.ok) {
          const rows = list<Message>(await response.json(), 'messages');
          if (!controller.signal.aborted) setMessages(previous => rows.length >= previous.length && rows.at(-1)?.id !== previous.at(-1)?.id ? rows : previous);
        }
      } catch { /* Retry on the next poll. */ }
      finally { active = false; }
    }, 8000);
    return () => { controller.abort(); window.clearInterval(poll); };
  }, [section, id, token, channel]);

  useEffect(()=>{
    if(!token || !chart || tab!=='home-care' || !isDoctor)return;
    const controller=new AbortController();let fetching=false;
    const timer=window.setInterval(async()=>{
      if(document.hidden || fetching)return;
      fetching=true;
      try{
        const r=await fetchRef.current(api+'/patients/'+encodeURIComponent(id)+'/home-logistics',{signal:controller.signal,cache:'no-store'});
        if(!r.ok)throw new Error();
        const data=await r.json();if(!controller.signal.aborted)setLogistics(data);
      }catch{if(!controller.signal.aborted)setError('Live dispatch refresh failed. Check the last recorded time.')}
      finally{fetching=false}
    },30000);
    return ()=>{controller.abort();clearInterval(timer)};
  },[chart,id,tab,isDoctor,token]);

  async function update(path: string, method: string, payload?: object) {
    if (pending) return false;
    setPending(true);
    setError('');
    try {
      const response = await fetchRef.current(api + path, {
        method, headers: { 'Content-Type': 'application/json' }, body: payload ? JSON.stringify(payload) : undefined,
      });
      if (!response.ok) throw new Error();
      setReload(value => value + 1);
      return true;
    } catch {
      setError('The change could not be saved. Please retry.');
      return false;
    } finally {
      setPending(false);
    }
  }

  async function send(event: FormEvent) {
    event.preventDefault();
    if (!id || !message.trim()) return;
    if (await update('/patients/' + encodeURIComponent(id) + '/messages', 'POST', { content: message.trim(), channel })) {
      setMessage('');
      sessionStorage.removeItem(draftKey);
    }
  }

  function alertRows(items: Alert[]) {
    return items.length ? items.map(alert => <article className="wp-row" key={alert.id}>
      <div><Link href={chartHref(alert.patientId)}>{alert.title || 'Clinical alert'}</Link>
        <p>{patientName(patients.find(item => item.id === alert.patientId))} · {time(alert.triggeredAt)}{alert.acknowledgedAt ? ' · Ack ' + time(alert.acknowledgedAt) : ''}{alert.resolvedAt ? ' · Resolved ' + time(alert.resolvedAt) : ''}</p>
        {alert.description && <p>{alert.description}</p>}</div>
      <div className="wp-actions"><span className={'wp-tag ' + (['URGENT', 'CRITICAL'].includes(alert.severity || '') ? 'wp-critical' : '')}>{alert.severity} · {alert.status}</span>
        {user?.role==='CLINICIAN' && ['OPEN','ACKNOWLEDGED','IN_REVIEW'].includes(alert.status || '') && <DelegateTask sourceType="ALERT" sourceId={alert.id}/>}
        {isDoctor && ['OPEN','ACKNOWLEDGED','IN_REVIEW'].includes(alert.status || '') && !['CRITICAL','URGENT'].includes(alert.severity || '') && <button disabled={pending} onClick={() => {
          const reason = window.prompt('Clinical reason for escalating this alert to Urgent');
          if (reason?.trim()) void update('/alerts/' + encodeURIComponent(alert.id) + '/escalate', 'PATCH', { reason: reason.trim() });
        }}>Escalate</button>}
        {isDoctor && alert.status==='OPEN' && !['CRITICAL','URGENT'].includes(alert.severity || '') && (Date.parse(alert.snoozedUntil || '')>Date.now() ? <button disabled={pending} onClick={()=>void update('/alerts/'+alert.id+'/snooze','PATCH',{hours:0})}>Resume · {time(alert.snoozedUntil)}</button> : [1,4].map(hours=><button key={hours} disabled={pending} onClick={()=>void update('/alerts/'+alert.id+'/snooze','PATCH',{hours})}>Snooze {hours}h</button>))}
        {isDoctor && alert.status === 'OPEN' && <button disabled={pending} onClick={() => void update('/alerts/' + encodeURIComponent(alert.id) + '/acknowledge', 'PATCH')}>Acknowledge</button>}
        {isDoctor && alert.status === 'ACKNOWLEDGED' && <button disabled={pending} onClick={() => {
          const notes = window.prompt('Resolution note for the clinical audit record');
          if (notes?.trim()) void update('/alerts/' + encodeURIComponent(alert.id) + '/resolve', 'PATCH', { resolutionNotes: notes.trim() });
        }}>Resolve</button>}</div>
    </article>) : <Empty>{loading ? 'Loading alerts…' : 'No alerts in this view.'}</Empty>;
  }

  function visitHref(visit: Visit) {
    return chartHref(visit.patientId) + (visit.notes?.some(note => note.noteType === 'INJECTION_DISPATCH')
      ? '/home-care' : '/visit/' + encodeURIComponent(visit.id));
  }
  function visitRows(items: Visit[], empty = 'No visits in this view.') {
    return items.length ? items.map(visit => <article className="wp-row" key={visit.id}>
      <div><Link href={chartHref(visit.patientId)}>{patientName(patients.find(item => item.id === visit.patientId))}</Link>
        <p>{time(visit.scheduledAt || visit.startedAt)} · {visit.visitType?.replaceAll('_', ' ')} · {visit.status}</p></div>
      {visit.meetingLink && /^https:\/\//i.test(visit.meetingLink) && <a href={visit.meetingLink} target="_blank" rel="noreferrer">Join consultation</a>}
      {isDoctor && <Link href={visitHref(visit)}>{visit.notes?.some(n=>n.noteType==='INJECTION_DISPATCH') ? 'Open home visit' : 'Open visit'} <ArrowUpRight size={15} /></Link>}
    </article>) : <Empty>{loading ? 'Loading schedule…' : empty}</Empty>;
  }

  const inboxItems = [
    ...alerts.map(alert => ({ key: 'alert-' + alert.id, category: 'Alerts', title: alert.title || 'Clinical alert', detail: patientName(patients.find(item => item.id === alert.patientId)), status: [alert.severity, alert.status].filter(Boolean).join(' · '), date: alert.triggeredAt, href: chartHref(alert.patientId), Icon: Bell })),
    ...visits.filter(visit => visit.status === 'SCHEDULED').map(visit => ({ key: 'visit-' + visit.id, category: 'Appointments', title: 'Scheduled visit', detail: patientName(patients.find(item => item.id === visit.patientId)), status: visit.status, date: visit.scheduledAt || visit.startedAt, href: visitHref(visit), Icon: CalendarDays })),
    ...orders.map(order => ({ key: 'order-' + order.id, category: 'Program orders', title: order.orderNumber ? 'Order ' + order.orderNumber : 'Program order', detail: [order.patient && patientName(order.patient), order.items?.map(item => item.title).join(', ')].filter(Boolean).join(' · '), status: order.status, date: order.createdAt, href: base + '/programs/orders/' + encodeURIComponent(order.id), Icon: Package })),
    ...threads.map(t=>({key:t.id,category:'Messages',title:patientName(patients.find(p=>p.id===t.patientId)),detail:t.content,status:!t.isOpen?'Resolved':t.senderRole==='PATIENT'?t.readAt?'Awaiting reply':'Unread':'Replied',date:t.createdAt,href:base+'/inbox/'+t.patientId+'?channel='+t.channel,Icon:Inbox})),
    ...patients.filter(p=>!threads.some(t=>t.patientId===p.id)).map(item => ({ key: 'thread-' + item.id, category: 'Messages', title: patientName(item), detail: 'Patient conversation', status: '', date: undefined, href: base + '/inbox/' + encodeURIComponent(item.id), Icon: Inbox })),
  ].filter(item => (inboxCategory === 'All' || item.category === inboxCategory || item.status===inboxCategory || inboxCategory==='Urgent' && alerts.some(a=>['CRITICAL','URGENT'].includes(a.severity || '') && a.status!=='RESOLVED' && (item.key==='alert-'+a.id || item.category==='Messages' && item.href.split('?')[0]===base+'/inbox/'+a.patientId))) &&
    [item.title, item.detail, item.status, item.category].join(' ').toLowerCase().includes(inboxQuery.trim().toLowerCase()))
    .sort((first, second) => (second.date || '').localeCompare(first.date || ''));
  const matchesPatient = (item: Patient, value: string) => [patientName(item), item.id, item.email, item.profile?.phone, item.status?.replaceAll('_', ' ')]
    .some(field => field?.toLowerCase().includes(value.trim().toLowerCase()));
  const matchingPatients = patients.filter(item => (rosterStatus === 'all' || rosterStatus === item.status) && matchesPatient(item, query));
  const lastRosterPage = Math.max(0, Math.ceil(matchingPatients.length / 25) - 1);
  const visiblePage = Math.min(lastRosterPage, rosterPage);
  const rosterRows = matchingPatients.slice(visiblePage * 25, (visiblePage + 1) * 25);
  const now = new Date();
  const today = clinicDay(now);
  const scheduled = visits.filter(visit => (visit.scheduledAt || visit.startedAt) && visit.status === 'SCHEDULED');
  const scheduleByDay = new Map<string, number>();
  for (const visit of scheduled) {
    const day = clinicDay(new Date((visit.scheduledAt || visit.startedAt)!));
    scheduleByDay.set(day, (scheduleByDay.get(day) || 0) + 1);
  }
  const todaysVisits = scheduled.filter(visit => clinicDay(new Date((visit.scheduledAt || visit.startedAt)!)) === today);
  const upcoming = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now.getTime() + index * 86_400_000);
    return {
      day: clinicDay(date),
      title: date.toLocaleDateString('en-IN', { weekday: 'short', timeZone: clinicZone }),
      count: scheduleByDay.get(clinicDay(date)) || 0,
    };
  });
  const busiest = Math.max(1, ...upcoming.map(day => day.count));
  const staffName = [user?.profile?.firstName, user?.profile?.lastName].filter(Boolean).join(' ');
  const nextAppointment = patientVisits
    .map(visit => visit.status === 'SCHEDULED' ? visit.scheduledAt || visit.startedAt : undefined)
    .filter((date): date is string => !!date && new Date(date).getTime() >= now.getTime())
    .sort((first, second) => new Date(first).getTime() - new Date(second).getTime())[0];
  const activeAlerts = alerts.filter(alert => alert.status === 'OPEN');

  const unreadThreads = threads.filter(t=>t.isOpen && t.senderRole==='PATIENT' && !t.readAt).sort((a,b)=>a.createdAt.localeCompare(b.createdAt));
  const critical = alerts.filter(alert => ['URGENT', 'CRITICAL'].includes(alert.severity || '') && alert.status === 'OPEN');

  return <div className="wp">
    <aside className="wp-sidebar">
      <Link href={base} className="wp-brand"><Stethoscope size={22} /> <span>Rebuild Up<small>Clinical workspace</small></span></Link>
      <div className="wp-staff">
        <span className="wp-avatar" aria-hidden="true">{staffName.split(/\s+/).filter(Boolean).slice(0, 2).map(word => word[0]).join('') || <UserRound size={22} />}</span>
        <strong>{staffName || 'My account'}</strong>
        <small>{user?.role === 'CLINICIAN' ? 'Clinician' : user?.role?.replaceAll('_', ' ').toLowerCase()}</small>
      </div>
      <nav aria-label="Workspace">{nav.map(([label, path, Icon]) =>
        <Link key={label} href={base + path} aria-current={path === (section ? '/' + section : '') ? 'page' : undefined}><Icon size={19} /> {label}{path === '/inbox' && unreadThreads.length > 0 && <span className="wp-tag">{unreadThreads.length}</span>}</Link>)}</nav>
      <Link className="wp-legacy" href="/">{user?.role === 'CLINICIAN' ? 'Consultation queue' : 'Current portal'} <ArrowUpRight size={14} /></Link>
    </aside>
    <main className={section === '' ? "wp-main wp-home" : chart && !tab ? "wp-main po-page" : "wp-main"}>
      <header className="wp-top"><span>{new Date().toLocaleDateString('en-IN', { dateStyle: 'full', timeZone: 'Asia/Kolkata' })}</span>
        {user?.role === 'CLINICIAN' && <div className="wp-actions"><Link href={base+'/alerts'} aria-label={'Open alerts, '+critical.length+' critical'}><Bell size={16}/> {critical.length}</Link>
          <button onClick={()=>{setSearchText('');setQuickAction('choose');setSearchOpen(true);queryDialog.current?.showModal();}}>Quick actions</button></div>}
        <button onClick={() => { setQuickAction(''); setSearchText(''); setSearchOpen(true);
        queryDialog.current?.showModal(); }}><Search size={16} /> Search workspace <kbd>⌘ / Ctrl K</kbd></button></header>
      <div className="wp-content" key={[section, id, tab].join('/')}>
        {id && section !== 'programs' && <Link className="wp-back" href={chart && tab ? chartHref(id) : base + '/' + section}><ArrowLeft size={16} /> {chart && tab ? 'Patient overview' : section === 'inbox' ? 'Inbox' : 'Patients'}</Link>}
        {chart && patient && <div className="wp-patient"><UserRound size={19} /> <strong>{patientName(patient)}</strong>
          <span>{patient.profile?.dateOfBirth ? new Date(patient.profile.dateOfBirth).toLocaleDateString('en-IN') : 'Date of birth unavailable'}</span>
          {patient.profile?.phone && <span>{patient.profile.phone}</span>}
          <span className={patient.profile?.allergiesMed?.length ? 'wp-tag wp-critical' : 'wp-tag'}>{patient.profile?.allergiesMed?.length ? 'Medication allergies · ' + patient.profile.allergiesMed.join(', ') : 'No known drug allergies'}</span>
          {patient.profile?.allergiesFood?.length ? <span className="wp-tag">Food allergies · {patient.profile.allergiesFood.join(', ')}</span> : null}
          {patient.status && <span className="wp-tag">{patient.status.replaceAll('_', ' ')}</span>}
          {isDoctor && <div className="wp-actions"><Link href={chartHref(id) + '/visit'}>Start visit</Link><Link href={chartHref(id) + '/medications/new'}>Prescribe</Link><Link href={base + '/inbox/' + id}>Message</Link></div>}</div>}
        {chart && patient && <nav className="chart-sections" aria-label="Patient chart sections">{[['Overview',''],...tiles.map(([label,slug])=>[label,slug]),...(isDoctor ? [['Guided visit','visit']] : [])].map(([label,slug])=><Link key={slug} aria-current={(tab || '') === slug ? 'page' : undefined} href={slug === 'messages' ? base+'/inbox/'+id : chartHref(id)+(slug ? '/'+slug : '')}>{label}</Link>)}</nav>}
        <h1>{section === '' ? 'Today · Clinical worklist' : section === 'inbox' && id ? 'Messages' : chart && !tab ? 'Health overview' : title}</h1>
        {error && <div className="wp-error" role="alert">{error} <button onClick={() => setReload(value => value + 1)}>Retry</button></div>}
        {section === '' && <>
          <section className="wp-week" aria-labelledby="wp-week-title">
            <div className="wp-week-heading"><h2 id="wp-week-title">Upcoming appointments</h2><span>Next 7 days</span></div>
            {loading || error ? <Empty>{loading ? 'Loading appointments…' : 'Appointment data is unavailable.'}</Empty> :
              <ul className="wp-bars">
                {upcoming.map((day, index) => <li key={day.day}>
                  <span className="wp-bar-number">{day.count}</span>
                  <span className="wp-bar-track" aria-hidden="true"><span className={index === 0 ? 'wp-bar-today' : ''} style={{ height: day.count ? (day.count / busiest) * 100 + '%' : 3 }} /></span>
                  <span>{index === 0 ? 'Today' : day.title}</span>
                </li>)}
              </ul>}
          </section>
          {user?.role === 'CLINICIAN' && <Panel title="Pending home-visit approvals">{visitRows(visits.filter(v =>
            ['SCHEDULED','IN_PROGRESS'].includes(v.status || '') && v.notes?.some(note=>note.noteType==='INJECTION_DISPATCH') &&
            !v.notes.some(note=>note.noteType==='DISPATCH_APPROVED')), 'No home visits await approval.')}</Panel>}
          {user?.role==='CLINICIAN' && <Panel title="Unread patient conversations">{unreadThreads.length ? unreadThreads.map(t=>
            <Link className="wp-row" key={t.id} href={base+'/inbox/'+t.patientId+'?channel='+t.channel}><strong>{patientName(patients.find(p=>p.id===t.patientId))}</strong><span>{t.content}</span><small>{time(t.createdAt)}</small></Link>
          ) : <Empty>{loading ? 'Loading conversations…' : 'No unread patient conversations.'}</Empty>}</Panel>}
          <Panel title="Waiting for reply · over 2 hours">{threads.filter(t=>t.isOpen && t.senderRole==='PATIENT' && Date.now()-Date.parse(t.createdAt)>7200000).map(t=><Link className="wp-row" key={t.id} href={base+'/inbox/'+t.patientId+'?channel='+t.channel}><strong>{patientName(patients.find(p=>p.id===t.patientId))}</strong><span>{time(t.createdAt)}</span></Link>)}{!threads.some(t=>t.isOpen && t.senderRole==='PATIENT' && Date.now()-Date.parse(t.createdAt)>7200000) && <Empty>No overdue replies.</Empty>}</Panel>
          {user?.role === 'CLINICIAN' && <Panel title="Unfinished consultations">{visitRows(visits.filter(v =>
            (v.draft || v.status === 'IN_PROGRESS') && ['SCHEDULED','IN_PROGRESS'].includes(v.status || '') &&
            !v.notes?.some(note => note.noteType === 'INJECTION_DISPATCH')), 'No unfinished consultations.')}</Panel>}
          {isDoctor && <Panel title="Callbacks & unscheduled intake requests">{(() => {
            const pendingCallbacks = careRequests.filter(r => !r.scheduledAt);
            return pendingCallbacks.length ? pendingCallbacks.map(r => (
              <Link className="wp-row" key={r.id} href={base + '/programs/queue/' + encodeURIComponent(r.id)}>
                <div>
                  <strong>{[r.basic?.firstName, r.basic?.lastName].filter(Boolean).join(' ') || 'Program applicant'}</strong>
                  <p>{r.callPreferredAt ? 'Callback requested · ' + time(r.callPreferredAt) : 'Awaiting consultation scheduling'}{r.plan ? ' · ' + r.plan.toUpperCase() : ''}</p>
                </div>
                <span className="wp-tag">{r.callPreferredAt ? 'Callback' : 'Unscheduled'}</span>
              </Link>
            )) : <Empty>{loading ? 'Loading intake requests…' : 'No pending callbacks or unscheduled intakes.'}</Empty>;
          })()}</Panel>}
          <Panel title="Today’s schedule">{visitRows(todaysVisits)}</Panel>
          <Panel title="Needs you now">{alertRows(critical)}</Panel>
        </>}
        {section === 'patients' && !id && <Panel title="Patient directory">{user?.role === 'CLINICIAN' && <PatientIntake onCreated={patientId=>router.push(chartHref(patientId))}/>}<div className="wp-actions">{['all','urgent','attention','on_track'].map(status =>
            <button key={status} aria-pressed={rosterStatus === status} onClick={() => {setRosterStatus(status);setRosterPage(0);}}>{status.replaceAll('_', ' ')}</button>)}</div>
          <label className="wp-search"><Search size={18} /><input type="search" placeholder="Search name, ID, phone, email or priority" aria-label="Search name, ID, phone, email or priority" value={query} onChange={event => {setQuery(event.target.value);setRosterPage(0);}} /></label>
          <details><summary>Saved views</summary><div className="wp-actions">
            {views.map(view=><button key={view.name} onClick={()=>{setQuery(view.query);setRosterStatus(view.status);setRosterPage(0);}}>{view.name}</button>)}
            <form onSubmit={event=>{event.preventDefault();const name=viewName.trim();if(!name)return;
              const next=[...views.filter(v=>v.name!==name),{name,query,status:rosterStatus}];
              try { localStorage.setItem(viewsKey,JSON.stringify(next));setViews(next);setViewName(''); }
              catch { setError('Could not save this view in this browser.'); }
            }}><label>View name <input required maxLength={60} value={viewName} onChange={e=>setViewName(e.target.value)}/></label> <button>Save current filters</button></form>
          </div></details>
          {lastRosterPage>0 && <nav className="wp-actions" aria-label="Directory pages"><button disabled={!visiblePage} onClick={()=>setRosterPage(visiblePage-1)}>Previous page</button><span>Page {visiblePage+1} of {lastRosterPage+1}</span><button disabled={visiblePage>=lastRosterPage} onClick={()=>setRosterPage(visiblePage+1)}>Next page</button></nav>}
          <div className="wp-actions"><button aria-pressed={density} onClick={()=>setDensity(!density)}>Compact rows</button><button disabled={!matchingPatients.length} onClick={()=>exportCsv('patient-cohort.csv',[['Patient','Priority','Latest weight (kg)'],...matchingPatients.map(item=>[patientName(item),item.status || '',String(item.latestWeight ?? '')])])}>Export cohort CSV</button><span>{matchingPatients.length} patients</span></div>
          {user?.role==='CLINICIAN' && recipients.length>0 && <details className="wp-panel"><summary>Schedule phone follow-ups</summary><form className="wp-message" onSubmit={async event=>{
            event.preventDefault();const data=new FormData(event.currentTarget);const firstSlot=new Date(String(data.get('first'))+':00+05:30').toISOString();const minutes=Number(data.get('minutes'));
            const slots=recipients.map((id,index)=>(patientName(patients.find(p=>p.id===id)))+' · '+time(new Date(Date.parse(firstSlot)+index*minutes*60000).toISOString()));
            if(!window.confirm('Book and notify each patient?\n'+slots.join('\n')))return;
            const payload=JSON.stringify([recipients,firstSlot,minutes]);if(scheduleKey.current.payload!==payload)scheduleKey.current={payload,key:crypto.randomUUID()};
            if(await update('/patients/cohort-followups','POST',{patientIds:recipients,firstSlot,minutes,requestId:scheduleKey.current.key}))setRecipients([]);
          }}><label>First slot (India time)<input name="first" required type="datetime-local"/></label><label>Minutes per patient<select name="minutes" defaultValue="30">{[15,30,45,60].map(v=><option key={v}>{v}</option>)}</select></label><button disabled={pending}>Review schedule</button></form></details>}
          {user?.role==='CLINICIAN' && recipients.length>0 && <form className="wp-message" onSubmit={async event=>{
            event.preventDefault();const chosen=patients.filter(p=>recipients.includes(p.id));
            if(!window.confirm('Send a separate message to '+chosen.map(patientName).join(', ')+'?')) return;
            batchKey.current ||= crypto.randomUUID();
            if(await update('/patients/cohort-message','POST',{patientIds:recipients,content:batchText,requestId:batchKey.current})){
              setRecipients([]);setBatchText('');batchKey.current='';
            }
          }}><label>Message {recipients.length} selected patients<textarea required maxLength={2000} value={batchText} onChange={e=>{setBatchText(e.target.value);batchKey.current=''}}/></label><button disabled={pending || !batchText.trim()}>Review recipients and send</button></form>}
          <div className={'clinical-table '+(density ? 'compact-table' : '')}>{matchingPatients.length ? <table><thead><tr>{['Patient','Priority','Latest weight','Last completed visit','Next visit','Messages'].map(v=><th key={v}>{v}</th>)}</tr></thead><tbody>{rosterRows.map(item=>{
            const next=visits.filter(v=>v.patientId===item.id && v.status==='SCHEDULED' && v.scheduledAt && Date.parse(v.scheduledAt)>=Date.now()).sort((a,b)=>a.scheduledAt!.localeCompare(b.scheduledAt!))[0];
            const previous=visits.filter(v=>v.patientId===item.id && v.status==='COMPLETED').map(v=>v.completedAt || v.startedAt).filter((value): value is string=>!!value).sort().at(-1);
            const unread=threads.filter(t=>t.patientId===item.id && t.isOpen && t.senderRole==='PATIENT' && !t.readAt).length;
            return <tr key={item.id}><th>{user?.role==='CLINICIAN' && <input type="checkbox" disabled={pending} aria-label={'Select '+patientName(item)} checked={recipients.includes(item.id)} onChange={()=>{batchKey.current='';setRecipients(prev=>prev.includes(item.id)?prev.filter(v=>v!==item.id):[...prev,item.id])}}/>} <Link href={chartHref(item.id)}>{patientName(item)}</Link></th><td>{item.status?.replaceAll('_',' ') || '—'}</td><td>{item.latestWeight != null ? item.latestWeight+' kg' : '—'}</td><td>{previous ? time(previous) : '—'}</td><td>{next ? time(next.scheduledAt) : '—'}</td><td><Link href={base+'/inbox/'+item.id}>{unread ? unread+' unread' : 'Message'}</Link></td></tr>;
          })}</tbody></table> : <Empty>{loading ? 'Loading patients…' : 'No patients found.'}</Empty>}</div>
        </Panel>}
        {chart && (!patient ? <Empty>{loading ? 'Loading chart…' : 'Patient chart unavailable.'}</Empty> : !tab ? <PatientOverview readings={records} heightCm={patient.profile?.heightCm} appointment={nextAppointment} nextVisitHref={chartHref(id) + '/visit'} loading={loading}>
          <div className="wp-actions">{isDoctor && <Link className="wp-primary" href={chartHref(id) + '/visit'}>Start visit</Link>}</div>
          <div className="wp-tiles">{tiles.map(([label, slug, Icon]) => <Link key={slug} href={slug === 'messages' ? base + '/inbox/' + encodeURIComponent(id) : chartHref(id) + '/' + slug}>
            <Icon size={22} /><strong>{label}</strong><ArrowUpRight size={16} /></Link>)}</div>
          {isDoctor ? <VisitComparison data={comparison[0]}/> : <Trends readings={records}/>}
          <Timeline events={[
            ...chartMeds.flatMap(m=>(m.prescriptions || []).map(rx=>({id:rx.id,category:'Medications',title:(m.genericName || 'Medication')+' · prescription v'+rx.version,date:rx.createdAt,detail:[rx.sigText,rx.changeReason].filter(Boolean).join(' · ')}))),
            ...patientVisits.map(v=>({id:v.id,category:'Visits',title:v.visitType || 'Consultation',date:v.startedAt || v.scheduledAt,detail:v.status})),
            ...patientAlerts.map(a=>({id:a.id,category:'Alerts',title:a.title || 'Clinical alert',date:a.triggeredAt,detail:a.status})),
            ...records.map(r=>({id:r.id,category:'Vitals',title:(r.type || 'Reading').replaceAll('_',' '),date:r.measuredAt,detail:[r.value,r.unit,r.source].filter(v=>v!=null).join(' ')})),
          ]} />
          <Panel title="Open alerts">{alertRows(patientAlerts.filter(alert => alert.status === 'OPEN'))}</Panel>
        </PatientOverview> : tab === 'visit' && isDoctor ? <VisitDraft initialVisit={selectedVisit || queryVisit || undefined} refreshReadings={()=>setReload(v=>v+1)} heightCm={patient.profile?.heightCm} visits={patientVisits} patientId={id} onSigned={() => router.push(chartHref(id))} key={id + ':' + (selectedVisit || queryVisit || '')} storageKey={'workspace-visit:' + user?.id + ':' + id} readings={records} /> : tab === 'home-care' ? <Panel title="Home visits & injections">
          {logistics?.visits.map(v=><article className="wp-row" key={v.id}><div><strong>{time(v.scheduledAt)} · {v.status}</strong><p>{logistics.nurses.find(n=>n.id===v.nurseId)?.name || 'No current nurse assignment'}</p></div>
            {user?.role==='CLINICIAN' && v.status==='SCHEDULED' && <form onSubmit={async e=>{e.preventDefault();const d=new FormData(e.currentTarget);await update('/patients/'+id+'/home-logistics/'+v.id+'/nurse','POST',{nurseId:d.get('nurse'),previousId:v.nurseId,reason:d.get('reason')})}}>
            <label>Assign nurse<select name="nurse" required defaultValue=""><option value="">Choose verified nurse</option>{logistics.nurses.filter(n=>n.id!==v.nurseId).map(n=><option value={n.id} key={n.id}>{n.name}</option>)}</select></label><label>Reason<input required maxLength={500} name="reason"/></label><button disabled={pending}>Save assignment</button></form>}</article>)}
          {logistics?.shipments.map(s=><section className="wp-panel" key={s.id}><h3>Shipment temperature · {s.awbNumber || s.id.slice(-6)}</h3>
          {s.events.length ? s.events.map(r=><div className="wp-row" key={r.id}><strong>{r.tempCelsius} °C</strong><span>{time(r.timestamp)}</span></div>) : <Empty>Awaiting recorded temperature.</Empty>}</section>)}
          {logistics && <button onClick={()=>setReload(n=>n+1)}>Refresh dispatch and readings</button>}
          <div className="wp-actions">{['All','Pending dispatch','Scheduled','Completed'].map(value=><button key={value} aria-pressed={homeFilter === value} onClick={()=>setHomeFilter(value)}>{value}</button>)}</div>
          {(() => {
            const rows = patientVisits.filter(v => v.notes?.some(n=>n.noteType==='INJECTION_DISPATCH') || /home|injection|nurse/i.test(v.visitType || '')).map(v=>{
              const note=v.notes?.find(n=>n.noteType==='INJECTION_DISPATCH');
              let dispatch:{nurseName?:string;hub?:string;timeSlot?:string;nurseConfirmedDone?:boolean;patientConfirmedDone?:boolean}={};
              try { dispatch=JSON.parse(note?.content || '{}') || {}; } catch {}
              const approved=v.notes?.some(n=>n.noteType==='DISPATCH_APPROVED');
              const active=['SCHEDULED','IN_PROGRESS'].includes(v.status || '');
              const stage=!active ? v.status : note && !approved ? 'Pending dispatch' : 'Scheduled';
              return {v,dispatch,approved,active,stage,note};
            }).filter(row=>homeFilter==='All' || row.stage?.toLowerCase()===homeFilter.toLowerCase());
            return rows.length ? rows.map(({v,dispatch,approved,active,stage,note})=><article className="dispatch-card" key={v.id}>
              <header><h3>{v.visitType?.replaceAll('_',' ') || 'Home visit'}</h3><span className="wp-tag">{stage}</span></header>
              <dl>{[['Scheduled window',time(v.scheduledAt || v.startedAt)],['Assigned nurse',dispatch.nurseName],['Pharmacy / hub',dispatch.hub]].map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value || 'Unassigned'}</dd></div>)}</dl>
              {note && <><h4>Visit sign-off</h4><dl>{[['Doctor approval',approved],['Nurse completion',dispatch.nurseConfirmedDone],['Patient confirmation',dispatch.patientConfirmedDone]].map(([key,value])=><div key={String(key)}><dt>{key}</dt><dd>{value ? 'Recorded' : 'Pending'}</dd></div>)}</dl></>}
              <div className="wp-actions"><Link href={base+'/inbox/'+id}>Request change</Link>{active && note && approved && user?.role==='CLINICIAN' && <DelegateTask sourceType="HOME_VISIT" sourceId={v.id}/>} {active && note && !approved && user?.role==='CLINICIAN' && <button disabled={pending} onClick={()=>void update('/visits/'+v.id+'/approve-dispatch','POST')}>Approve dispatch</button>}</div>
            </article>) : <Empty>{loading ? 'Loading visits…' : 'No home visits in this view.'}</Empty>;
          })()}</Panel> :
          tab === 'monitoring' ? <>{isDoctor && <VitalRecorder patientId={id} save={update} />}<Trends readings={records}/></> :
          tab === 'labs' || tab === 'documents' ? <>{tab==='labs' && user?.role==='CLINICIAN' && <Panel title="Lab requisitions">
            <details><summary>Request a test</summary><form className="wp-message" onSubmit={async e=>{
              e.preventDefault();const form=e.currentTarget;const data=new FormData(form);const testName=String(data.get('test'));const clinicalReason=String(data.get('reason'));
              const payload=JSON.stringify([id,testName,clinicalReason]);if(labKey.current.payload!==payload)labKey.current={payload,key:crypto.randomUUID()};
              if(await update('/patients/'+id+'/lab-orders','POST',{id:labKey.current.key,testName,clinicalReason})){form.reset();labKey.current={payload:'',key:''}}
            }}><label>Requested test<input name="test" maxLength={1000} required/></label><label>Clinical indication<textarea name="reason" required maxLength={1000}/></label><button disabled={pending}>Sign requisition</button></form></details>
            {labOrders.map(o=><article className="wp-row" key={o.id}><div><strong>{o.testName}</strong><p>{o.clinicalReason}</p><small>{o.sentAt?'Lab receipt '+o.remoteId+' · '+time(o.sentAt):'Signed · awaiting transmission'}</small></div>{!o.remoteId && o.clinicianId===user.id && <button disabled={pending} onClick={()=>void update('/patients/'+id+'/lab-orders/'+o.id+'/send','POST')}>Send to connected lab</button>}</article>)}</Panel>}{tab === 'labs' && <Panel title="Laboratory results"><div className="wp-actions lab-controls"><input aria-label="Filter biomarkers" placeholder="Filter biomarkers" value={labSearch} onChange={e=>setLabSearch(e.target.value)}/><button onClick={()=>window.print()}>Print or save results as PDF</button></div>{records.length ? <div className="clinical-table"><table><thead><tr>{['Biomarker','Result','Reference range','Collected','Source'].map(v=><th key={v}>{v}</th>)}</tr></thead><tbody>{records.filter(r=>r.testName?.toLowerCase().includes(labSearch.toLowerCase())).map(r=><tr key={r.id}><th>{r.testName}</th><td>{r.value} {r.unit}</td><td>{r.referenceMin ?? '—'} to {r.referenceMax ?? '—'}</td><td>{time(r.collectedAt)}</td><td>{r.source}</td></tr>)}</tbody></table></div> : <Empty>{loading ? 'Loading results…' : 'No lab results available.'}</Empty>}</Panel>}<Panel title="Diagnostic reports & uploaded documents">{requestsForPatient.map(request=><CareOperations key={request.id} requestId={request.id} canReviewDocuments canProcessRefunds={false}/>)}{!requestsForPatient.length && <Empty>{loading ? 'Loading records…' : 'No accessible consultation attachments.'}</Empty>}</Panel></> :
          tab === 'care-plan' ? <>{isDoctor && <CarePlanInitializer patientId={id} hasPlan={!!planId} onAssigned={() => setReload(v => v + 1)} />}{isDoctor && planId && <TaskWriter planId={planId} goals={records.flatMap(r=>r.metric?[r.metric]:[])} save={update}/>}{isDoctor && planId && <ConstraintWriter planId={planId} save={update} />}
          {[
            {title:'Target goals',items:records.filter(r=>r.metric)},
            {title:'Daily prescribed tasks',items:records.filter(r=>r.status)},
            {title:'Diet, movement & clinical instructions',items:records.filter(r=>!r.metric && !r.status)},
          ].map(group=><Panel key={group.title} title={group.title}>{group.items.length ? group.items.map(r=><article key={r.id} className="wp-row"><div><strong>{r.metric || r.type}</strong><p>{[r.targetValue,r.targetUnit,r.description,r.goalMetric && 'Goal · '+r.goalMetric,r.recurrence,r.status].filter(v=>v!=null).join(' ')}</p></div>{isDoctor && r.status && <div className="wp-actions"><button type="button" disabled={pending} onClick={()=>void update('/care-plans/tasks/'+encodeURIComponent(r.id)+'/status','PATCH',{status:r.status==='COMPLETED'?'PENDING':'COMPLETED'})}>{r.status==='COMPLETED'?'Reopen task':'Mark complete'}</button></div>}</article>) : <Empty>No entries available.</Empty>}</Panel>)}
          {isDoctor && <Panel title="Task completions · last 7 days">
            {records.filter(r=>r.status).map(task=>{
              const entry=history.find(h=>h.id===task.id);
              return <article key={task.id} className="wp-row"><div><strong>{task.description}</strong><p>{task.goalMetric}</p>{entry && task.recurrence?.toUpperCase()==='DAILY' && <small>{entry.streak} consecutive completed days</small>}</div>
                <span>{entry ? (entry.days.join(' · ') || 'No completion recorded this week') : 'History unavailable'}</span></article>;
            })}
            {!records.some(r=>r.status) && <Empty>No tasks in the current view.</Empty>}
          </Panel>}
          <Panel title="Meal review">{meals.map(m=><article key={m.id} className="wp-row"><div><strong>{m.mealType}</strong><p>{m.items.map(i=>i.name).join(', ')}</p></div><small>{time(m.capturedAt)}</small>{user?.role==='CLINICIAN' && <details><summary>Reply about this meal</summary><form onSubmit={async e=>{
                e.preventDefault();const form=e.currentTarget;const text=String(new FormData(form).get('reply') || '').trim();if(!text)return;
                if(await update('/patients/'+id+'/messages','POST',{channel:'DOCTOR',content:m.mealType+' · '+time(m.capturedAt)+'\n'+text}))form.reset();
              }}><label>Feedback to patient<textarea required name="reply" maxLength={1800}/></label><button disabled={pending}>Send meal feedback</button></form></details>}</article>)}{!meals.length && <Empty>No logged meals available.</Empty>}<Link href={base+'/inbox/'+id}>Discuss with patient</Link></Panel></> :
          tab === 'medications' ? <>{isDoctor && <PrescribeMedication initiallyOpen={selectedVisit === 'new'} patientId={id} save={update} />}<Panel title="Medication regimen & titration history">{records.map(r=><details className="clinical-drug" key={r.id}><summary>{r.genericName} · {r.strength} · {r.status}</summary><p>{r.route}</p>{isDoctor && r.status==='ACTIVE' && <><PrescriptionChange patientId={id} id={r.id} name={r.genericName || 'medication'} version={r.prescriptions?.[0]?.version || 0} save={update}/><div className="wp-actions"><button type="button" disabled={pending} onClick={()=>{const reason=window.prompt('Clinical reason for putting '+r.genericName+' on hold or discontinuing');if(reason?.trim())void update('/medications/'+r.id+'/status','PATCH',{status:'DISCONTINUED',reason:reason.trim()});}}>Discontinue medication</button></div></>} {r.prescriptions?.map(rx=><article className="wp-row" key={rx.id}><div><strong>Prescription v{rx.version}</strong><p>{rx.sigText}</p><p>{rx.changeReason}</p></div><small>{time(rx.createdAt)}</small></article>)}</details>)}{!records.length && <Empty>No recorded medications available.</Empty>}</Panel></> :
          <Panel title={tab === 'medications' ? 'Medication regimen' : tab === 'care-plan' ? 'Goals, tasks and prescribed plan' : 'Patient records'}>{(() => {
            const entries = tab === 'labs' ? records.filter(record => /a1c|glucose|bmi/i.test(record.vitalType || record.type || '')) : records;
            return entries.length ? entries.map(record => <div className="wp-row" key={record.id}><div>
              <strong>{record.metric || record.title || record.drugName || record.genericName || record.name || record.vitalType || record.type || 'Clinical record'}</strong>
              <p>{[record.targetValue,record.targetUnit,record.description, record.value, record.unit, record.strength, record.source, (record.measuredAt || record.recordedAt) && time(record.measuredAt || record.recordedAt)].filter(value => value != null).join(' ')}</p></div>
              {record.status && <span className="wp-tag">{record.status}</span>}</div>) :
              <Empty>{loading ? 'Loading records…' : 'No records to display.'}</Empty>;
          })()}</Panel>)}
        {section === 'inbox' && !id && <section className="wi-inbox" aria-label="Clinical inbox">
          <div className="wi-toolbar">
            <label className="wp-search"><Search size={18} /><input type="search" placeholder="Search the inbox" aria-label="Search the inbox" value={inboxQuery} onChange={event => setInboxQuery(event.target.value)} /></label>
            <div className="wi-filters" aria-label="Inbox categories">{inboxCategories.filter(category => category !== 'Program orders' || isDoctor).map(category =>
              <button key={category} aria-pressed={inboxCategory === category} onClick={() => setInboxCategory(category)}>{category}</button>)}</div>
          </div>
          {inboxItems.map(({ key, title, detail, status, date, href, Icon, category }) =>
            <Link className="wi-item" href={href} key={key}><span className="wi-icon"><Icon size={18} /></span>
              <span className="wi-item-copy"><strong>{title}</strong><small>{detail}</small></span>
              <span className="wi-meta"><span>{status?.replaceAll('_', ' ') || category}</span>{date && <time dateTime={date}>{time(date)}</time>}</span>
              <ArrowUpRight size={16} />
            </Link>)}
          {!inboxItems.length && <Empty>{loading ? 'Loading inbox…' : error ? 'Inbox items are unavailable.' : 'No items match this view.'}</Empty>}
        </section>}
        {section === 'inbox' && id && !patient && <Empty>{loading ? 'Loading conversation…' : 'Patient conversation unavailable.'}</Empty>}
        {section === 'inbox' && id && patient && <section className="wi-chat" aria-label="Patient conversation">
          <header className="wi-chat-header"><span className="wi-icon"><UserRound size={21} /></span>
            <div><h2>{patientName(patient)}</h2><span>{channel==='INTERNAL'?'Staff conversation':'Patient conversation'}</span></div>
            {user?.role==='CLINICIAN' && channel!=='INTERNAL' && messages.length>0 && <button disabled={pending} onClick={async()=>{if(await update('/patients/'+id+'/messages/resolve','POST',{channel,lastMessageId:messages.at(-1)?.id}))router.push(base+'/inbox')}}>Mark resolved</button>}
            <Link href={chartHref(id)}>Open chart <ArrowUpRight size={15} /></Link>
          </header>
          <div className="wi-filters" aria-label="Message channel">{(['DOCTOR', 'NURSE','INTERNAL'] as const).map(value =>
            <button key={value} disabled={pending} aria-pressed={value === channel} onClick={() => setChannel(value)}>{value === 'DOCTOR' ? 'Doctor' : value==='INTERNAL' ? 'Staff only' : 'Care team'}</button>)}</div>
          <div className="wi-transcript" role="log" aria-label="Messages in chronological order" tabIndex={0}>
            {messages.length ? [...messages].sort((first, second) => first.createdAt.localeCompare(second.createdAt)).map(item => {
              const ownRole = user?.role === 'COACH' ? 'COACH' : 'DOCTOR';
              return <article className={item.senderRole === ownRole ? 'wi-bubble wi-bubble-staff' : 'wi-bubble'} key={item.id}>
                <span>{item.senderRole.replaceAll('_', ' ').toLowerCase()}</span><p>{item.content}</p>
                <time dateTime={item.createdAt}>{time(item.createdAt)}</time>{user?.role==='CLINICIAN' && <DelegateTask sourceType={channel==='INTERNAL'?'STAFF_MESSAGE':'MESSAGE'} sourceId={item.id}/>}
              </article>;
            }) : <Empty>{loading ? 'Loading conversation…' : error ? 'Messages are unavailable.' : 'No messages in this channel.'}</Empty>}
            <div ref={lastBubble} />
          </div>
          <div className="wp-actions">{['Please upload your latest report.', 'Please share your recent readings.', 'Let’s arrange a follow-up consultation.'].map(reply=><button key={reply} disabled={pending} onClick={()=>{const next=[message,reply].filter(Boolean).join(' ').slice(0,2000);setMessage(next);sessionStorage.setItem(draftKey,next)}}>{reply}</button>)}</div>
          <form className="wi-compose" onSubmit={send}>
            <textarea aria-label="Write a message" placeholder="Write a message…" value={message} maxLength={2000} disabled={pending} onChange={event => {
              setMessage(event.target.value);
              sessionStorage.setItem(draftKey, event.target.value);
            }} rows={2} />
            <button className="wp-primary" disabled={pending || !message.trim()}><Send size={16} />{pending ? 'Sending…' : 'Send'}</button>
          </form>
        </section>}
        {section==='alerts' && user?.role==='CLINICIAN' && <NursingWorklist/>}
        {section === 'alerts' && <Panel title="Clinical alerts"><div className="wp-actions">{['All', 'Open', 'Critical','Acknowledged','Resolved','Snoozed'].map(value =>
          <button key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>{value}</button>)}</div>
          {alertRows(alerts.filter(alert => filter === 'All' || (filter==='Snoozed' ? Date.parse(alert.snoozedUntil || '')>Date.now() && alert.status==='OPEN' : filter==='Open' ? alert.status==='OPEN' && !(Date.parse(alert.snoozedUntil || '')>Date.now()) : filter === 'Critical' ? ['URGENT', 'CRITICAL'].includes(alert.severity || '') : alert.status === filter.toUpperCase())))}
        </Panel>}
        {section === 'programs' && (isDoctor ? <>
          <div className="programs-nav" aria-label="Program workflows">
            <Link aria-current={id !== 'orders' ? 'page' : undefined} href={base + '/programs/queue'}><CalendarDays size={18} /> Consultation queue</Link>
            <Link aria-current={id === 'orders' ? 'page' : undefined} href={base + '/programs/orders'}><Package size={18} /> Program orders</Link>
          </div>
          {id === 'orders' ? <ProgramOrders key={tab} initialOrder={tab} /> : <ConsultationQueue key={tab || 'queue'} initialRequestId={tab} embedded />}
        </> : <Empty>Program operations are available to doctors and medical administrators.</Empty>)}
        {section === 'library' && <TemplateLibrary entries={records} refresh={() => setReload(value => value + 1)} />}
        {section === 'profile' && <Panel title="Your account"><p>{user?.email}</p><div className="wp-actions"><Link href="/profile">Edit profile</Link><button onClick={logout}>Sign out</button></div></Panel>}
      </div>
      {section === '' && <aside className="wp-summary" aria-label="Clinical worklist summary">
        <h2>Worklist summary</h2>
        <div className="wp-summary-items">
          <Link href={base + '/alerts'}><span><Bell size={16} /> Open alerts</span><strong>{loading || error ? '—' : activeAlerts.length}</strong></Link>
          <Link href={base + '/alerts'}><span><Activity size={16} /> Critical alerts</span><strong>{loading || error ? '—' : critical.length}</strong></Link>
          <Link href={base + '/patients'}><span><Users size={16} /> Patients</span><strong>{loading || error ? '—' : patients.length}</strong></Link>
          {isDoctor && <Link href={base + '/programs/queue'}><span><CalendarDays size={16} /> Pending callbacks</span><strong>{loading || error ? '—' : careRequests.filter(r => !r.scheduledAt).length}</strong></Link>}
        </div>
        <div className="wp-shortcut"><Inbox size={24} /><h2>Patient conversations</h2><p>Open a patient thread to review messages or continue a reply.</p>
          <Link href={base + '/inbox'}>Open Inbox <ArrowUpRight size={16} /></Link></div>
      </aside>}
    </main>
    <dialog ref={queryDialog} className="wp-dialog" onClose={() => { setQuickAction(''); setSearchText(''); setSearchOpen(false); }}>
      <form method="dialog"><button aria-label="Close search">Close</button></form>
      {quickAction === 'choose' ? <><h2>Quick actions</h2>
        <button className="wp-result" onClick={()=>{queryDialog.current?.close();if(section==='patients' && !id){window.history.replaceState(null,'',base+'/patients?intake=new');window.dispatchEvent(new Event('open-patient-intake'));}else router.push(base+'/patients?intake=new');}}>New patient</button>
        {['New visit','New message','New prescription'].map(action=><button key={action} className="wp-result" onClick={()=>setQuickAction(action)}>{action}</button>)}</> : <>
      {quickAction && <h2>{quickAction} · Choose a patient</h2>}
      <label className="wp-search"><Search size={18} /><input type="search" autoFocus placeholder="Search patients, order references and pages" aria-label="Search patients, order references and pages" value={searchText} onChange={event => setSearchText(event.target.value)} /></label>
      {!quickAction && nav.filter(([label]) => label.toLowerCase().includes(searchText.toLowerCase())).map(([label, path]) =>
        <button className="wp-result" key={label} onClick={() => { queryDialog.current?.close(); router.push(base + path); }}>{label}</button>)}
      {(quickAction || !!searchText.trim()) && patients.filter(item => matchesPatient(item, searchText)).slice(0, 8).map(item =>
        <button className="wp-result" key={item.id} onClick={() => { queryDialog.current?.close(); router.push(quickAction==='New message' ? base+'/inbox/'+item.id : chartHref(item.id)+(quickAction==='New visit'?'/visit':quickAction==='New prescription'?'/medications/new':'')); }}>{patientName(item)}</button>)}
      {!quickAction && !!searchText.trim() && isDoctor && orders.filter(order=>order.orderNumber?.toLowerCase().includes(searchText.trim().toLowerCase())).slice(0,8).map(order=>
        <button className="wp-result" key={order.id} onClick={()=>{queryDialog.current?.close();router.push(base+'/programs/orders/'+encodeURIComponent(order.id));}}>Order {order.orderNumber}</button>)}
      </>}
    </dialog>
  </div>;
}
