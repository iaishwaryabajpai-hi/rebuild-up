'use client';

import { useClinicianAuth } from '../../../context/ClinicianAuthContext';
import { useState, type FormEvent } from 'react';

type Save = (path:string,method:string,payload:object)=>Promise<boolean>;

export function TaskWriter({planId,save,goals}:{planId:string;save:Save;goals:string[]}) {
  const [busy,setBusy]=useState(false);
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form=event.currentTarget;
    const data=new FormData(form);
    const goal=data.get('goal');
    setBusy(true);
    try {
      if(await save('/care-plans/'+planId+'/tasks','POST',{
        type:data.get('type'),description:data.get('description'),goalMetric:goal || undefined,
        recurrence:data.get('recurrence'),schedule:data.get('schedule'),
      })) form.reset();
    }finally{setBusy(false)}
  }
  return <details className="wp-panel"><summary>Add patient task</summary><form className="wp-message" onSubmit={submit}>
    <label>Category<select name="type">{['NUTRITION','EXERCISE','MONITORING','FOLLOW_UP'].map(v=><option key={v}>{v}</option>)}</select></label>
    <label>Instructions<textarea required name="description" maxLength={2000}/></label>
    <label>Repeat<select name="recurrence">{['DAILY','WEEKLY','ONCE'].map(v=><option key={v}>{v}</option>)}</select></label>
    <label>Schedule<input required name="schedule" placeholder="e.g. Monday morning"/></label>
    <label>Related goal<select name="goal"><option value="">Choose if relevant</option>{goals.map((g,i)=><option key={i}>{g}</option>)}</select></label>
    <button disabled={busy}>Assign to patient</button></form></details>
}

type SafetyCheck = {
  screen: { status: string; cards: { indicator: string; summary: string; detail?: string; source?: string }[] };
  allergyRecords: string[];
  exactAllergyMatches: string[];
  sameIngredient: { genericName: string; strength: string }[];
  activeRegimen: { id: string; genericName: string; strength: string }[];
};

const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

function SafetySummary({ check }: { check: SafetyCheck | null }) {
  if (!check) return null;
  return (
    <div>
      <p>Recorded medication allergies · {check.allergyRecords.join(', ') || 'None listed'}</p>
      {check.exactAllergyMatches.length > 0 && (
        <p role="alert">Allergy name match · {check.exactAllergyMatches.join(', ')}</p>
      )}
      {check.sameIngredient.length > 0 && (
        <p role="alert">
          Another active entry has the same generic name ·{' '}
          {check.sameIngredient.map((m) => m.genericName + ' ' + m.strength).join(', ')}
        </p>
      )}
      <p>
        Current regimen ·{' '}
        {check.activeRegimen.map((m) => m.genericName + ' ' + m.strength).join(', ') || 'None'}
      </p>
      <p>
        {check.screen.status === 'unconfigured'
          ? 'Drug interaction service is not configured.'
          : check.screen.status === 'unavailable'
          ? 'Drug interaction service unavailable. No screening result was received.'
          : check.screen.cards.length
          ? 'Clinical decision support findings'
          : 'Provider returned no advisories for the supplied regimen.'}
      </p>
      {check.screen.cards.map((c, i) => (
        <article key={i}>
          <strong>
            {c.indicator} · {c.summary}
          </strong>
          <p>{c.detail}</p>
          <small>{c.source}</small>
        </article>
      ))}
    </div>
  );
}

const PRESET_DRUGS = [
  { label: 'Semaglutide 0.25 mg (GLP-1 Starter)', genericName: 'Semaglutide', brandName: 'Wegovy', formulation: 'Pre-filled Pen', route: 'Subcutaneous', strength: '0.25 mg', doseValue: '0.25', doseUnit: 'mg', frequency: 'ONCE_WEEKLY', sigText: 'Inject 0.25 mg subcutaneously once weekly on the same day.' },
  { label: 'Tirzepatide 2.5 mg (GLP-1/GIP Starter)', genericName: 'Tirzepatide', brandName: 'Mounjaro', formulation: 'Pre-filled Pen', route: 'Subcutaneous', strength: '2.5 mg', doseValue: '2.5', doseUnit: 'mg', frequency: 'ONCE_WEEKLY', sigText: 'Inject 2.5 mg subcutaneously once weekly.' },
  { label: 'Metformin XR 500 mg (Metabolic)', genericName: 'Metformin XR', brandName: 'Glycomet SR', formulation: 'Extended-Release Tablet', route: 'Oral', strength: '500 mg', doseValue: '500', doseUnit: 'mg', frequency: 'ONCE_DAILY', sigText: 'Take 500 mg orally once daily with evening meal.' },
  { label: 'Ondansetron 4 mg (GI Tolerance PRN)', genericName: 'Ondansetron', brandName: 'Emeset', formulation: 'Orally Disintegrating Tablet', route: 'Oral', strength: '4 mg', doseValue: '4', doseUnit: 'mg', frequency: 'PRN', sigText: 'Take 4 mg orally every 8 hours as needed for nausea.' },
];

