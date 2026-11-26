'use client';
import {useState} from 'react';
import {useClinicianAuth} from '../../../context/ClinicianAuthContext';
const base=(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1')+'/visits/templates';
type Template={id:string;name:string;status:string;versions:{versionNumber:number;status:string;sections:{title:string;questions:{text:string}[]}[]}[]};

export function VisitTemplates({insert}:{insert?:(text:string)=>void}) {
  const {authFetch}=useClinicianAuth();
  const [catalog,setCatalog]=useState<Template[]>([]),[selected,setSelected]=useState<Template|null>(null);
  const [loading,setLoading]=useState(false),[error,setError]=useState('');
  async function load(id?:string){
    setError('');setLoading(true);setSelected(null);
    try{
      const response=await authFetch(id?base+'/'+id:base);
      if(!response.ok)throw new Error('Template unavailable.');
      const result=await response.json();
      if(id)setSelected(result);else setCatalog(result.filter((t:Template)=>t.status==='ACTIVE'));
    }catch(e){setError((e as Error).message)}finally{setLoading(false)}
  }
  const version=selected?.versions.find(v=>v.status==='ACTIVE');
  const outline=version?.sections.map(s=>[s.title,...s.questions.map(q=>q.text)].join('\n')).join('\n\n');
  return <details className="wp-panel" onToggle={e=>{if(e.currentTarget.open && !catalog.length && !loading)void load()}}><summary>Published consultation templates</summary>
    <label>Template <select defaultValue="" disabled={loading} onChange={e=>{if(e.target.value)void load(e.target.value);else setSelected(null)}}><option value="">Choose a template</option>{catalog.map(t=><option value={t.id} key={t.id}>{t.name}</option>)}</select></label>
    {loading && <p>Loading…</p>}{error && <p role="alert">{error}</p>}
    {version && <><p>{selected?.name} · Version {version.versionNumber}</p><pre style={{whiteSpace:'pre-wrap'}}>{outline}</pre>{insert && outline && <button onClick={()=>insert(selected?.name+' · v'+version.versionNumber+'\n'+outline)}>Append prompts to visit brief</button>}</>}
    {!loading && !catalog.length && !error && <p>No published templates available.</p>}</details>
}
