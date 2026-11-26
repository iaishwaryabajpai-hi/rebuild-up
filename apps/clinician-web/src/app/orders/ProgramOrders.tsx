'use client';

import { exportCsv } from '../../lib/exportCsv';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Package, Search } from 'lucide-react';
import { useClinicianAuth } from '../../context/ClinicianAuthContext';

const api = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

interface ProgramOrder {
  prescriptionId?:string; pharmacy?:{name:string};
  id: string;
  orderNumber: string;
  status: string;
  createdAt?: string;
  total?: number;
  currency?: string;
  items: { title: string; quantity?: number; sku?: string }[];
  patient: { profile: { firstName: string; lastName: string } | null } | null;
  consultation: { scheduledAt: string | null; status: string } | null;
  careRequest?: { id: string; scheduledAt: string | null; callMethod?: string | null } | null;
  payments?: { refunds?:{id:string;status:string}[];status: string; capturedAt?: string | null; razorpayPaymentId?: string | null }[];
  events?: { id: string; toStatus: string; createdAt: string }[];
}

const label = (value: string) => value.toLowerCase().replaceAll('_', ' ');
const displayTime = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' });
const patientName = (order: ProgramOrder) => [order.patient?.profile?.firstName, order.patient?.profile?.lastName].filter(Boolean).join(' ') || 'Patient name unavailable';

