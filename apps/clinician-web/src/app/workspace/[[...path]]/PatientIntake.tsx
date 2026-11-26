'use client';
import { useState } from 'react';
import { useClinicianAuth } from '../../../context/ClinicianAuthContext';

export function PatientIntake({onCreated}:{onCreated:(id:string)=>void}) {
  const {authFetch}=useClinicianAuth();
  const [step,setStep]=useState(0);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [data,setData]=useState({firstName:'',lastName:'',email:'',heightCm:'',weightKg:''});
  if (!step) return <button onClick={()=>setStep(1)}>New patient</button>;
  return <form className="wp-panel wp-message" onSubmit={async e=>{
    e.preventDefault();
    if(step<3){setStep(step+1);return}
    setBusy(true);setError('');
    try{
      const result=await authFetch((process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1')+'/patients/intake',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,heightCm:data.heightCm?Number(data.heightCm):undefined,weightKg:data.weightKg?Number(data.weightKg):undefined})});
      const body=await result.json();
      if(!result.ok) throw new Error(body.message || 'Intake failed.');
      onCreated(body.id);
    }catch(err){setError(String(err))}finally{setBusy(false)}
  }}><h2>{['','Patient identity','Baseline measurements','Review intake'][step]}</h2>
  {(Object.keys(data) as (keyof typeof data)[]).map((key,i)=>{
    const label=['First name','Last name','Email','Height (cm)','Weight (kg)'][i];
    if(step===3)return <p key={key}>{label} · {data[key] || 'Not recorded'}</p>;
    if((step===1)!==(i<3))return null;
    return <label key={key}>{label}<input required={i<3} type={i>2?'number':i===2?'email':'text'} min="0.01" step="any" value={data[key]} onChange={e=>setData({...data,[key]:e.target.value})}/></label>
  })}{error&&<p role="alert">{error}</p>}<div className="wp-actions"><button type="button" disabled={busy} onClick={()=>setStep(step-1)}>{step===1?'Close':'Back'}</button><button disabled={busy}>{step===3?'Create patient chart':'Continue'}</button></div></form>;
}
