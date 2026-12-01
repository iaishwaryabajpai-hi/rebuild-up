'use client';

import { useEffect,useRef,useState,type FormEvent } from 'react';
import { useClinicianAuth } from '../context/ClinicianAuthContext';

const base=(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1')+'/nursing-tasks';
type Nurse={id:string;name:string};
type Task={id:string;assigneeId:string;patientName?:string;nurseName?:string;instructions:string;status:string;sourceType:string;sourceId:string;outcome?:string};
async function read(response:Response) {
  const data=await response.json();
  if(!response.ok)throw new Error(data.message || 'Request failed.');
  return data;
}

export function DelegateTask({sourceType,sourceId}:{sourceType:string;sourceId:string}) {
  const {authFetch}=useClinicianAuth();
  const [open,setOpen]=useState(false),[nurses,setNurses]=useState<Nurse[]>([]);
  const [error,setError]=useState(''),[busy,setBusy]=useState(false),[sent,setSent]=useState(false);
  const retry=useRef({key:'',id:''});
  async function show(){
    setOpen(true);setSent(false);setError('');setBusy(true);
    try{setNurses(await read(await authFetch(base+'/nurses')))}catch(e){setError((e as Error).message)}finally{setBusy(false)}
  }
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();const form=new FormData(event.currentTarget);
    const data={sourceId,sourceType,assigneeId:form.get('nurse'),instructions:form.get('instructions')};
    const key=JSON.stringify(data);if(retry.current.key!==key)retry.current={key,id:crypto.randomUUID()};
    setBusy(true);setError('');
    try{await read(await authFetch(base,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,id:retry.current.id})}));
      setOpen(false);setSent(true);retry.current={key:'',id:''};window.dispatchEvent(new Event('nursing-task-change'));
    }catch(e){setError((e as Error).message)}finally{setBusy(false)}
  }
  return <div>{open?<form className="wp-message" onSubmit={submit}><label>Nurse<select required name="nurse" defaultValue=""><option value="">Choose a verified nurse</option>{nurses.map(n=><option key={n.id} value={n.id}>{n.name}</option>)}</select></label>
    <label>Instructions for nurse<textarea required name="instructions" maxLength={2000}/></label>
    {error && <p role="alert">{error}</p>}{!busy && !error && !nurses.length && <p>No active verified nurse available.</p>}
    <div><button type="button" disabled={busy} onClick={()=>setOpen(false)}>Cancel</button> <button disabled={busy || !nurses.length}>{sourceType==='VIDEO'?'Send invitation':'Assign task'}</button></div>
    </form>:<><button type="button" onClick={()=>void show()}>{sourceType==='VIDEO'?'Invite nurse':sourceType==='HOME_VISIT'?'Assign visiting nurse':sourceType==='ALERT'?'Delegate follow-up':'Convert to nursing task'}</button>{sent && <span role="status"> Assigned</span>}</>}</div>;
}