export function ProgramOrders({initialOrder = ''}: {initialOrder?: string} = {}) {
  const { authFetch, token,user } = useClinicianAuth();
  const fetchRef = useRef(authFetch);
  fetchRef.current = authFetch;
  const [subscriptions,setSubscriptions]=useState<{id:string;planName:string;status:string}[]>([]);
  const [choices,setChoices]=useState<{genericName:string;strength:string;prescriptions:{id:string;sigText:string}[]}[]>([]);
  const [pharmacies,setPharmacies]=useState<{id:string;name:string;city:string}[]>([]);
  const [routing,setRouting]=useState(false);
  const [routeError,setRouteError]=useState('');
  const [orders, setOrders] = useState<ProgramOrder[] | null>(null);
  const [fields,setFields]=useState(['Patient','Status']);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const [selection, setSelection] = useState(initialOrder);
  const [error, setError] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    setError(false);
    async function load() {
      try {
        const response = await fetchRef.current(api + '/checkout/clinician-orders', { signal: controller.signal, cache: 'no-store' });
        if (!response.ok) throw new Error();
        const records: ProgramOrder[] = await response.json();
        if (!controller.signal.aborted) setOrders(records);
        if(records.some(o=>o.status==='RX_APPROVED' && o.prescriptionId)){
          const res=await fetchRef.current(api+'/checkout/pharmacies',{signal:controller.signal});
          if(!res.ok) throw new Error();
          const rows=await res.json();if(!controller.signal.aborted)setPharmacies(rows);
        }
      } catch {
        if (!controller.signal.aborted) setError(true);
      }
    }
    void load();
    return () => controller.abort();
  }, [token, refresh]);

  const statuses = Array.from(new Set(orders?.map(order => order.status)));
  const matching = orders?.filter(order => (!filter || filter === order.status) &&
    [order.orderNumber, patientName(order), ...order.items.map(item => [item.title, item.sku].join(' '))].join(' ').toLowerCase().includes(search.trim().toLowerCase()));
  const selected = orders?.find(order => order.id === selection);
  useEffect(()=>{
    setChoices([]);setRouteError('');
    if(!selected || selected.status!=='CONSULT_COMPLETED' || user?.role!=='CLINICIAN') return;
    const abort=new AbortController();
    fetchRef.current(api+'/checkout/order/'+selected.id+'/prescriptions',{signal:abort.signal}).then(async r=>{
      if(!r.ok)throw new Error();const data=await r.json();if(!abort.signal.aborted)setChoices(data);
    }).catch(()=>{if(!abort.signal.aborted)setRouteError('Prescription choices unavailable.')});
    return ()=>abort.abort();
  },[selected?.id,selected?.status,user?.role]);
  useEffect(()=>{
    setSubscriptions([]);
    if(!selected || user?.role!=='MEDICAL_ADMIN') return;
    const abort=new AbortController();
    fetchRef.current(api+'/care-operations/orders/'+selected.id+'/subscriptions',{signal:abort.signal}).then(async response=>{
      if(!response.ok) throw new Error();
      const rows=await response.json();if(!abort.signal.aborted)setSubscriptions(rows);
    }).catch(()=>{if(!abort.signal.aborted)setRouteError('Linked subscriptions unavailable.');});
    return ()=>abort.abort();
  },[selected?.id,user?.role,refresh]);
  const scheduled = selected?.careRequest ? selected.careRequest.scheduledAt : selected?.consultation?.scheduledAt;

  return <div className="programs-orders">
    <div className="programs-toolbar">
      <label className="wp-search"><Search size={17} /><input type="search" aria-label="Search orders" placeholder="Order, patient, plan, or SKU" value={search} onChange={event => setSearch(event.target.value)} /></label>
      <label>Status <select value={filter} onChange={event => setFilter(event.target.value)}><option value="">All statuses</option>{statuses.map(status => <option key={status} value={status}>{label(status)}</option>)}</select></label>
      <button disabled={!matching?.length} onClick={()=>exportCsv('program-orders.csv',[
        ['Order','Created','Patient','Plan','Billing status','Fulfillment status'],
        ...(matching || []).map(o=>[o.orderNumber,o.createdAt || '',patientName(o),o.items.map(i=>i.title).join(', '),o.payments?.map(p=>p.status).join(', ') || '',o.status])
      ])}>Export CSV</button>
      <button onClick={() => setRefresh(value => value + 1)}>Refresh</button>
    </div>
    <details className="wp-panel"><summary>Configure order list</summary>{['Patient','Status','Plan','Billing','Consultation'].map(field=><label key={field} style={{marginRight:12}}><input type="checkbox" checked={fields.includes(field)} onChange={()=>setFields(prev=>prev.includes(field)?prev.filter(f=>f!==field):[...prev,field])}/>{field}</label>)}</details>
    {error && <p role="alert">Orders could not be loaded. Use Refresh to try again.</p>}
    {!orders && !error && <p role="status">Loading program orders…</p>}
    {matching?.length === 0 && <p>{orders?.length ? 'No orders match these filters.' : 'No program orders available.'}</p>}
    <div className="programs-order-layout">
      <ul className="programs-request-list">{matching?.map(order => <li key={order.id}>
        <button aria-pressed={selection === order.id} onClick={() => setSelection(order.id)}>
          <Package size={16} /><strong>{order.orderNumber}</strong>
          <span>{fields.map(field=>field==='Patient'?patientName(order):field==='Status'?label(order.status):field==='Plan'?order.items.map(i=>i.title).join(', '):field==='Billing'?order.payments?.map(p=>label(p.status)).join(', ') || 'No payment record':order.consultation?.status || 'No consultation').join(' · ')}</span>
        </button>
      </li>)}</ul>
      {selected && <article className="programs-detail">
        <span className="wp-tag">{label(selected.status)}</span>
        <h2>{selected.orderNumber}</h2><p>{patientName(selected)}</p>
        {user?.role==='CLINICIAN' && selected.status==='CONSULT_COMPLETED' && <form key={selected.id} onSubmit={async e=>{
          e.preventDefault();const prescriptionId=new FormData(e.currentTarget).get('rx');setRouting(true);setRouteError('');
          try{const r=await fetchRef.current(api+'/checkout/order/'+selected.id+'/approve-prescription',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prescriptionId})});if(!r.ok)throw new Error((await r.json()).message || 'Approval failed.');setRefresh(v=>v+1)}
          catch(err){setRouteError((err as Error).message)}finally{setRouting(false)}
        }}><label>Signed prescription<select required name="rx" defaultValue=""><option value="">Select current prescription</option>{choices.flatMap(m=>m.prescriptions.map(rx=><option key={rx.id} value={rx.id}>{m.genericName} {m.strength} · {rx.sigText}</option>))}</select></label><button disabled={routing || !choices.some(m=>m.prescriptions.length)}>Approve for this order</button></form>}
        {selected.pharmacy && <p>Assigned pharmacy · {selected.pharmacy.name}</p>}
        {selected.prescriptionId && selected.status==='RX_APPROVED' && <form key={selected.id} onSubmit={async event=>{
          event.preventDefault();const pharmacyId=new FormData(event.currentTarget).get('pharmacy');setRouting(true);setRouteError('');
          try{const response=await fetchRef.current(api+'/checkout/order/'+selected.id+'/pharmacy',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pharmacyId})});
          if(!response.ok) throw new Error((await response.json()).message || 'Routing failed.');setRefresh(v=>v+1);
          }catch(err){setRouteError((err as Error).message)}finally{setRouting(false)}
        }}><label>Dispensing pharmacy<select name="pharmacy" defaultValue="" required><option value="">Choose an active pharmacy</option>{pharmacies.map(p=><option key={p.id} value={p.id}>{p.name} · {p.city}</option>)}</select></label><button disabled={routing || !pharmacies.length}>Route for pharmacist review</button></form>}
        <h3>Order items</h3>
        <ul>{selected.items.map((item, index) => <li key={index}>{item.title}{item.quantity != null && ' × ' + item.quantity}</li>)}</ul>
        {selected.total != null && <p><strong>Total</strong> {new Intl.NumberFormat('en-IN', { style: 'currency', currency: selected.currency || 'INR' }).format(selected.total)}</p>}
        {selected.createdAt && <p><strong>Placed</strong> {displayTime.format(new Date(selected.createdAt))} IST</p>}
        <h3>Payment</h3>
        <p>{selected.payments?.[0] ? label(selected.payments[0].status) : 'Payment status unavailable'}</p>
        {selected.payments?.[0]?.razorpayPaymentId && <p>Payment reference <code>{selected.payments[0].razorpayPaymentId}</code></p>}
        {selected.payments?.[0]?.refunds?.length ? <>
          <p>Refund · {label(selected.payments[0].refunds[0].status)}</p>
          {user?.role === 'MEDICAL_ADMIN' && selected.careRequest && ['REQUESTED', 'PROCESSING', 'INITIATED'].includes(selected.payments[0].refunds[0].status) && (
            <button type="button" disabled={routing} onClick={async () => {
              setRouting(true);
              setRouteError('');
              try {
                const response = await fetchRef.current(api + '/care-operations/' + selected.careRequest!.id + '/refunds/' + selected.payments![0].refunds![0].id + '/process', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                });
                if (!response.ok) throw new Error((await response.json()).message || 'Refund processing failed.');
                setRefresh(value => value + 1);
              } catch (error) {
                setRouteError(error instanceof Error ? error.message : 'Refund processing failed.');
              } finally {
                setRouting(false);
              }
            }}>Approve &amp; process refund</button>
          )}
        </> :
          selected.careRequest && selected.payments?.[0]?.status==='CAPTURED' && ['CLINICIAN','MEDICAL_ADMIN'].includes(user?.role || '') &&
          <details key={selected.id}><summary>Request order refund</summary><form onSubmit={async event=>{
            event.preventDefault();setRouting(true);setRouteError('');
            const reason=String(new FormData(event.currentTarget).get('reason') || '').trim();
            try {
              const response=await fetchRef.current(api+'/care-operations/'+selected.careRequest!.id+'/orders/'+selected.id+'/refund',{
                method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({reason})});
              if(!response.ok) throw new Error((await response.json()).message || 'Refund request failed.');
              setRefresh(value=>value+1);
            }catch(error){setRouteError(error instanceof Error ? error.message : 'Refund request failed.');}
            finally{setRouting(false);}
          }}><label>Reason for refund<textarea name="reason" required maxLength={500}/></label>
          <button disabled={routing}>Send for medical admin approval</button></form></details>}
        {subscriptions.map(sub=><section key={sub.id}><h3>{sub.planName} subscription</h3><p>{label(sub.status)}</p>
          {['ACTIVE','PAUSED'].includes(sub.status) && <form onSubmit={async event=>{
            event.preventDefault();
            const reason=String(new FormData(event.currentTarget).get('reason') || '').trim();
            if(!reason || !window.confirm('Cancel '+sub.planName+' immediately and stop future billing?'))return;
            setRouting(true);setRouteError('');
            try {
              const response=await fetchRef.current(api+'/care-operations/orders/'+selected.id+'/subscriptions/'+sub.id+'/cancel',{
                method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({reason})});
              if(!response.ok)throw new Error((await response.json()).message || 'Cancellation failed.');
              setRefresh(value=>value+1);
            } catch(error){setRouteError(error instanceof Error?error.message:'Cancellation failed.');}
            finally{setRouting(false);}
          }}><label>Cancellation reason<textarea required name="reason" maxLength={500}/></label><button disabled={routing}>Cancel subscription</button></form>}
        </section>)}
        {routeError && <p role="alert">{routeError}</p>}
        <h3>Consultation</h3>
        <p>{scheduled ? [displayTime.format(new Date(scheduled)) + ' IST', selected.careRequest?.callMethod && label(selected.careRequest.callMethod)].filter(Boolean).join(' · ') : 'No appointment time recorded.'}</p>
        {selected.careRequest ? <Link className="wp-primary" href={'/workspace/programs/queue/' + encodeURIComponent(selected.careRequest.id)}>Open consultation request <ArrowUpRight size={15} /></Link> :
          <p>No accessible consultation request is linked to this order.</p>}
        {!!selected.events?.length && <section>
          <h3>Order history</h3>
          <ol>{selected.events.map(event => <li key={event.id}>{label(event.toStatus)} · {displayTime.format(new Date(event.createdAt))} IST</li>)}</ol>
        </section>}
      </article>}
    </div>
  </div>;
}
