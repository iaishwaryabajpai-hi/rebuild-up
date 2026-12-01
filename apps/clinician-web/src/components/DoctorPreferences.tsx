'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useClinicianAuth } from '../context/ClinicianAuthContext';

const endpoint = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1') + '/doctor-profile';
const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const connections = {video:'Private video',laboratory:'Lab orders and results',prescribing:'Drug-interaction screening',shipmentSensors:'Shipment sensors'};
type WindowFields = {dayOfWeek:number; startTime:string; endTime:string};
type WorkingWindow = WindowFields & {key:string};
type ConnectionStatus = Record<keyof typeof connections,boolean>;

export default function DoctorPreferences() {
  const {authFetch} = useClinicianAuth();
  const fetchRef = useRef(authFetch);
  fetchRef.current = authFetch;
  const [signature,setSignature] = useState<string|null>(null);
  const [hours,setHours] = useState<WorkingWindow[]|null>(null);
  const [loaded,setLoaded] = useState(false);
  const [status,setStatus] = useState<ConnectionStatus|null>(null);
  const [error,setError] = useState('');
  const [notice,setNotice] = useState('');
  const [busy,setBusy] = useState(false);
  const [revision,setRevision] = useState(0);

  useEffect(()=>{
    const controller = new AbortController();
    async function read(path:string) {
      const response = await fetchRef.current(endpoint+path,{signal:controller.signal,cache:'no-store'});
      if (!response.ok) throw new Error();
      return response.json();
    }
    void read('/preferences').then(data=>{
      if (controller.signal.aborted) return;
      setSignature(data.signature);
      setHours(data.hours?.map((window:WindowFields)=>({...window,key:crypto.randomUUID()})) ?? null);
      setLoaded(true);
    }).catch(()=>{if(!controller.signal.aborted)setError('Could not load doctor preferences.');});
    void read('/connections').then(data=>{if(!controller.signal.aborted)setStatus(data);})
      .catch(()=>{if(!controller.signal.aborted)setStatus(null);});
    return ()=>controller.abort();
  },[revision]);

  async function save(event:FormEvent<HTMLFormElement>, section:'signature'|'hours') {
    event.preventDefault();
    setError('');setNotice('');setBusy(true);
    try {
      const response = await authFetch(endpoint+(section==='signature'?'/preferences':'/working-hours'),{
        method:'PUT',headers:{'Content-Type':'application/json'},
        body:JSON.stringify(section==='signature'?{signature}:{hours:hours?.map(({dayOfWeek,startTime,endTime})=>({dayOfWeek,startTime,endTime}))}),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(typeof data.message==='string'?data.message:'Could not save your preferences.');
      if (section==='signature') setSignature(data.signature);
      else setHours(data.hours.map((window:WindowFields)=>({...window,key:crypto.randomUUID()})));
      setNotice(section==='signature'?'Signature saved.':'Working hours saved.');
    } catch(error) {setError((error as Error).message);}
    finally {setBusy(false);}
  }

  function changeHours(key:string,fields:Partial<WindowFields>) {
    setHours(current=>current?.map(window=>window.key===key?{...window,...fields}:window) ?? null);
  }

  return <>
    <section className="wp-panel" id="consultation-preferences">
      <h2>Consultation preferences</h2>
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {!loaded && (error ? <button onClick={()=>{setError('');setRevision(value=>value+1);}}>Retry</button> : <p>Loading preferences…</p>)}
      {signature!==null && <form className="wp-message" onSubmit={event=>void save(event,'signature')}>
        <label>Signature on signed consultation notes
          <textarea rows={3} maxLength={300} value={signature} onChange={event=>setSignature(event.target.value)} />
        </label>
        <p>Your signature is added to new signed notes in the patient chart.</p>
        <button disabled={busy}>Save signature</button>
      </form>}
      {loaded && hours===null && <p>Working hours are available once a doctor profile is linked to your account.</p>}
      {hours && <form className="wp-message" onSubmit={event=>void save(event,'hours')}>
        <h3>Weekly working hours</h3>
        <p>Program consultations use India time (IST). With no windows, you can schedule at any available time.</p>
        {hours.map((window,index)=><fieldset key={window.key}>
          <legend>Working window {index+1}</legend>
          <div className="wp-actions">
            <label>Day <select value={window.dayOfWeek} onChange={event=>changeHours(window.key,{dayOfWeek:Number(event.target.value)})}>
              {days.map((day,index)=><option key={day} value={index}>{day}</option>)}
            </select></label>
            <label>From <input required type="time" value={window.startTime} onChange={event=>changeHours(window.key,{startTime:event.target.value})}/></label>
            <label>Until <input required type="time" value={window.endTime} onChange={event=>changeHours(window.key,{endTime:event.target.value})}/></label>
            <button type="button" disabled={busy} onClick={()=>setHours(current=>current?.filter(item=>item.key!==window.key) ?? null)}>Remove window</button>
          </div>
        </fieldset>)}
        <div className="wp-actions">
          <button type="button" disabled={busy || hours.length>=28} onClick={()=>setHours(current=>[...(current||[]),{key:crypto.randomUUID(),dayOfWeek:1,startTime:'09:00',endTime:'17:00'}])}>Add working window</button>
          <button disabled={busy}>Save working hours</button>
        </div>
      </form>}
    </section>
    <section className="wp-panel" id="connections">
      <h2>Portal connections</h2>
      <p>Configuration status for the clinic’s connected services.</p>
      {status ? Object.entries(connections).map(([key,label])=><div className="wp-row" key={key}>
        <strong>{label}</strong><span>{status[key as keyof ConnectionStatus]?'Configured':'Setup required'}</span>
      </div>) : <p>Connection status is unavailable.</p>}
    </section>
  </>;
}
