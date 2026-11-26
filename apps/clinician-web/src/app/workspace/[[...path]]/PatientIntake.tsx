'use client';
import { useEffect, useState } from 'react';
import { useClinicianAuth } from '../../../context/ClinicianAuthContext';

const fields = [
  {key:'firstName',label:'First name',type:'text',step:1,required:true},
  {key:'lastName',label:'Last name',type:'text',step:1,required:true},
  {key:'email',label:'Email',type:'email',step:1,required:true},
  {key:'phone',label:'Phone',type:'tel',step:1,required:false},
  {key:'dateOfBirth',label:'Date of birth',type:'date',step:1,required:false},
  {key:'gender',label:'Gender',type:'text',step:1,required:false},
  {key:'heightCm',label:'Height (cm)',type:'number',step:2,required:false},
  {key:'weightKg',label:'Weight (kg)',type:'number',step:2,required:false},
  {key:'allergiesMed',label:'Known medication allergies (one per line)',type:'textarea',step:2,required:false},
] as const;
export function PatientIntake({onCreated}:{onCreated:(id:string)=>void}) {
  const {authFetch}=useClinicianAuth();
  const [step,setStep]=useState(0);
  useEffect(() => {
    const check = () => {if (new URLSearchParams(window.location.search).get('intake') === 'new') setStep(1);};
    check();
    window.addEventListener('open-patient-intake',check);
    return () => window.removeEventListener('open-patient-intake',check);
  },[]);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [data,setData]=useState({firstName:'',lastName:'',email:'',phone:'',dateOfBirth:'',gender:'',heightCm:'',weightKg:'',allergiesMed:''});
  if (!step) return <button onClick={()=>setStep(1)}>New patient</button>;
  return <form className="wp-panel wp-message" onSubmit={async e=>{
    e.preventDefault();
    if(step<3){setStep(step+1);return}
    setBusy(true);setError('');
    try{
      const result=await authFetch((process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1')+'/patients/intake',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,allergiesMed:data.allergiesMed.split('\n').map(line=>line.trim()).filter(Boolean),heightCm:data.heightCm?Number(data.heightCm):undefined,weightKg:data.weightKg?Number(data.weightKg):undefined})});
      const body=await result.json();
      if(!result.ok) throw new Error(body.message || 'Intake failed.');
      onCreated(body.id);
    }catch(err){setError(String(err))}finally{setBusy(false)}
  }}><h2>{['','Patient identity','Baseline measurements','Review intake'][step]}</h2>
  {fields.map(field=>{
    const { key, label } = field;
    if(step===3)return <p key={key}>{label} · {data[key] || 'Not recorded'}</p>;
    if(step!==field.step)return null;
    return <label key={key}>{label}{field.type==='textarea'
      ? <textarea rows={3} value={data[key]} onChange={e=>setData({...data,[key]:e.target.value})}/>
      : <input required={field.required} type={field.type} min={field.type==='number'?'0.01':undefined}
          step={field.type==='number'?'any':undefined} value={data[key]} onChange={e=>setData({...data,[key]:e.target.value})}/>}</label>;
  })}{error&&<p role="alert">{error}</p>}<div className="wp-actions"><button type="button" disabled={busy} onClick={()=>setStep(step-1)}>{step===1?'Close':'Back'}</button><button disabled={busy}>{step===3?'Create patient chart':'Continue'}</button></div></form>;
}
