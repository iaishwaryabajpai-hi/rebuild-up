'use client';
import { useEffect,useRef,useState } from 'react';
import { useClinicianAuth } from '../context/ClinicianAuthContext';

interface Order {
  id:string;orderNumber:string;status:string;
  patient?:{profile?:{firstName:string;lastName:string;allergiesMed:string[]}};
  prescription?:{sigText:string;medication:{genericName:string;strength:string;formulation:string}};
  items:{id:string;title:string;quantity:number;sku:string}[];
}
export function PharmacyDesk() {
  const {authFetch,logout}=useClinicianAuth();
  const fetchRef=useRef(authFetch);fetchRef.current=authFetch;
  const [orders,setOrders]=useState<Order[]>([]);
  const [revision,refresh]=useState(0),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true),[error,setError]=useState('');
  const api=(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1')+'/pharmacy/orders';
  useEffect(()=>{
    const abort=new AbortController();setLoading(true);
    fetchRef.current(api,{signal:abort.signal,cache:'no-store'}).then(async res=>{
      if(!res.ok)throw new Error('Pharmacy queue unavailable.');
      const rows=await res.json();if(!abort.signal.aborted)setOrders(rows);
    }).catch(err=>{if(!abort.signal.aborted)setError(err.message)}).finally(()=>{if(!abort.signal.aborted)setLoading(false)});
    return ()=>abort.abort();
  },[api,revision]);
  return <main style={{maxWidth:960,margin:'40px auto',padding:'0 20px'}}><header><h1>Pharmacy dispensing</h1><button onClick={()=>{setError('');refresh(v=>v+1)}}>Refresh</button> <button onClick={logout}>Sign out</button></header>
    {error && <p role="alert">{error}</p>}{loading?<p>Loading orders…</p>:!orders.length && !error && <p>No orders assigned to this pharmacy.</p>}
    {orders.map(o=><article key={o.id} style={{padding:'20px 0',borderBottom:'1px solid #bdc9c6'}}><h2>{o.orderNumber} · {o.status.replaceAll('_',' ')}</h2>
      <p>{o.patient?.profile?.firstName} {o.patient?.profile?.lastName}</p><p>Recorded allergies · {o.patient?.profile?.allergiesMed.join(', ') || 'None listed'}</p>
      <strong>{o.prescription?.medication.genericName} {o.prescription?.medication.strength}</strong><p>{o.prescription?.sigText}</p>
      <ul>{o.items.map(i=><li key={i.id}>{i.title} · {i.sku} × {i.quantity}</li>)}</ul>
      {o.status==='PACKED' && <form onSubmit={async e=>{
        e.preventDefault();const data=new FormData(e.currentTarget);
        if(!window.confirm('Record physical courier pickup for '+o.orderNumber+'?'))return;
        setBusy(true);setError('');
        try{const r=await fetchRef.current(api+'/'+o.id+'/dispatch',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({courier:data.get('courier'),tracking:data.get('tracking'),coldChain:data.get('coldChain')==='on'})});
          if(!r.ok)throw new Error((await r.json()).message || 'Handoff failed.');refresh(v=>v+1);
        }catch(err){setError((err as Error).message)}finally{setBusy(false)}
      }}><label>Courier <input name="courier" required maxLength={100}/></label> <label>Tracking number <input name="tracking" required maxLength={120}/></label> <label><input type="checkbox" name="coldChain" defaultChecked/> Temperature-controlled shipment</label> <button disabled={busy}>Record courier handoff</button></form>}
      {o.status==='PHARMACIST_REVIEW' && <form onSubmit={async e=>{
        e.preventDefault();const data=new FormData(e.currentTarget);const decision=data.get('decision');
        if(!window.confirm((decision==='pack'?'Confirm packing and deduct stock for ':'Return prescription for review on ')+o.orderNumber+'?'))return;
        setBusy(true);setError('');
        try{const r=await fetchRef.current(api+'/'+o.id+'/review',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({decision,reason:data.get('reason'),lots:Object.fromEntries(o.items.map(i=>[i.id,data.get('lot-'+i.id)]))})});
          if(!r.ok)throw new Error((await r.json()).message || 'Review failed.');refresh(v=>v+1);
        }catch(err){setError((err as Error).message)}finally{setBusy(false)}
      }}>{o.items.map(i=><label key={i.id} style={{display:'block'}}>Packed lot for {i.title} <input name={'lot-'+i.id} maxLength={120}/></label>)}<label>Decision <select name="decision" required defaultValue=""><option value="">Choose</option><option value="pack">Reviewed and packed</option><option value="return">Return for clinical review</option></select></label> <label>Reason <input name="reason" required maxLength={1000}/></label> <button disabled={busy}>Record review</button></form>}</article>)}</main>;
}
