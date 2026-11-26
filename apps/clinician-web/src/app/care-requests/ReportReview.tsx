'use client';
import { useState } from 'react';

const fields = {testName:'Biomarker',value:'Result',unit:'Units',referenceMin:'Reference minimum',referenceMax:'Reference maximum'};
type Field = keyof typeof fields;
type Row = Record<Field,string> & {selected:boolean};
const blank:Row = {testName:'',value:'',unit:'',referenceMin:'',referenceMax:'',selected:false};

function candidates(text:string):Row[] {
  const rows:Row[] = [];
  for (const line of text.split(/\r?\n/)) {
    const match = line.trim().match(/^([A-Za-z][\w ()/.,-]{0,100}?)\s*[:\s]\s*(-?\d+(?:\.\d+)?)\s+(%|[a-zA-Zµμ]+\/[a-zA-Zµμ]+|mmHg)(?:\s+\(?(-?\d+(?:\.\d+)?)\s*[-–]\s*(-?\d+(?:\.\d+)?)\)?)?$/);
    if (match) rows.push({...blank,testName:match[1].trim(),value:match[2],unit:match[3],referenceMin:match[4] || '',referenceMax:match[5] || ''});
    if (rows.length === 100) break;
  }
  return rows.length ? rows : [{...blank}];
}

export function ReportReview({text,busy,publish}:{text:string;busy:boolean;publish:(results:object[])=>Promise<void>}) {
  const [rows,setRows] = useState(()=>candidates(text));
  function change(index:number,patch:Partial<Row>) {
    setRows(current=>current.map((row,i)=>i===index?{...row,...patch}:row));
  }
  return <details open={!!text}><summary>Review and publish lab results</summary>
    <form onSubmit={async event=>{
      event.preventDefault();
      const date = String(new FormData(event.currentTarget).get('collection'));
      const results = rows.filter(row=>row.selected).map(row=>({
        testName:row.testName,unit:row.unit,value:Number(row.value),collectedAt:new Date(date).toISOString(),
        referenceMin:row.referenceMin ? Number(row.referenceMin) : undefined,
        referenceMax:row.referenceMax ? Number(row.referenceMax) : undefined,
      }));
      try { await publish(results); setRows(current=>current.filter(row=>!row.selected)); } catch { /* Parent displays the request error. */ }
    }}>
      <p>Compare each value with the original report. Select the rows verified for this collection.</p>
      <label>Collection time<input required type="datetime-local" name="collection"/></label>
      {rows.map((row,i)=><fieldset key={i} disabled={busy}><legend>Result {i+1}</legend>
        {Object.entries(fields).map(([name,label])=><label key={name}>{label}<input
          required={row.selected && ['testName','unit','value'].includes(name)}
          type={['value','referenceMin','referenceMax'].includes(name)?'number':'text'} step="any"
          value={row[name as Field]} onChange={e=>change(i,{[name]:e.target.value})}/></label>)}
        <label><input type="checkbox" checked={row.selected} onChange={e=>change(i,{selected:e.target.checked})}/>Verified against report</label>
      </fieldset>)}
      <button type="button" disabled={busy || rows.length>=100} onClick={()=>setRows([...rows,{...blank}])}>Add result</button>
      <button disabled={busy || !rows.some(row=>row.selected)}>Publish selected results</button>
    </form></details>;
}
