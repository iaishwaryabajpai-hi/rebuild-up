'use client';

import { useState, type FormEvent } from 'react';
import { useClinicianAuth } from '../../../context/ClinicianAuthContext';

const endpoint = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1') + '/visits/templates';

type CatalogEntry = { id: string; name?: string; description?: string; status?: string };
type Version = { versionNumber: number; status: string; sections: {title: string; questions: {text:string}[]}[] };
type Template = CatalogEntry & {authorId: string; versions: Version[]};

export function TemplateLibrary({ entries, refresh }: { entries: CatalogEntry[]; refresh: () => void }) {
  const { authFetch, user } = useClinicianAuth();
  const [selected, setSelected] = useState<Template | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [questions, setQuestions] = useState('');
  const canWrite = ['CLINICIAN','MEDICAL_ADMIN','SUPER_ADMIN'].includes(user?.role || '');
  const latest = selected?.versions[0];

  async function request(path: string, options?: RequestInit) {
    const response = await authFetch(endpoint + path, options);
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'The template could not be loaded.');
    return data;
  }
  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    try { await action(); }
    catch (error) { setError((error as Error).message); }
    finally { setBusy(false); }
  }
  function create(event: FormEvent) {
    event.preventDefault();
    const prompts = questions.split('\n').map(line => line.trim()).filter(Boolean);
    if (!prompts.length || !name.trim()) {setError('Enter a name and at least one prompt.'); return;}
    void run(async () => {
      const draft = await request('', { method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({name:name.trim(),description:description.trim(),formType:'VISIT',sections:[{
          title:'Consultation prompts',order:1,questions:prompts.map((text,order)=>({text,order,type:'FREE_TEXT',required:false})),
        }]}) });
      setSelected(draft);
      setEditing(false);
      refresh();
    });
  }
  return <section className="wp-panel"><h2>Consultation templates</h2>
    {error && <p role="alert">{error}</p>}
    {entries.map(item => <div className="wp-row" key={item.id}><div><strong>{item.name}</strong><p>{item.description}</p></div>
      <span>{item.status}</span><button disabled={busy} onClick={()=>void run(async()=>{setSelected(await request('/'+item.id));setEditing(false);})}>Preview {item.name}</button></div>)}
    {!entries.length && <p>No templates to display.</p>}
    {canWrite && <button disabled={busy} onClick={()=>{setName('');setDescription('');setQuestions('');setEditing(true);}}>New template</button>}
    {editing && <form className="wp-message" onSubmit={create}>
      <label>Template name<input required maxLength={120} value={name} onChange={e=>setName(e.target.value)}/></label>
      <label>Description<textarea maxLength={1000} value={description} onChange={e=>setDescription(e.target.value)}/></label>
      <label>Consultation prompts, one per line<textarea required maxLength={8000} rows={5} value={questions} onChange={e=>setQuestions(e.target.value)}/></label>
      <button disabled={busy}>Save template draft</button><button type="button" disabled={busy} onClick={()=>setEditing(false)}>Cancel</button></form>}
    {!editing && selected && latest && <article><h3>{selected.name}</h3><p>Version {latest.versionNumber} · {latest.status}</p>
      {latest.sections.map((section,index)=><div key={index}><h4>{section.title}</h4><ul>{section.questions.map((q,i)=><li key={i}>{q.text}</li>)}</ul></div>)}
      {canWrite && <button disabled={busy} onClick={()=>{setName((selected.name || '')+' copy');setDescription(selected.description || '');setQuestions(latest.sections.flatMap(s=>s.questions.map(q=>q.text)).join('\n'));setEditing(true);}}>Copy prompts to a new template</button>}
      {canWrite && latest.status==='DRAFT' && (selected.authorId===user?.id || user?.role!=='CLINICIAN') &&
        <button disabled={busy} onClick={()=>void run(async()=>{
          await request('/'+selected.id+'/approve',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({versionNumber:latest.versionNumber})});
          setSelected(await request('/'+selected.id));refresh();
        })}>Publish reviewed version</button>}
    </article>}
  </section>;
}
