'use client';

import { useState, type FormEvent } from 'react';
import { useClinicianAuth } from '../../../context/ClinicianAuthContext';

const endpoint = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1') + '/visits/templates';

type CatalogEntry = { formType?: string; id: string; name?: string; description?: string; status?: string };
type Version = { versionNumber: number; status: string; sections: {title: string; questions: {text:string}[]}[] };
type Template = CatalogEntry & {authorId: string; versions: Version[]};

const types = { VISIT: 'Consultation templates', MESSAGE: 'Message templates', HANDOUT: 'Patient handouts', ORDER_SET: 'Clinical order sets' };
type LibraryType = keyof typeof types;
const orderCategories = ['Labs', 'Care tasks', 'Movement', 'Medications'] as const;

export function TemplateLibrary({ entries, refresh }: { entries: CatalogEntry[]; refresh: () => void }) {
  const { authFetch, user } = useClinicianAuth();
  const [type, setType] = useState<LibraryType>('VISIT');
  const [selected, setSelected] = useState<Template | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [questions, setQuestions] = useState('');
  const [orderItems, setOrderItems] = useState<Record<string, string>>({});
  const canWrite = ['CLINICIAN','MEDICAL_ADMIN','SUPER_ADMIN'].includes(user?.role || '');
  const latest = selected?.versions[0];
  const visible = entries.filter(entry => (entry.formType || 'VISIT') === type);
  const orderSet = type === 'ORDER_SET';
  const material = type === 'MESSAGE' || type === 'HANDOUT';
  const limit = type === 'MESSAGE' ? 2000 : 8000;
  const content = latest?.sections.flatMap(section => section.questions.map(question => question.text)).join('\n') || '';

  function downloadHandout() {
    const url = URL.createObjectURL(new Blob([selected?.name + '\n\n' + content], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = (selected?.name || 'Patient handout').replace(/[^\p{L}\p{N} _-]/gu, '').trim() + '.txt';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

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
    const prompts = material ? [questions.trim()].filter(Boolean) : questions.split('\n').map(line => line.trim()).filter(Boolean);
    const sections = orderSet ? orderCategories.flatMap((title, order) => {
      const text = orderItems[title]?.trim();
      return text ? [{ title, order, questions: [{ text, order: 0, type: 'FREE_TEXT', required: false }] }] : [];
    }) : [{ title: material ? types[type] : 'Consultation prompts', order: 1,
      questions: prompts.map((text, order) => ({ text, order, type: 'FREE_TEXT', required: false })) }];
    if (!sections.some(section => section.questions.length) || !name.trim()) {setError('Enter a name and some content.'); return;}
    void run(async () => {
      const draft = await request('', { method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({name:name.trim(),description:description.trim(),formType:type,sections}) });
      setSelected(draft);
      setEditing(false);
      refresh();
    });
  }
  return <section className="wp-panel"><h2>Library templates</h2>
    <div className="wp-actions" aria-label="Template type">{(Object.keys(types) as LibraryType[]).map(key =>
      <button key={key} type="button" disabled={busy} aria-pressed={type === key} onClick={() => {
        setType(key); setSelected(null); setEditing(false); setError('');
      }}>{types[key]}</button>)}</div>
    {error && <p role="alert">{error}</p>}
    {visible.map(item => <div className="wp-row" key={item.id}><div><strong>{item.name}</strong><p>{item.description}</p></div>
      <span>{item.status}</span><button disabled={busy} onClick={()=>void run(async()=>{setSelected(await request('/'+item.id));setEditing(false);})}>Preview {item.name}</button></div>)}
    {!visible.length && <p>No templates to display.</p>}
    {canWrite && <button disabled={busy} onClick={()=>{setName('');setDescription('');setQuestions('');setOrderItems({});setEditing(true);}}>New template</button>}
    {editing && <form className="wp-message" onSubmit={create}>
      <label>Template name<input required maxLength={120} value={name} onChange={e=>setName(e.target.value)}/></label>
      <label>Description<textarea maxLength={1000} value={description} onChange={e=>setDescription(e.target.value)}/></label>
      {orderSet ? orderCategories.map(category => <label key={category}>{category}
        <textarea rows={3} maxLength={1500} value={orderItems[category] || ''}
          onChange={event => setOrderItems({ ...orderItems, [category]: event.target.value })} />
      </label>) : <label>{material ? 'Content' : 'Consultation prompts, one per line'}<textarea required maxLength={limit} rows={5} value={questions} onChange={e=>setQuestions(e.target.value)}/></label>}
      <button disabled={busy}>Save template draft</button><button type="button" disabled={busy} onClick={()=>setEditing(false)}>Cancel</button></form>}
    {!editing && selected && latest && <article><h3>{selected.name}</h3><p>Version {latest.versionNumber} · {latest.status}</p>
      {material ? <p style={{ whiteSpace: 'pre-wrap' }}>{content}</p> : latest.sections.map((section,index)=><div key={index}><h4>{section.title}</h4><ul>{section.questions.map((q,i)=><li key={i}>{q.text}</li>)}</ul></div>)}
      {canWrite && <button disabled={busy} onClick={()=>{setName((selected.name || '')+' copy');setDescription(selected.description || '');setQuestions(content);setOrderItems(Object.fromEntries(latest.sections.map(section=>[section.title,section.questions.map(question=>question.text).join('\n')])));setEditing(true);}}>Duplicate to edit</button>}
      {orderSet && latest.status === 'ACTIVE' && <p>Available under Notes in Guided visit.</p>}
      {type === 'HANDOUT' && latest.status === 'ACTIVE' && <button type="button" onClick={downloadHandout}>Download handout</button>}
      {material && latest.status === 'ACTIVE' && <p>{type === 'MESSAGE' || content.length <= 2000
        ? 'Available in the patient message composer.' : 'Download this handout to share it in full.'}</p>}
      {canWrite && latest.status==='DRAFT' && (selected.authorId===user?.id || user?.role!=='CLINICIAN') &&
        <button disabled={busy} onClick={()=>void run(async()=>{
          await request('/'+selected.id+'/approve',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({versionNumber:latest.versionNumber})});
          setSelected(await request('/'+selected.id));refresh();
        })}>Publish reviewed version</button>}
    </article>}
  </section>;
}
