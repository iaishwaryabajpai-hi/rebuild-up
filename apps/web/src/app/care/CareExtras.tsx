'use client';

import { FormEvent, useEffect, useState } from 'react';

interface DocumentInfo {
  id: string;
  filename: string;
  reviewedAt: string | null;
}

interface RefundInfo {
  id: string;
  orderId: string;
  status: string;
  payment: { order: { orderNumber: string } };
}

type RefundOrder = { id: string; orderNumber: string; payments?: readonly unknown[] };
const refundLabels: Record<string, string> = {
  REQUESTED: 'Awaiting review', INITIATED: 'Submitted to Razorpay', PROCESSING: 'Processing',
  PROCESSED: 'Refunded', FAILED: 'Refund failed',
};
const panel = 'rounded-2xl border border-white/15 bg-[#101e15] p-5 sm:p-8';
const button = 'inline-flex rounded-xl border border-[#496454] px-4 py-2 text-sm font-medium text-[#d2ebc9] hover:bg-[#203929] disabled:opacity-50';

async function operation(path: string, method = 'GET', payload?: FormData | Record<string, unknown>) {
  const upload = payload instanceof FormData;
  const token = localStorage.getItem('rebuildup_auth_token');
  const response = await fetch(`/api/care-operations/${path}`, {
    method,
    headers: { Authorization: `Bearer ${token || ''}`, ...(!upload ? { 'Content-Type': 'application/json' } : {}) },
    body: upload ? payload : payload ? JSON.stringify(payload) : undefined,
    cache: 'no-store',
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(Array.isArray(data.message) ? data.message.join(' ') : data.message || 'This action could not be completed.');
  }
  return response;
}

export function VideoRoomButton({ requestId }: { requestId: string }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function join() {
    setBusy(true);
    setError('');
    try {
      const { url } = await (await operation(`${requestId}/video`, 'POST')).json();
      window.location.assign(url);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return <div>
    <button type="button" className={button} onClick={join} disabled={busy}>{busy ? 'Opening…' : 'Join private video call'}</button>
    {error && <p role="alert" className="mt-2 text-sm text-rose-200">{error}</p>}
  </div>;
}

export function CareExtras({ requestId, orders, remindEmail, remindSms }: {
  requestId: string;
  orders: RefundOrder[];
  remindEmail: boolean;
  remindSms: boolean;
}) {
  const [documents, setDocuments] = useState<DocumentInfo[]>([]);
  const [refunds, setRefunds] = useState<RefundInfo[]>([]);
  const [email, setEmail] = useState(remindEmail);
  const [sms, setSms] = useState(remindSms);
  const [busy, setBusy] = useState('');
  const [feedback, setFeedback] = useState<{ section: string; error?: string; status?: string }>({ section: '' });
  const [orderId, setOrderId] = useState('');
  const [reason, setReason] = useState('');

  useEffect(() => {
    let active = true;
    async function load(path: 'documents' | 'refunds') {
      try {
        const rows = await (await operation(`${requestId}/${path}`)).json();
        if (!active) return;
        if (path === 'documents') setDocuments(rows);
        else setRefunds(rows);
      } catch (err) {
        if (active) setFeedback({ section: path, error: (err as Error).message });
      }
    }
    void load('documents');
    void load('refunds');
    const timer = window.setInterval(() => { void load('documents'); void load('refunds'); }, 20000);
    return () => { active = false; window.clearInterval(timer); };
  }, [requestId]);

  async function run(section: string, action: () => Promise<string | void>) {
    setFeedback({ section });
    setBusy(section);
    try {
      const status = await action();
      if (status) setFeedback({ section, status });
    } catch (err) {
      setFeedback({ section, error: (err as Error).message });
    } finally {
      setBusy('');
    }
  }

  function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const file = data.get('file');
    void run('documents', async () => {
      if (!(file instanceof File) || file.size === 0 || file.size > 5 * 1024 * 1024) throw new Error('Choose one file up to 5 MB.');
      const document: DocumentInfo = await (await operation(`${requestId}/documents`, 'POST', data)).json();
      setDocuments(current => [document, ...current.filter(item => item.id !== document.id)]);
      form.reset();
      return 'Document uploaded.';
    });
  }

  function download(document: DocumentInfo) {
    void run('documents', async () => {
      const response = await operation(`${requestId}/documents/${document.id}`);
      const url = URL.createObjectURL(await response.blob());
      const link = window.document.createElement('a');
      link.href = url;
      link.download = document.filename;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }

  function saveReminders(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run('reminders', async () => {
      await operation(`${requestId}/reminders`, 'PUT', { email, sms });
      return 'Reminder preferences saved.';
    });
  }

  function requestRefund(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run('refunds', async () => {
      await operation(`${requestId}/orders/${orderId}/refund`, 'POST', { reason });
      setRefunds(await (await operation(`${requestId}/refunds`)).json());
      setOrderId('');
      setReason('');
      return 'Refund request sent to the Care team.';
    });
  }

  function message(section: string) {
    if (feedback.section !== section) return null;
    return feedback.error ? <p role="alert" className="mt-2 text-sm text-rose-200">{feedback.error}</p>
      : feedback.status ? <p role="status" className="mt-2 text-sm text-[#c3dfbb]">{feedback.status}</p> : null;
  }

  const refundableOrders = orders.filter(order => order.payments?.length && !refunds.some(refund => refund.orderId === order.id));

  return <>
    <section className={panel}>
      <h2 className="font-serif text-2xl">Share documents securely</h2>
      <p className="mt-2 text-sm text-white/75">Upload requested lab results or prescriptions for your assigned doctor. PDF, PNG, or JPEG, up to 5 MB per file.</p>
      <form className="mt-4 flex flex-wrap gap-3" onSubmit={upload}>
        <input type="file" name="file" aria-label="Document to upload" accept="application/pdf,image/png,image/jpeg" required className="min-w-0 max-w-full text-sm" />
        <button className={button} disabled={Boolean(busy)}>Upload file</button>
      </form>
      {message('documents')}
      <ul className="mt-4 space-y-2">
        {documents.map(document => <li key={document.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/15 p-3 text-sm">
          <span className="min-w-0 break-all">{document.filename} · {document.reviewedAt ? 'Reviewed' : 'Awaiting review'}</span>
          <button type="button" className={button} disabled={Boolean(busy)} onClick={() => download(document)}>Download</button>
        </li>)}
      </ul>
    </section>
    <section className={panel}>
      <h2 className="font-serif text-2xl">Appointment reminders</h2>
      <p className="mt-2 text-sm text-white/75">Choose how to get a reminder up to 24 hours and again about one hour before a confirmed appointment.</p>
      <form className="mt-4 flex flex-wrap items-center gap-4" onSubmit={saveReminders}>
        <label className="flex items-center gap-2"><input type="checkbox" checked={email} onChange={event => setEmail(event.target.checked)} /> Email</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={sms} onChange={event => setSms(event.target.checked)} /> SMS</label>
        <button className={button} disabled={Boolean(busy)}>Save preferences</button>
      </form>
      {message('reminders')}
    </section>
    <section className={panel}>
      <h2 className="font-serif text-2xl">Refunds</h2>
      <p className="mt-2 text-sm text-white/75">Request a full refund for an eligible captured payment. The Care team reviews the request before it is sent to Razorpay.</p>
      <ul className="mt-4 space-y-2">
        {refunds.map(refund => <li key={refund.id} className="rounded-xl border border-white/15 p-3 text-sm">{refund.payment.order.orderNumber} · {refundLabels[refund.status] || refund.status}</li>)}
      </ul>
      {refundableOrders.length > 0 && <form className="mt-4 flex flex-col items-start gap-3" onSubmit={requestRefund}>
        <label className="text-sm">Order <select required value={orderId} onChange={event => setOrderId(event.target.value)} className="ml-2 rounded-lg border border-white/20 bg-[#14281c] p-2">
          <option value="">Select order</option>
          {refundableOrders.map(order => <option key={order.id} value={order.id}>{order.orderNumber}</option>)}
        </select></label>
        <label className="w-full text-sm">Reason <textarea required maxLength={500} className="mt-1 block w-full rounded-lg border border-white/20 bg-[#14281c] p-2" value={reason} onChange={event => setReason(event.target.value)} /></label>
        <button className={button} disabled={Boolean(busy)}>Request refund</button>
      </form>}
      {message('refunds')}
    </section>
  </>;
}
