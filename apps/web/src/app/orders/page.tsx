'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Package, CheckCircle2, ArrowRight, Download, Calendar } from 'lucide-react';
import { SiteHeader } from '../../components/SiteHeader';

interface OrderItem {
  title: string;
}

interface PaymentRecord {
  amount: number;
  currency?: string;
  capturedAt?: string | null;
  razorpayPaymentId?: string | null;
}

interface OrderRecord {
  id: string;
  orderNumber: string;
  status: string;
  total: number;
  currency?: string;
  createdAt?: string;
  shippingPincode?: string;
  items: OrderItem[];
  payments?: PaymentRecord[];
}

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Kolkata',
});

function downloadReceipt(order: OrderRecord) {
  const payment = order.payments?.[0];
  const amount = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: payment?.currency || order.currency || 'INR',
  }).format(payment?.amount ?? order.total);

  const lines = [
    'Rebuild Up Payment Confirmation',
    `Order: ${order.orderNumber}`,
    `Status: ${order.status}`,
    `Items: ${order.items.map((item) => item.title).join(', ')}`,
    `Amount Paid: ${amount}`,
    payment?.capturedAt ? `Captured: ${dateFormatter.format(new Date(payment.capturedAt))} IST` : '',
    payment?.razorpayPaymentId ? `Razorpay Reference: ${payment.razorpayPaymentId}` : '',
    order.shippingPincode ? `Delivery PIN Code: ${order.shippingPincode}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const blobUrl = URL.createObjectURL(new Blob([lines], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = `${order.orderNumber.toLowerCase()}-receipt.txt`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [hasCareRequest, setHasCareRequest] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('rebuildup_auth_token');
    if (!token) {
      window.location.replace('/login?redirect=%2Forders');
      return;
    }

    let userId = '';
    try {
      const rawUser = localStorage.getItem('rebuildup_user');
      if (rawUser) userId = JSON.parse(rawUser)?.id || '';
    } catch {
      // ignore invalid local user cache
    }

    async function loadOrders() {
      setLoading(true);
      setError('');
      try {
        const res = await fetch('/api/care-requests/me', {
          cache: 'no-store',
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          localStorage.removeItem('rebuildup_auth_token');
          window.location.replace('/login?redirect=%2Forders');
          return;
        }
        if (res.ok) {
          const data = await res.json();
          setHasCareRequest(Boolean(data.request?.submittedAt));
          if (Array.isArray(data.orders)) {
            setOrders(data.orders);
            setLoading(false);
            return;
          }
        }

        if (userId) {
          const portalRes = await fetch(`/api/auth/portal-data?userId=${encodeURIComponent(userId)}`, {
            cache: 'no-store',
          });
          if (portalRes.ok) {
            const portal = await portalRes.json();
            const mapped: OrderRecord[] = (portal.orders || []).map((ord: any) => ({
              id: ord.id,
              orderNumber: ord.orderNumber,
              status: ord.status,
              total: ord.amount,
              currency: 'INR',
              createdAt: ord.createdAt,
              shippingPincode: ord.shippingPincode,
              items: [{ title: ord.planTitle || 'Rebuild Up Program' }],
              payments: ord.paymentId
                ? [{ amount: ord.amount, currency: 'INR', razorpayPaymentId: ord.paymentId }]
                : [],
            }));
            setOrders(mapped);
            setLoading(false);
            return;
          }
        }
        throw new Error('Could not load your orders.');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load orders.');
      } finally {
        setLoading(false);
      }
    }

    void loadOrders();
  }, []);

  return (
    <div className="min-h-screen bg-[#040805] text-[#FAF8F5] antialiased pt-24 pb-28 px-4 sm:px-8">
      <SiteHeader activeRoute="orders" />

      <main className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <span className="text-[11px] font-mono font-bold uppercase tracking-[0.18em] text-[#9EC490]">
              Patient Order Ledger
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl text-white mt-1">
              Your Orders &amp; Prescription Kits
            </h1>
          </div>

          <div className="flex flex-wrap gap-3">
            {hasCareRequest && (
              <Link
                href="/care"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold border border-[#29AC7A]/40 bg-[#29AC7A]/15 text-[#9EC490] hover:bg-[#29AC7A]/25 transition-colors"
              >
                <Calendar size={14} />
                <span>Open My Care</span>
              </Link>
            )}
            <Link
              href="/checkout"
              className="btn-pill-cream text-xs px-5 py-2.5 font-semibold inline-flex items-center gap-2"
            >
              <span>Order New Kit</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>

        {loading && (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-center text-sm text-white/70">
            Loading your orders…
          </div>
        )}

        {!loading && error && (
          <div role="alert" className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-200">
            {error}
          </div>
        )}

        {!loading && !error && orders.length === 0 && (
          <div className="rounded-2xl border border-white/10 bg-[#101e15] p-10 text-center space-y-4">
            <Package className="w-10 h-10 text-[#9EC490] mx-auto" />
            <h2 className="font-serif text-2xl text-white">No orders placed yet</h2>
            <p className="text-sm text-white/70 max-w-md mx-auto">
              Select a clinician-guided metabolic protocol or nutrition pouch to start your care journey.
            </p>
            <div className="pt-2">
              <Link
                href="/products"
                className="btn-pill-cream text-xs px-6 py-3 font-semibold inline-flex items-center gap-2"
              >
                <span>Browse Programs &amp; Kits</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        )}

        {!loading && orders.length > 0 && (
          <ul className="space-y-4">
            {orders.map((order) => {
              const payment = order.payments?.[0];
              return (
                <li
                  key={order.id}
                  className="rounded-2xl border border-white/15 bg-[#101e15] p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono text-sm font-bold text-[#9EC490]">
                          {order.orderNumber}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#29AC7A]/20 border border-[#29AC7A]/35 px-2.5 py-0.5 text-[11px] font-mono uppercase text-[#9EC490]">
                          <CheckCircle2 size={11} />
                          {order.status.replaceAll('_', ' ')}
                        </span>
                      </div>
                      <h2 className="font-serif text-xl text-white mt-1.5">
                        {order.items.map((item) => item.title).join(', ')}
                      </h2>
                    </div>

                    <div className="text-right">
                      <span className="font-serif text-2xl text-white font-semibold">
                        ₹{Number(order.total || 0).toLocaleString('en-IN')}
                      </span>
                      {order.createdAt && (
                        <p className="text-xs text-white/60 mt-0.5">
                          {dateFormatter.format(new Date(order.createdAt))} IST
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10 text-xs text-white/70">
                    <div className="flex flex-wrap gap-4">
                      {payment?.razorpayPaymentId && (
                        <span>
                          Razorpay: <code className="text-white/90">{payment.razorpayPaymentId}</code>
                        </span>
                      )}
                      {order.shippingPincode && <span>Delivery PIN: {order.shippingPincode}</span>}
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                      {payment && (
                        <button
                          type="button"
                          onClick={() => downloadReceipt(order)}
                          className="inline-flex items-center gap-1.5 text-[#9EC490] hover:text-white font-medium underline underline-offset-4"
                        >
                          <Download size={13} />
                          <span>Download confirmation</span>
                        </button>
                      )}
                      <Link
                        href="/care#Appointment"
                        className="inline-flex items-center gap-1 text-white hover:text-[#9EC490] font-medium"
                      >
                        <span>Track care status</span>
                        <ArrowRight size={13} />
                      </Link>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </div>
  );
}
