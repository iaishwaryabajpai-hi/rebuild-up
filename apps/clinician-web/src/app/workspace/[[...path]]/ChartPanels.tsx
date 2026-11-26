'use client';

import { useState } from 'react';

export type ChartEvent = {id:string; category:string; title:string; date?:string; detail?:string};
const timestamp = (date?:string) => date ? new Date(date).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'}) : 'Date unavailable';

export function Timeline({events}: {events:ChartEvent[]}) {
  const [category,setCategory] = useState('All');
  const [limit,setLimit] = useState(12);
  const rows = events.filter(row => category === 'All' || row.category === category)
    .sort((a,b) => (b.date || '').localeCompare(a.date || ''));
  return <section className="wp-panel"><h2>Unified timeline</h2>
    <div className="wp-actions">{['All','Visits','Medications','Vitals','Alerts'].map(item =>
      <button key={item} aria-pressed={item === category} onClick={() => {setCategory(item);setLimit(12)}}>{item}</button>)}</div>
    {rows.slice(0,limit).map(row => <article className="wp-row" key={row.category + row.id}><div><strong>{row.title}</strong><p>{row.detail}</p></div><small>{timestamp(row.date)}</small></article>)}
    {!rows.length && <p className="wp-empty">No recorded events in this view.</p>}
    {rows.length > limit && <button onClick={() => setLimit(limit + 12)}>Show older events</button>}
  </section>;
}

type Reading = {id:string; type?:string; value?:string|number; unit?:string; measuredAt?:string; source?:string};
export function Trends({readings}: {readings:Reading[]}) {
  const groups = new Map<string, Reading[]>();
  for (const r of [...readings].sort((a,b)=>(b.measuredAt || '').localeCompare(a.measuredAt || ''))) {
    if (!r.type || r.value == null) continue;
    const key = r.type + ' ' + (r.unit || '');
    groups.set(key,[...(groups.get(key) || []),r]);
  }
  return <section className="wp-panel"><h2>Measurement trends</h2>
    {groups.size ? <div className="clinical-table"><table><thead><tr>{['Measurement','Previous','Latest','Change','Recorded','Source'].map(label=><th key={label}>{label}</th>)}</tr></thead>
    <tbody>{Array.from(groups.values()).map(([last,prev])=><tr key={last.id}><th>{last.type?.replaceAll('_',' ').toLowerCase()}</th><td>{prev?.value ?? '—'}</td><td>{last.value} {last.unit}</td><td>{prev ? Number((Number(last.value)-Number(prev.value)).toFixed(2)) : '—'}</td><td>{timestamp(last.measuredAt)}</td><td>{last.source?.replaceAll('_',' ')}</td></tr>)}</tbody></table></div>
    : <p className="wp-empty">No measurements recorded.</p>}</section>;
}

export type Comparison = {completedAt:string|null;before:Reading[];after:Reading[]};
export function VisitComparison({data}:{data?:Comparison}) {
  const key = (r:Reading)=>JSON.stringify([r.type,r.unit]);
  const baseline = new Map(data?.before.map(r=>[key(r),r]));
  const current = new Map(data?.after.map(r=>[key(r),r]));
  const format = (r?:Reading)=>r ? <>{r.value} {r.unit}<br/><small>{timestamp(r.measuredAt)} · {r.source?.replaceAll('_',' ')}</small></> : '—';
  return <section className="wp-panel"><h2>Since the last completed visit</h2>
    {data?.completedAt ? <><p>Visit completed {timestamp(data.completedAt)}</p>
      {baseline.size || current.size ? <div className="clinical-table"><table><thead><tr>
        {['Measurement','At visit close','Latest since visit','Change'].map(label=><th key={label}>{label}</th>)}
      </tr></thead><tbody>{Array.from(new Set([...current.keys(),...baseline.keys()])).map(k=>{
        const previous=baseline.get(k), latest=current.get(k);
        const delta=previous && latest ? Number((Number(latest.value)-Number(previous.value)).toFixed(2)) : null;
        return <tr key={k}><th>{(latest || previous)?.type?.replaceAll('_',' ')}</th><td>{format(previous)}</td><td>{format(latest)}</td>
          <td>{delta==null?'—':(delta>0?'+':'')+delta+' '+latest?.unit}</td></tr>;
      })}</tbody></table></div> : <p>No measurements recorded.</p>}</> :
      <p>{data?'The first completed visit will establish a comparison date.':'Comparison unavailable.'}</p>}</section>;
}