export function NursingWorklist({ sourceId }: { sourceId?: string } = {}){
  const {authFetch,user,logout}=useClinicianAuth();const nurse=user?.role==='NURSE';
  const fetchRef=useRef(authFetch);fetchRef.current=authFetch;
  const [tasks,setTasks]=useState<Task[]>([]),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const [reassigning, setReassigning] = useState('');
  const [nurses, setNurses] = useState<Nurse[]>([]);
  const visibleTasks = sourceId ? tasks.filter(task => task.sourceId === sourceId) : tasks;
  async function chooseNurse(task: Task) {
    setBusy(true);
    setError('');
    try {
      const eligible: Nurse[] = await read(await fetchRef.current(base + '/nurses'));
      setNurses(eligible.filter(nurse => nurse.id !== task.assigneeId));
      setReassigning(task.id);
    } catch (error) { setError((error as Error).message); }
    finally { setBusy(false); }
  }
  async function reassign(event: FormEvent<HTMLFormElement>, task: Task) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      await read(await fetchRef.current(base + '/' + task.id + '/reassign', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assigneeId: data.get('nurse'), previousAssigneeId: task.assigneeId, reason: data.get('reason') }),
      }));
      setReassigning('');
      window.dispatchEvent(new Event('nursing-task-change'));
    } catch (error) { setError((error as Error).message); }
    finally { setBusy(false); }
  }
  const [loading,setLoading]=useState(true),[revision,setRevision]=useState(0);
  useEffect(()=>{
    const abort=new AbortController();let sequence=0;
    async function load(){
      const seq=++sequence;
      try{const rows=await read(await fetchRef.current(base,{signal:abort.signal,cache:'no-store'}));
        if(!abort.signal.aborted && seq===sequence){setTasks(rows);setError('')}
      }catch(e){if(!abort.signal.aborted && seq===sequence)setError((e as Error).message)}finally{if(!abort.signal.aborted)setLoading(false)}
    }
    void load();const changed=()=>void load();window.addEventListener('nursing-task-change',changed);
    const timer=window.setInterval(()=>{if(!document.hidden)void load()},15000);
    return ()=>{abort.abort();clearInterval(timer);window.removeEventListener('nursing-task-change',changed)};
  },[revision]);
  async function act(t:Task,status:string,outcome?:string){
    setBusy(true);setError('');try{await read(await fetchRef.current(base+'/'+t.id+'/status',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({status,outcome})}));setRevision(v=>v+1)}catch(e){setError((e as Error).message)}finally{setBusy(false)}
  }
  async function join(t:Task){
    setBusy(true);setError('');try{const data=await read(await fetchRef.current(base+'/'+t.id+'/video',{method:'POST'}));const url=new URL(data.url);
      if(url.protocol!=='https:' || !url.hostname.endsWith('.daily.co'))throw new Error('Unexpected video provider.');window.location.assign(url.href);
    }catch(e){setError((e as Error).message)}finally{setBusy(false)}
  }
  return <section className="wp-panel" style={nurse?{maxWidth:900,margin:'40px auto',padding:20}:undefined}><h2>{nurse?'My nursing worklist':'Delegated nursing tasks'}</h2>
    <button onClick={()=>setRevision(v=>v+1)}>Refresh</button> {nurse && <button onClick={logout}>Sign out</button>}
    {error && <p role="alert">{error}</p>}{!visibleTasks.length && !error && <p>{loading?'Loading tasks…':'No assigned tasks.'}</p>}
    {visibleTasks.map(t=><article className="wp-row" key={t.id}><div><strong>{t.patientName || 'Patient'} · {t.sourceType.replace('_',' ').toLowerCase()}</strong><p>{t.instructions}</p><p>{t.nurseName} · {t.status.toLowerCase()}</p>{t.outcome && <p>Outcome · {t.outcome}</p>}</div>
      {!nurse && ['ACCEPTED','ASSIGNED'].includes(t.status) && <div>
        {reassigning === t.id ? <form className="wp-message" onSubmit={event => void reassign(event, t)}>
          <label>Replacement nurse <select name="nurse" required defaultValue=""><option value="">Choose a verified nurse</option>
            {nurses.map(nurse => <option key={nurse.id} value={nurse.id}>{nurse.name}</option>)}</select></label>
          {!nurses.length && <p>No other verified nurse is available.</p>}
          <label>Reason for reassignment <textarea name="reason" required maxLength={1000} /></label>
          <button disabled={busy || !nurses.length}>Confirm reassignment</button>
          <button type="button" disabled={busy} onClick={() => setReassigning('')}>Back</button>
        </form> : <div className="wp-actions">
          <button disabled={busy} onClick={() => void chooseNurse(t)}>Reassign nurse</button>
          <button disabled={busy} onClick={() => void act(t,'CANCELLED')}>Cancel assignment</button>
        </div>}
      </div>}
      {nurse && t.status==='ASSIGNED' && <button disabled={busy} onClick={()=>void act(t,'ACCEPTED')}>Accept</button>}
      {nurse && t.status==='ACCEPTED' && <div>{t.sourceType==='HOME_VISIT' && <button disabled={busy} onClick={async()=>{
        if(!window.confirm('Confirm that you completed this home visit?'))return;
        setBusy(true);try{await read(await fetchRef.current(base.replace('/nursing-tasks','/visits/')+t.sourceId+'/nurse-confirm-done',{method:'POST'}));setRevision(v=>v+1)}
        catch(e){setError((e as Error).message)}finally{setBusy(false)}
      }}>Sign completed visit</button>}{t.sourceType==='VIDEO' && <button disabled={busy} onClick={()=>void join(t)}>Join consultation</button>}
      <form onSubmit={e=>{e.preventDefault();void act(t,'COMPLETED',String(new FormData(e.currentTarget).get('outcome')))}}><label>Outcome <input name="outcome" required maxLength={2000}/></label> <button disabled={busy}>Complete task</button></form></div>}</article>)}</section>;
}