export function PrescribeMedication({ patientId, save, initiallyOpen }: { initiallyOpen?: boolean; patientId: string; save: Save }) {
  const { authFetch } = useClinicianAuth();
  const [check, setCheck] = useState<SafetyCheck | null>(null);
  const [review, setReview] = useState<Record<string, string> | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState({
    genericName: '',
    brandName: '',
    formulation: 'Pre-filled Pen',
    route: 'Subcutaneous',
    strength: '',
    doseValue: '',
    doseUnit: 'mg',
    frequency: 'ONCE_WEEKLY',
    startDate: today,
    sigText: '',
  });

  function applyPreset(idx: string) {
    const preset = PRESET_DRUGS[Number(idx)];
    if (!preset) return;
    setForm((cur) => ({
      ...cur,
      genericName: preset.genericName,
      brandName: preset.brandName,
      formulation: preset.formulation,
      route: preset.route,
      strength: preset.strength,
      doseValue: preset.doseValue,
      doseUnit: preset.doseUnit,
      frequency: preset.frequency,
      sigText: preset.sigText,
    }));
  }

  return (
    <details className="wp-panel" open={initiallyOpen || undefined}>
      <summary>Prescribe new medication</summary>
      <form
        className="wp-message"
        hidden={!!review}
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError('');
          try {
            const response = await authFetch(apiBase + '/patients/' + encodeURIComponent(patientId) + '/regimen/review-new', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ ...form, doseValue: Number(form.doseValue) }),
            });
            if (!response.ok) throw new Error('Could not run safety review for prescription.');
            setCheck(await response.json());
            setReview({ ...form });
          } catch (err) {
            setError((err as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          Clinical preset (optional)
          <select defaultValue="" onChange={(e) => applyPreset(e.target.value)}>
            <option value="">Enter medication manually or choose preset</option>
            {PRESET_DRUGS.map((p, i) => (
              <option key={p.label} value={String(i)}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        {([
          ['Generic name', 'genericName', 'text'],
          ['Brand name (optional)', 'brandName', 'text'],
          ['Formulation', 'formulation', 'text'],
          ['Route', 'route', 'text'],
          ['Strength label', 'strength', 'text'],
          ['Dose amount', 'doseValue', 'number'],
          ['Dose units', 'doseUnit', 'text'],
          ['Frequency', 'frequency', 'text'],
          ['Start date', 'startDate', 'date'],
          ['Patient instructions (SIG)', 'sigText', 'text'],
        ] as const).map(([label, key, type]) => (
          <label key={key}>
            {label}
            <input
              type={type}
              required={key !== 'brandName'}
              min={type === 'number' ? '0.000001' : undefined}
              step="any"
              maxLength={2000}
              value={form[key]}
              onChange={(e) => setForm({ ...form, [key]: e.target.value })}
            />
          </label>
        ))}
        <button disabled={busy}>Review safety &amp; interactions</button>
        {error && <p role="alert">{error}</p>}
      </form>
      {review && (
        <section>
          <h3>Review {review.genericName} {review.strength}</h3>
          <SafetySummary check={check} />
          <p>
            {review.doseValue} {review.doseUnit} · {review.route} · {review.frequency} · Start {review.startDate}
          </p>
          <p>{review.sigText}</p>
          <div className="wp-actions">
            <button type="button" disabled={busy} onClick={() => setReview(null)}>
              Edit
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  if (
                    await save('/medications', 'POST', {
                      patientId,
                      ...review,
                      doseValue: Number(review.doseValue),
                      instructionsSource: 'CLINICIAN',
                    })
                  ) {
                    setReview(null);
                  }
                } finally {
                  setBusy(false);
                }
              }}
            >
              Sign &amp; prescribe
            </button>
          </div>
        </section>
      )}
    </details>
  );
}

export function PrescriptionChange({id,patientId,name,version,save}:{patientId:string;id:string;name:string;version:number;save:Save}) {
  const {authFetch}=useClinicianAuth();
  const [check,setCheck]=useState<SafetyCheck|null>(null);
  const [error,setError]=useState('');
  const [review,setReview]=useState<Record<string,string>|null>(null);
  const [busy,setBusy]=useState(false);
  return <details className="wp-panel"><summary>Change prescription</summary><form className="wp-message" hidden={!!review} onSubmit={async e=>{
    e.preventDefault();const fields=Object.fromEntries(new FormData(e.currentTarget)) as Record<string,string>;
    setBusy(true);setError('');
    try{
      const response=await authFetch(apiBase+'/patients/'+patientId+'/regimen/'+id+'/review',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...fields,doseValue:Number(fields.doseValue)})});
      if(!response.ok)throw new Error('Could not load the current medication record.');
      setCheck(await response.json());setReview(fields);
    }catch(err){setError((err as Error).message)}finally{setBusy(false)}
  }}>
    {([['Dose','doseValue','number'],['Units','doseUnit','text'],['Frequency','frequency','text'],['Start date','startDate','date'],['Patient instructions','sigText','text'],['Clinical rationale','changeReason','text']] as const).map(([label,key,type])=><label key={key}>{label}<input name={key} type={type} min={type==='number'?'0.000001':undefined} step="any" required maxLength={2000}/></label>)}
    <button disabled={busy}>Review change</button>{error && <p role="alert">{error}</p>}</form>{review && <section><h3>Review {name}</h3><SafetySummary check={check} /><p>{review.doseValue} {review.doseUnit} · {review.frequency} · {review.startDate}</p><p>{review.sigText}</p><p>{review.changeReason}</p>
    <button disabled={busy} onClick={()=>setReview(null)}>Edit</button><button disabled={busy} onClick={async()=>{
      setBusy(true);try{if(await save('/medications/'+id+'/prescriptions','POST',{...review,doseValue:Number(review.doseValue),expectedVersion:version,instructionsSource:'CLINICIAN'}))setReview(null)}finally{setBusy(false)}
    }}>Sign prescription change</button></section>}</details>
}
