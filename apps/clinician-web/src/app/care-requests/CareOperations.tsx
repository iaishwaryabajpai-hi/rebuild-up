'use client';

import { useEffect, useRef, useState } from 'react';
import { ReportReview } from './ReportReview';
import { useClinicianAuth } from '../../context/ClinicianAuthContext';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

interface CareDocument {
  id: string;
  filename: string;
  reviewedAt: string | null;
}

interface RefundRequest {
  id: string;
  amount: number;
  reason: string;
  status: string;
  payment: { currency: string; order: { orderNumber: string } };
}

export function CareOperations({ requestId, canReviewDocuments, canProcessRefunds }: {
  requestId: string;
  canReviewDocuments: boolean;
  canProcessRefunds: boolean;
}) {
  const { authFetch } = useClinicianAuth();
  const fetchRef = useRef(authFetch);
  fetchRef.current = authFetch;
  const [documents, setDocuments] = useState<CareDocument[]>([]);
  const [refunds, setRefunds] = useState<RefundRequest[]>([]);
  const [error, setError] = useState('');
  const [extracted,setExtracted]=useState<Record<string,string>>({});
  const [published,setPublished]=useState('');
  const [busy, setBusy] = useState(false);

  async function request(path: string, method = 'GET') {
    const response = await fetchRef.current(`${API_BASE}/care-operations/${requestId}/${path}`, { method, cache: 'no-store' });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(Array.isArray(data.message) ? data.message.join(' ') : data.message || 'This action could not be completed.');
    }
    return response;
  }

  useEffect(() => {
    let active = true;
    async function refresh() {
      try {
        if (canReviewDocuments) {
          const rows = await (await request('documents')).json();
          if (active) setDocuments(rows);
        }
        if (canProcessRefunds) {
          const rows = await (await request('refunds')).json();
          if (active) setRefunds(rows);
        }
      } catch (err) {
        if (active) setError((err as Error).message);
      }
    }
    void refresh();
    const timer = window.setInterval(refresh, 20000);
    return () => { active = false; window.clearInterval(timer); };
  }, [requestId, canReviewDocuments, canProcessRefunds]);

  async function run(action: () => Promise<void>) {
    setError('');
    setBusy(true);
    try {
      await action();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function download(document: CareDocument) {
    void run(async () => {
      const response = await request(`documents/${document.id}`);
      const url = URL.createObjectURL(await response.blob());
      const link = window.document.createElement('a');
      link.href = url;
      link.download = document.filename;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }

  function review(document: CareDocument) {
    void run(async () => {
      const updated: CareDocument = await (await request(`documents/${document.id}/review`, 'PUT')).json();
      setDocuments(current => current.map(item => item.id === updated.id ? updated : item));
    });
  }

  function processRefund(refund: RefundRequest) {
    if (refund.status === 'REQUESTED' && !window.confirm(`Approve this refund for order ${refund.payment.order.orderNumber}?`)) return;
    void run(async () => {
      try {
        await request(`refunds/${refund.id}/process`, 'POST');
      } finally {
        setRefunds(await (await request('refunds')).json());
      }
    });
  }

  return <div>
    {error && <p role="alert">{error}</p>}
    {canReviewDocuments && <section>
      <h3>Shared documents</h3>
      <label>Upload report (PDF, JPEG or PNG, up to 5 MB)
        <input type="file" disabled={busy} accept="application/pdf,image/jpeg,image/png" onChange={event=>{
          const file=event.target.files?.[0];event.target.value='';
          if (!file) return;
          void run(async()=>{
            if(file.size>5*1024*1024) throw new Error('Choose a file under 5 MB.');
            const form=new FormData();form.append('file',file);
            const response=await fetchRef.current(API_BASE+'/care-operations/'+requestId+'/documents',{method:'POST',body:form});
            const data=await response.json();
            if(!response.ok) throw new Error(data.message || 'Upload failed.');
            setDocuments(current=>[data,...current.filter(item=>item.id!==data.id)]);
          });
        }}/>
      </label>
      {documents.length === 0 && <p>No documents shared.</p>}
      <ul>
        {documents.map(document => <li key={document.id} style={{ marginBottom: 8, overflowWrap: 'anywhere' }}>
          {document.filename} · {document.reviewedAt ? 'Reviewed' : 'Awaiting review'}{' '}
          <button type="button" disabled={busy} onClick={() => download(document)}>Download</button>{' '}
          <button disabled={busy} onClick={()=>void run(async()=>{
            const response=await request('documents/'+document.id+'/extract','POST');
            const result=await response.json();setExtracted(old=>({...old,[document.id]:result.text || 'No readable text found.'}));
          })}>Extract report text</button>
          {extracted[document.id] && <details open><summary>Extracted text for clinician review</summary><pre style={{whiteSpace:'pre-wrap',maxHeight:300,overflow:'auto'}}>{extracted[document.id]}</pre></details>}
          <ReportReview key={document.id + (extracted[document.id] || '')} text={extracted[document.id] || ''} busy={busy} publish={async results=>{
            setBusy(true);setError('');setPublished('');
            try {
              const response=await fetchRef.current(API_BASE+'/care-operations/'+requestId+'/documents/'+document.id+'/results',{
                method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({results})});
              if(!response.ok) throw new Error((await response.json()).message || 'Results could not be published.');
              setDocuments(current=>current.map(d=>d.id===document.id?{...d,reviewedAt:new Date().toISOString()}:d));
              setPublished(document.id);
            } catch(error) {
              setError(error instanceof Error ? error.message : 'Results could not be published.');throw error;
            } finally {setBusy(false);}
          }}/>
          {published===document.id && <p role="status">Verified results published to the patient chart.</p>}
          {!document.reviewedAt && <button type="button" disabled={busy} onClick={() => review(document)}>Mark reviewed</button>}
        </li>)}
      </ul>
    </section>}
    {canProcessRefunds && <section>
      <h3>Refund requests</h3>
      {refunds.length === 0 && <p>No refund requests.</p>}
      <ul>
        {refunds.map(refund => <li key={refund.id} style={{ marginBottom: 12, overflowWrap: 'anywhere' }}>
          <strong>{refund.payment.order.orderNumber}</strong>{' · '}
          {new Intl.NumberFormat('en-IN', { style: 'currency', currency: refund.payment.currency }).format(refund.amount)}{' · '}
          {refund.status.toLowerCase()}
          <p>{refund.reason}</p>
          {['REQUESTED', 'PROCESSING', 'INITIATED'].includes(refund.status) && (
            <button type="button" disabled={busy} onClick={() => processRefund(refund)}>{refund.status === 'REQUESTED' ? 'Approve and send to Razorpay' : 'Check Razorpay status'}</button>
          )}
        </li>)}
      </ul>
    </section>}
  </div>;
}
