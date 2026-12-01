'use client';
import {useState} from 'react';
import {useClinicianAuth} from '../../../context/ClinicianAuthContext';
const base=(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1')+'/visits/templates';
type Template={id:string;name:string;status:string;versions:{versionNumber:number;status:string;sections:{title:string;questions:{text:string}[]}[]}[]};

export function VisitTemplates({insert, orderSet = false}:{insert?:(text:string)=>void; orderSet?:boolean}) {
  const {authFetch}=useClinicianAuth();
  const [catalog,setCatalog]=useState<Template[]>([]),[selected,setSelected]=useState<Template|null>(null);
  const [included, setIncluded] = useState<string[]>([]);
  const [loading,setLoading]=useState(false),[error,setError]=useState('');
  async function load(id?:string){
    setError('');setLoading(true);setSelected(null);
    try{
      const response=await authFetch(id?base+'/'+id:base+'?formType='+(orderSet ? 'ORDER_SET' : 'VISIT'));
      if(!response.ok)throw new Error('Template unavailable.');
      const result=await response.json();
      if(id){
        setSelected(result);
        setIncluded(result.versions.find((version: Template['versions'][number]) => version.status === 'ACTIVE')?.sections.map((section: {title:string}) => section.title) || []);
      }else setCatalog(result.filter((t:Template)=>t.status==='ACTIVE'));
    }catch(e){setError((e as Error).message)}finally{setLoading(false)}
  }
  const version=selected?.versions.find(v=>v.status==='ACTIVE');
  const outline=version?.sections.filter(section => !orderSet || included.includes(section.title)).map(s=>[s.title,...s.questions.map(q=>q.text)].join('\n')).join('\n\n');
  return <details className="wp-panel" onToggle={e=>{if(e.currentTarget.open && !catalog.length && !loading)void load()}}><summary>{orderSet ? 'Use a clinical order set' : 'Published consultation templates'}</summary>
    <label>{orderSet ? 'Published order set' : 'Template'} <select defaultValue="" disabled={loading} onChange={e=>{if(e.target.value)void load(e.target.value);else setSelected(null)}}><option value="">Choose a template</option>{catalog.map(t=><option value={t.id} key={t.id}>{t.name}</option>)}</select></label>
    {loading && <p>Loading…</p>}{error && <p role="alert">{error}</p>}
    {version && <><p>{selected?.name} · Version {version.versionNumber}</p>
      {orderSet ? <fieldset><legend>Include in visit plan</legend>
        {version.sections.map(section => <div key={section.title}><label>
          <input type="checkbox" checked={included.includes(section.title)}
            onChange={event => setIncluded(current => event.target.checked ? [...current, section.title] : current.filter(title => title !== section.title))} />
          {section.title}</label><p style={{whiteSpace:'pre-wrap'}}>{section.questions.map(question => question.text).join('\n')}</p></div>)}
        <p>Use the patient chart to place the orders you approve.</p>
      </fieldset> : <pre style={{whiteSpace:'pre-wrap'}}>{outline}</pre>}
      {insert && <button type="button" disabled={!outline} onClick={()=>insert(selected?.name+' · v'+version.versionNumber+'\n'+outline)}>
        {orderSet ? 'Add selected items to visit plan' : 'Append prompts to visit brief'}</button>}
    </>}
    {!loading && !catalog.length && !error && <p>{orderSet ? 'No published order sets available.' : 'No published templates available.'}</p>}</details>
}
