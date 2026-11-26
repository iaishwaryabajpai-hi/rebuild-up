'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Activity, ArrowLeft, ArrowRight, Check, Compass, HeartPulse, Scale, Target, Utensils, CircleHelp, MessageCircle, Phone, Stethoscope, Users } from 'lucide-react';
import { launchRazorpayCheckout } from '../../utils/razorpay';
import { AgentBentoGrid, FeatCard } from '../../components/ui/agent-bento-grid';
import styles from './care.module.css';
import { CareExtras, VideoRoomButton } from './CareExtras';

const plans = [
  { id: 'core', name: 'Core', price: '₹11,499/month', image: '/images/mockup-variant-2.jpg', description: 'Physician-led care, nutrition guidance and body composition tracking.' },
  { id: 'premium', name: 'Premium', price: '₹15,999/month', image: '/images/mockup-variant-1.jpg', description: 'Core care with added diagnostics and coaching support.' },
  { id: 'max', name: 'Max', price: '₹52,999/month', image: '/images/kit-packaging.jpg', description: 'An expanded care package with concierge support.' },
] as const;

const blankBasic = { firstName: '', lastName: '', age: '', weightKg: '', heightCm: '', phone: '', city: '', pincode: '', activity: '', priority: '', targetWeightKg: '', previousAttempts: '' };
const blankIntake = { goals: '', conditions: '', medications: '', allergies: '', otherDetails: '', availability: '', relevantTests: '' };
type Plan = typeof plans[number]['id'];
type Basic = typeof blankBasic;
type Message = { id: string; text: string; mine: boolean; createdAt: string };
type Request = {
  id: string;
  basic: Basic;
  plan: Plan | null;
  submittedAt: string | null;
  scheduledAt: string | null;
  callRequestedAt?: string | null;
  callPreferredAt?: string | null;
  preparationDone?: string[];
  callMethod?: 'phone' | 'video' | null;
  callJoinUrl?: string | null;
  dailyRoom?: string | null;
  remindEmail?: boolean;
  remindSms?: boolean;
  intake?: Partial<typeof blankIntake> | null;
  clinician: { profile: { firstName: string; lastName: string } | null } | null;
};
type Order = {
  id: string; orderNumber: string; status: string; total: number; currency: string;
  items: { title: string }[];
  payments: { amount: number; currency: string; capturedAt: string | null; razorpayPaymentId: string | null }[];
};
const dateTime = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' });
const formProgress = ['Plan', 'Profile', 'Intake', 'Payment'];
const preparationItems = [
  { id: 'medications', label: 'Gather your current medications and supplements' },
  { id: 'measurements', label: 'Have your most recent weight and measurements ready' },
  { id: 'questions', label: 'Write down questions or concerns for your doctor' },
] as const;
const intakeLabels = [
  ['goals', 'Goals'], ['conditions', 'Health conditions and surgeries'],
  ['medications', 'Medications and supplements'], ['allergies', 'Allergies'],
  ['relevantTests', 'Recent tests'], ['availability', 'Preferred consultation times'],
  ['otherDetails', 'Other details'],
] as const;

function downloadConsultation(request: Request) {
  if (!request.scheduledAt) return;
  const start = new Date(request.scheduledAt);
  const end = new Date(start.getTime() + 30 * 60_000);
  const stamp = (date: Date) => date.toISOString().replace(/[-:]|\.\d{3}/g, '');
  const calendar = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Rebuild Up//Consultation//EN',
    'BEGIN:VEVENT', `UID:${request.id}@rebuildup`,
    `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`,
    'SUMMARY:Rebuild Up consultation', 'DESCRIPTION:Open My care to see your joining instructions.',
    'BEGIN:VALARM', 'TRIGGER:-PT30M', 'ACTION:DISPLAY', 'DESCRIPTION:Rebuild Up consultation in 30 minutes',
    'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n');
  downloadFile(calendar, 'text/calendar;charset=utf-8', 'rebuild-up-consultation.ics');
}

function downloadPayment(order: Order) {
  const payment = order.payments[0];
  if (!payment) return;
  const amount = new Intl.NumberFormat('en-IN', { style: 'currency', currency: payment.currency }).format(payment.amount);
  const receipt = [
    'Rebuild Up payment confirmation',
    `Order: ${order.orderNumber}`,
    `Program: ${order.items.map(({ title }) => title).join(', ')}`,
    `Payment received: ${amount}`,
    payment.capturedAt ? `Received at: ${dateTime.format(new Date(payment.capturedAt))} IST` : '',
    payment.razorpayPaymentId ? `Razorpay reference: ${payment.razorpayPaymentId}` : '',
    '',
    'This is a payment confirmation. For billing help, contact your Care team in My care.',
  ].filter(Boolean).join('\n');
  downloadFile(receipt, 'text/plain;charset=utf-8', 'rebuild-up-payment.txt');
}

function downloadFile(content: string, type: string, filename: string) {
  const file = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = file;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(file), 1000);
}

const profileSteps = ['Goals and routine', 'Measurements', 'Contact details'];
const priorities = [
  { label: 'Managing my weight', icon: Scale },
  { label: 'Improving my metabolic health', icon: HeartPulse },
  { label: 'Getting nutrition or fitness support', icon: Utensils },
  { label: 'Understanding my treatment options', icon: Compass },
  { label: 'Something else', icon: CircleHelp, MessageCircle, Phone, Stethoscope, Users },
];
const lightField = `${styles.field} w-full rounded-xl border border-[#345043] bg-[#14281c] px-4 py-3 text-[#faf8f5] focus:border-[#74ba8c] focus:outline-none focus:ring-2 focus:ring-[#2d6549]`;
const quizNext = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#aacd9c] px-6 font-semibold text-[#102016] hover:bg-[#c2dcba] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#aacd9c] disabled:opacity-50';
const field = 'mt-1 w-full rounded-xl border border-white/20 bg-[#102318] px-4 py-3 text-white';
const panel = 'rounded-2xl border border-white/15 bg-[#101e15] p-5 sm:p-8';

async function careApi(path: string, method = 'GET', body?: object) {
  const token = localStorage.getItem('rebuildup_auth_token');
  const response = await fetch(`/api/care-requests/${path}`, {
    method,
    headers: { Authorization: `Bearer ${token || ''}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  });
  if (response.status === 401) {
    location.assign('/login?redirect=%2Fcare');
    throw new Error('Please sign in again.');
  }
  const data = await response.json();
  if (!response.ok) throw new Error(Array.isArray(data.message) ? data.message.join(' ') : data.message || 'Something went wrong.');
  return data;
}

export default function CarePage() {
  const [stage, setStage] = useState<'loading' | 'basic' | 'intake' | 'payment' | 'tracker'>('loading');
  const views = ['Overview', 'Preparation', 'Messages', 'Appointment', 'Orders', 'Documents and reminders'];
  const [view, setView] = useState('Overview');
  useEffect(() => {
    const readView = () => setView(views.find(item => encodeURIComponent(item) === location.hash.slice(1)) || 'Overview');
    readView();
    window.addEventListener('hashchange', readView);
    return () => window.removeEventListener('hashchange', readView);
  }, []);
  const [profileStep, setProfileStep] = useState(0);
  useEffect(() => {
    if (stage === 'basic' || stage === 'intake' || stage === 'payment') {
      window.scrollTo({top: 0, behavior: 'instant'});
    }
  }, [stage, profileStep]);
  const [basic, setBasic] = useState(blankBasic);
  const [intake, setIntake] = useState(blankIntake);
  const [consent, setConsent] = useState(false);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [request, setRequest] = useState<Request | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [channel, setChannel] = useState<'care-team' | 'doctor'>('care-team');
  const [showCallForm, setShowCallForm] = useState(false);
  const [callTime, setCallTime] = useState('');
  const [savingPreparation, setSavingPreparation] = useState(false);
  const [preparationError, setPreparationError] = useState('');
  const [messageText, setMessageText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [updateError, setUpdateError] = useState('');

  useEffect(() => {
    const rememberedPlan = new URLSearchParams(location.search).get('plan');
    const selected = plans.find(({ id }) => id === rememberedPlan);
    if (selected) setPlan(selected.id);
    const token = localStorage.getItem('rebuildup_auth_token');
    if (!token) {
      location.assign(`/login?redirect=${encodeURIComponent(location.pathname + location.search)}`);
      return;
    }
    try {
      const user = JSON.parse(localStorage.getItem('rebuildup_user') || '{}');
      setBasic({ ...blankBasic, firstName: user.profile?.firstName || '', lastName: user.profile?.lastName || '', phone: user.profile?.phone || '' });
    } catch {
      setBasic(blankBasic);
    }
    careApi('me').then((data: { request: Request | null; orders: Order[] }) => {
      setRequest(data.request);
      setOrders(data.orders);
      if (data.request?.basic) setBasic({ ...blankBasic, ...data.request.basic });
      if (data.request?.submittedAt) {
        if (location.pathname !== '/care') { location.replace('/care'); return; }
        setStage('tracker');
      } else if (location.pathname === '/care') {
        location.replace(data.request?.plan ? '/checkout' : '/products');
      } else if (data.request?.plan) {
        setPlan(data.request.plan);
        setStage('payment');
      } else if (!selected) {
        location.replace('/products');
      } else {
        setStage(data.request?.basic.pincode ? 'intake' : 'basic');
      }
    }).catch((err: Error) => setError(err.message));
  }, []);

  useEffect(() => {
    if (stage !== 'tracker') return;
    let cancelled = false;
    let updating = false;
    const refresh = async () => {
      if (updating) return;
      updating = true;
      try {
        const data: { request: Request | null; orders: Order[] } = await careApi('me');
        if (cancelled) return;
        setRequest(data.request);
        setOrders(data.orders);
        if (data.request && (channel === 'care-team' || data.request.clinician)) {
          const next: Message[] = await careApi(`${data.request.id}/messages?channel=${channel}`);
          if (!cancelled) setMessages(next);
        }
        if (!cancelled) setUpdateError('');
      } catch (err) {
        if (!cancelled) setUpdateError((err as Error).message);
      } finally {
        updating = false;
      }
    };
    void refresh();
    const timer = window.setInterval(refresh, 8000);
    return () => { cancelled = true; window.clearInterval(timer); };
  }, [stage, channel]);

  async function saveBasic(event: FormEvent) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const body = { ...basic, age: Number(basic.age), weightKg: Number(basic.weightKg), heightCm: Number(basic.heightCm), targetWeightKg: basic.targetWeightKg ? Number(basic.targetWeightKg) : undefined };
      setRequest(await careApi('me/basic', 'PUT', body));
      setStage('intake');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      setRequest(await careApi('me/submit', 'POST', { ...intake, plan, shareWithCareTeam: consent }));
      setStage('payment');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function confirmPayment() {
    setError('');
    setBusy(true);
    try {
      setRequest(await careApi('me/payment/confirm', 'POST'));
      location.replace('/care');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function pay() {
    if (!selectedPlan) return;
    setError('');
    setBusy(true);
    const opened = await launchRazorpayCheckout({
      requireServerOrder: true,
      getServerOrder: () => careApi('me/payment', 'POST'),
      amount: Number(selectedPlan.price.replace(/[^0-9]/g, '')),
      planName: selectedPlan.name,
      customerName: `${basic.firstName} ${basic.lastName}`,
      customerPhone: basic.phone,
      onSuccess: () => { void confirmPayment(); },
      onDismiss: () => setBusy(false),
      onError: () => setError('Payment could not be completed. If you paid, check payment status below.'),
    });
    if (!opened) {
      setError('Razorpay is unavailable right now. Your intake is saved.');
      setBusy(false);
    }
  }

  async function send(event: FormEvent) {
    event.preventDefault();
    if (!request || !messageText.trim()) return;
    setError('');
    setBusy(true);
    try {
      const sent: Message = await careApi(`${request.id}/messages?channel=${channel}`, 'POST', { text: messageText });
      setMessages((current) => current.some(({ id }) => id === sent.id) ? current : [...current, sent]);
      setMessageText('');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const doctor = request?.clinician?.profile;
  const selectedPlan = plans.find(({ id }) => id === (plan || request?.plan));

  async function requestCall(event: FormEvent) {
    event.preventDefault();
    if (!request || !callTime) return;
    setError('');
    setBusy(true);
    try {
      const scheduledAt = new Date(`${callTime}:00+05:30`).toISOString();
      setRequest(await careApi(`${request.id}/call-request`, 'PUT', { scheduledAt }));
      setShowCallForm(false);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function togglePreparation(item: string, checked: boolean) {
    if (!request || savingPreparation) return;
    const done = request.preparationDone || [];
    setPreparationError('');
    setSavingPreparation(true);
    try {
      const completed = checked ? [...done, item] : done.filter(id => id !== item);
      const updated: Request = await careApi(`${request.id}/preparation`, 'PUT', { completed });
      setRequest(current => current ? { ...current, preparationDone: updated.preparationDone } : current);
    } catch (err) {
      setPreparationError((err as Error).message);
    } finally {
      setSavingPreparation(false);
    }
  }

  function askForCorrection() {
    const nextChannel = request?.clinician ? 'doctor' : 'care-team';
    if (channel !== nextChannel) setMessages([]);
    setUpdateError('');
    setChannel(nextChannel);
    setMessageText('I need to correct something in my intake: ');
    location.hash = 'Messages';
    requestAnimationFrame(() => document.getElementById('care-message')?.focus({ preventScroll: true }));
  }

  function signOut() {
    localStorage.removeItem('rebuildup_auth_token');
    localStorage.removeItem('rebuildup_user');
    document.cookie = 'rebuildup_auth_token=; Max-Age=0; Path=/';
    location.assign('/login');
  }

  if (stage === 'loading') return <p role={error ? 'alert' : 'status'}>{error || 'Loading your care…'}</p>;
  if (stage !== 'tracker') {
    const activeStep = ['plans', 'basic', 'intake', 'payment'].indexOf(stage);
    const scenes = [
      ['onboarding-goals.jpg', 'Start with what matters to you.'],
      ['onboarding-baseline.jpg', 'Know your starting point.'],
      ['onboarding-contact.jpg', 'Stay in touch with your care team.'],
      ['onboarding-consult.jpg', 'Help your doctor get to know you.'],
      ['kit-packaging.jpg', 'Review your program.'],
    ];
    const [photo, caption] = scenes[stage === 'basic' ? profileStep : stage === 'intake' ? 3 : 4];
    return (
      <main className="min-h-screen bg-[#040805] px-4 py-6 text-[#faf8f5] sm:px-7 sm:py-10">
        <div className={`${styles.enrollment} mx-auto grid max-w-[1200px] gap-2 rounded-[25px] bg-[#1c3324] p-2 shadow-[0_25px_80px_rgba(0,0,0,.28)] lg:grid-cols-[1.22fr_.78fr]`}>
          <div className="min-w-0 space-y-2">
            <header className="rounded-2xl bg-[#102016] p-4 sm:px-6">
              <div className="flex items-center justify-between gap-3">
                <Link href="/" className="inline-flex items-center gap-2 text-sm font-bold text-[#a7d49d]"><Activity size={17} aria-hidden="true" /> Rebuild Up</Link>
                <button type="button" onClick={signOut} className="text-xs text-[#b3c6b6] underline underline-offset-4">Sign out</button>
              </div>
              <ol aria-label="Program progress" className="mt-4 grid grid-cols-4 gap-2 text-xs sm:text-sm">
                {formProgress.map((label, index) => (
                  <li key={label} aria-current={index === activeStep ? 'step' : undefined} className={`${styles.progress} border-t-2 pt-2 ${index <= activeStep ? 'border-[#a9ce94] text-[#d8ebcf]' : 'border-[#344e3d] text-[#b3c6b6]'}`}>
                    {label}
                    {label === 'Profile' && stage === 'basic' && <span className="ml-1 whitespace-nowrap text-[#b3c6b6]">({profileStep + 1}/3)</span>}
                  </li>
                ))}
              </ol>
            </header>
            {stage !== 'basic' && error && <p role="alert" className="rounded-xl bg-[#402321] p-4 text-[#ffd4cc]">{error}</p>}
            {stage === 'basic' && (
            <form key={profileStep} className={`${styles.step} rounded-2xl bg-[#102016] p-5 sm:p-8 lg:min-h-[475px]`} onSubmit={event => {
              event.preventDefault();
              if (profileStep < profileSteps.length - 1) {
                setProfileStep(profileStep + 1);
                return;
              }
              void saveBasic(event);
            }}>
              <h1 className="text-[clamp(1.9rem,4vw,3rem)] font-semibold leading-[1.08] tracking-[-0.045em]">
                {['What do you want to achieve?', 'What is your starting point?', 'How can we reach you?'][profileStep]}
              </h1>
              <p className="mt-3 max-w-md text-sm text-[#b3c6b6]">
                {['Choose the goal that matters most to you right now.', 'These measurements give your care team a baseline.', 'We’ll use these details to identify your account and coordinate care.'][profileStep]}
              </p>
              {error && <p role="alert" className="mt-4 rounded-xl bg-[#402321] p-3 text-sm text-[#ffd4cc]">{error}</p>}
              {profileStep === 0 && (
                <>
                  <fieldset className="mt-6 grid auto-rows-fr gap-2 sm:grid-cols-2">
                    <legend className="sr-only">Main goal</legend>
                    {priorities.map(({ label, icon: Icon }) => (
                      <label key={label} className={`${styles.option} relative flex h-full min-h-[98px] cursor-pointer flex-col justify-between rounded-xl border p-3.5 text-sm font-semibold focus-within:outline focus-within:outline-2 focus-within:outline-[#9ec490] ${basic.priority === label ? 'border-[#86b883] bg-[#244631]' : 'border-[#344e3d] bg-[#13271b] hover:bg-[#1b3525]'}`}>
                        <input type="radio" name="priority" required className="sr-only" checked={basic.priority === label} onChange={() => setBasic({ ...basic, priority: label })} />
                        <span className="grid h-8 w-8 place-items-center rounded-full bg-[#263e2d] text-[#b8dfae]"><Icon size={17} aria-hidden="true" /></span>
                        {basic.priority === label && <Check size={17} className={`${styles.check} absolute right-3 top-3 text-[#b8dfae]`} aria-hidden="true" />}
                        <span className="mt-2">{label}</span>
                      </label>
                    ))}
                  </fieldset>
                  <label className="mt-5 block text-sm font-medium">Typical activity
                    <select className={`${lightField} mt-2 h-12`} value={basic.activity} required onChange={event => setBasic({ ...basic, activity: event.target.value })}>
                      <option value="">Choose one</option>
                      {['Mostly seated', 'Lightly active', 'Moderately active', 'Very active', 'Prefer not to say'].map(option => <option key={option}>{option}</option>)}
                    </select>
                  </label>
                  <label className="mt-4 block text-sm font-medium">What have you tried so far? <span className="font-normal text-[#b3c6b6]">(optional)</span>
                    <textarea className={`${lightField} mt-2 h-24 resize-none`} rows={2} maxLength={500} value={basic.previousAttempts} onChange={event => setBasic({ ...basic, previousAttempts: event.target.value })} />
                    <small className={styles.count}>{basic.previousAttempts.length} / 500</small>
                  </label>
                </>
              )}
              {profileStep === 1 && (
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  {([
                    ['age', 'Age (years)', 18, 120], ['weightKg', 'Current weight (kg)', 25, 500],
                    ['heightCm', 'Height (cm)', 80, 250], ['targetWeightKg', 'Target weight (kg), optional', 25, 500],
                  ] as const).map(([key, label, min, max]) => (
                    <label key={key} className="grid grid-rows-[1fr_auto] gap-2 text-sm font-medium">{label}
                      <input className={`${lightField} h-12`} type="number" min={min} max={max} step={key === 'age' ? 1 : 'any'} required={key !== 'targetWeightKg'}
                        value={basic[key]} onChange={event => setBasic({ ...basic, [key]: event.target.value })} />
                    </label>
                  ))}
                </div>
              )}
              {profileStep === 2 && (
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  {([
                    ['firstName', 'First name', 'given-name'], ['lastName', 'Last name', 'family-name'], ['phone', 'Phone number', 'tel'],
                    ['city', 'City', 'address-level2'], ['pincode', 'PIN code', 'postal-code'],
                  ] as const).map(([key, label, autoComplete]) => (
                    <label key={key} className="grid grid-rows-[1fr_auto] gap-2 text-sm font-medium">{label}
                      <input className={`${lightField} h-12`} type={key === 'phone' ? 'tel' : 'text'} value={basic[key]} autoComplete={autoComplete}
                        inputMode={key === 'pincode' ? 'numeric' : undefined} pattern={key === 'pincode' ? '[0-9]{6}' : undefined}
                        onChange={event => setBasic({ ...basic, [key]: event.target.value })} required />
                    </label>
                  ))}
                </div>
              )}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#344e3d] pt-5">
                {profileStep > 0 ? <button type="button" className="inline-flex items-center gap-2 rounded-lg bg-[#203929] px-4 py-3 font-medium text-[#c3dfbb]" onClick={() => setProfileStep(profileStep - 1)}><ArrowLeft size={17} aria-hidden="true" /> Back</button>
                  : <Link href="/" className="text-sm font-medium text-[#b3c6b6] underline underline-offset-4">Back to website</Link>}
                <button className={quizNext} disabled={busy}>{busy ? 'Saving…' : profileStep === 2 ? 'Continue to intake' : 'Next'} <ArrowRight size={17} aria-hidden="true" /></button>
              </div>
            </form>
            )}
        {stage === 'intake' && (
          <form className={`${styles.step} rounded-2xl bg-[#102016] p-5 sm:p-8 lg:min-h-[475px]`} onSubmit={submit}>
            <h2 className="font-serif text-2xl">Details for your doctor</h2>
            <p className="mt-2 text-white/70">Plan of interest: {selectedPlan?.name}. You’ll review payment before your details go to the doctor.</p>
            <div className="my-5 grid gap-4 sm:grid-cols-2">
              {([
                ['goals', 'What would you like help with?'],
                ['conditions', 'Known health conditions or past surgeries'],
                ['medications', 'Current medications and supplements'],
                ['allergies', 'Medication or food allergies'],
                ['relevantTests', 'Recent tests or results you’d like to mention'],
                ['availability', 'Preferred days or times for consultation (IST)'],
                ['otherDetails', 'Anything else you’d like your doctor to know'],
              ] as const).map(([key, label]) => (
                <label className="grid grid-rows-[1fr_auto] gap-2" key={key}><span>{label}{key !== 'goals' && <span className="text-white/65"> (optional)</span>}</span>
                  <textarea className={`${lightField} h-28 resize-none`} rows={3} maxLength={key === 'availability' ? 200 : key === 'relevantTests' ? 500 : 1500} required={key === 'goals'} value={intake[key]}
                    onChange={(event) => setIntake({ ...intake, [key]: event.target.value })} />
                  <small className={styles.count}>{intake[key].length} / {key === 'availability' ? 200 : key === 'relevantTests' ? 500 : 1500}</small>
                </label>
              ))}
            </div>
            <label className="mb-5 flex items-start gap-3">
              <input type="checkbox" className="mt-1" required checked={consent} onChange={(event) => setConsent(event.target.checked)} />
              I agree to share these details with my Rebuild Up care team for consultation review.
            </label>
            <div className="flex flex-wrap gap-4">
              <button className="inline-flex min-h-12 items-center rounded-xl border border-[#496454] px-4 font-medium text-[#c3dfbb] hover:bg-[#203929]" type="button" onClick={() => location.assign('/products')}>Back to plans</button>
              <button className={quizNext} disabled={busy}>{busy ? 'Saving…' : 'Review and pay'}</button>
            </div>
          </form>
        )}

        {stage === 'payment' && request && selectedPlan && (
          <section className={`${styles.step} rounded-2xl bg-[#102016] p-5 sm:p-8 lg:min-h-[475px]`}>
            <h2 className="font-serif text-2xl">Review your payment</h2>
            <dl className="my-5 grid auto-rows-fr gap-4 sm:grid-cols-2">
              <div className="grid min-h-24 content-center rounded-xl border border-[#345043] bg-[#14281c] p-4"><dt className="text-white/70">Selected program</dt><dd>{selectedPlan.name}</dd></div>
              <div className="grid min-h-24 content-center rounded-xl border border-[#345043] bg-[#14281c] p-4"><dt className="text-white/70">Amount due today</dt><dd>{selectedPlan.price.split('/')[0]}</dd></div>
            </dl>
            <p className="mb-5 text-sm text-white/75">After Razorpay confirms payment, your intake goes to the care team. Your doctor will review it and share a consultation time in My care. Any prescription is subject to the doctor’s assessment.</p>
            <div className="flex flex-wrap items-center gap-4">
              <button className={quizNext} type="button" onClick={pay} disabled={busy}>{busy ? 'Working…' : 'Pay with Razorpay'}</button>
              <button className="inline-flex min-h-12 items-center rounded-xl border border-[#496454] px-4 font-medium text-[#c3dfbb] hover:bg-[#203929]" type="button" onClick={confirmPayment} disabled={busy}>Check existing payment</button>
            </div>
          </section>
        )}


          </div>
          <aside className={styles.scene}>
            <Image key={photo} src={`/images/${photo}`} alt="" fill sizes="(min-width: 1024px) 42vw, 100vw" className={styles.sceneImage} />
            <div className="absolute inset-0 bg-gradient-to-t from-[#081810] via-[#163a28]/15 to-transparent" />
            <div key={`caption-${photo}`} className={`${styles.step} relative`}>
              <p className="max-w-[16ch] text-2xl font-semibold leading-[1.05] tracking-[-0.04em] lg:text-5xl">{caption}</p>
              {stage === 'basic' && <ol className="mt-9 hidden auto-rows-fr grid-cols-3 lg:grid gap-2" aria-label="Profile sections">
                {profileSteps.map((label, index) => <li key={label} aria-current={index === profileStep ? 'step' : undefined} className={`${styles.progress} grid place-items-center rounded-xl border p-3 text-center text-xs font-medium ${index === profileStep ? 'border-white/70 bg-white/25' : 'border-white/25 bg-white/10'}`}>{label}</li>)}
              </ol>}
            </div>
          </aside>
        </div>
      </main>
    );
  }

  return (
    <div className={`${styles.dashboard} min-h-screen bg-black text-white`}>

      <main className={styles.dashboardPage}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-semibold">My care</h1>
          <button type="button" onClick={signOut} className="text-sm text-white/75 underline">Sign out</button>
        </div>
        {error && <p role="alert" className="rounded-xl border border-rose-400/40 p-4 text-rose-200">{error}</p>}
        {stage === 'tracker' && request && (
          <>
            <nav aria-label="My care" className="flex flex-wrap gap-2">{views.map(item => <a key={item} href={`#${encodeURIComponent(item)}`} aria-current={view === item ? "page" : undefined} className={`rounded-full border px-4 py-2 text-sm ${view === item ? "bg-white text-black" : "border-white/25"}`}>{item}</a>)}</nav>
            {updateError && <p role="alert" className="text-rose-200">{updateError}</p>}
            {view === 'Overview' && (
              <AgentBentoGrid>
                <FeatCard href="#Appointment" title="Care journey" description="Follow your request from payment through to your first appointment.">
                  <svg viewBox="0 0 320 160" width="100%" role="img" aria-label={request.scheduledAt ? 'Appointment confirmed' : request.clinician ? 'Doctor assigned' : 'Payment confirmed, awaiting doctor assignment'}>
                    <path d="M42 80 H98 Q113 80 120 59 L124 48 Q128 37 140 37 H220 M98 80 Q113 80 120 105 Q125 124 141 124 H210" fill="none" stroke="#585858" strokeWidth="3"/>
                    <path d="M42 80 H91 Q105 80 102 70" fill="none" stroke="#2dc7ec" strokeWidth="3"/>
                    <circle cx="103" cy="74" r="9" fill="#202020" stroke="#626262"/>
                    {[[23,59,'Paid','#26c8e4'],[142,16,'Doctor','#a78bfa'],[230,16,'Call','#62baff'],[220,103,'Intake','#72d2ad']].map(([x,y,label,color]) => <g key={label} transform={`translate(${x} ${y})`}><rect width="44" height="41" rx="6" fill="#161616" stroke={label === 'Paid' ? String(color) : '#444'}/><text x="22" y="25" textAnchor="middle" fontSize="10" fill={String(color)}>{label}</text></g>)}
                  </svg>
                </FeatCard>
                <FeatCard href="#Messages" title="Care coordination" description="See who is handling your request and open your conversations.">
                  <div className="w-full space-y-2">{[[Users,'Care team','Available','#bd96f4'],[Stethoscope,'Doctor',request.clinician ? 'Assigned' : 'Pending','#77b6ff'],[Phone,'Consultation',request.scheduledAt ? 'Confirmed' : 'Pending','#56c99d']].map(([Icon,label,status,color]) => {
                    const RowIcon = Icon as typeof Users;
                    return <div key={String(label)} className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#1c1c1c] px-2 py-2"><RowIcon size={18} color={String(color)} /><strong className="text-xs">{String(label)}</strong><span className="ml-auto font-mono text-[10px] uppercase text-neutral-400">{String(status)}</span></div>;
                  })}</div>
                </FeatCard>
                <FeatCard href="#Appointment" title="Care activity" description="Track your consultation updates and confirmed time in IST.">
                  <div className="w-full self-start space-y-2 px-1 font-mono text-xs"><div className="text-neutral-500">● &nbsp; Care timeline</div>
                    {[[request.submittedAt,'Payment confirmed','#4bd69b'],[request.callRequestedAt,'Call requested','#bb95ff'],[request.scheduledAt,'Appointment','#66b2ff']].filter(([time])=>time).map(([time,label,color])=><div key={label} className="border-b border-white/10 pb-2"><span style={{color:color || 'white'}}>{label}</span><div className="text-neutral-400">{dateTime.format(new Date(time!))} IST</div></div>)}
                  </div>
                </FeatCard>
                <FeatCard wide href="#Preparation" title="Call preparation" description="Review your intake, measurements, medications and questions.">
                  <svg viewBox="0 0 550 165" width="100%" role="img" aria-label={`${request.preparationDone?.length || 0} checklist items complete`}>
                    {[[200,33,'Intake'],[329,46,'Measurements'],[206,125,'Medications'],[350,119,'Questions']].map(([x,y,label])=><g key={label}><path d={`M272 80 L${x} ${y}`} stroke="#626262" strokeDasharray="5 4"/><rect x={Number(x)-33} y={Number(y)-11} width="78" height="23" rx="5" fill="#202022" stroke="#343438"/><text x={Number(x)+5} y={Number(y)+4} fill="#d0d0d0" textAnchor="middle" fontSize="10">{label}</text></g>)}
                    <circle cx="272" cy="80" r="29" fill="#101010" stroke="#315747" strokeDasharray="4 4"/><circle cx="272" cy="80" r="23" fill="#10251d" stroke="#35a97c"/><text x="272" y="85" textAnchor="middle" fill="#63e6ae" fontSize="14">{request.preparationDone?.length || 0}/{preparationItems.length}</text>
                  </svg>
                </FeatCard>
                <FeatCard href="#Orders" title="Plan overview" description="View your purchased program, order records and preparation progress.">
                  <div className="flex w-full items-center justify-around gap-2"><div className="space-y-1 text-xs"><div className="text-blue-300">● &nbsp;{selectedPlan?.name}</div><div className="text-amber-300">● &nbsp;{orders.length} orders</div><div className="text-rose-300">● &nbsp;{request.preparationDone?.length || 0} prepared</div></div><svg viewBox="0 0 96 96" width="96" aria-label="Preparation progress" role="img"><circle cx="48" cy="48" r="36" fill="none" stroke="#292929" strokeWidth="8"/><circle cx="48" cy="48" r="36" fill="none" stroke="#49a8ff" strokeWidth="8" pathLength="100" strokeDasharray={`${100*(request.preparationDone?.length || 0)/preparationItems.length} 100`} transform="rotate(-90 48 48)"/><text x="48" y="53" textAnchor="middle" fill="#fff" fontSize="16">{request.preparationDone?.length || 0}/{preparationItems.length}</text></svg></div>
                </FeatCard>
              </AgentBentoGrid>
            )}
            <section hidden={view !== 'Preparation'} className={`${styles.step} ${panel}`}>
              <h2 className="font-serif text-2xl">Prepare for your call</h2>
              <p className="mt-2 text-sm text-white/75">{request.preparationDone?.length ?? 0} of {preparationItems.length} complete</p>
              {preparationError && <p role="alert" className="mt-2 text-sm text-rose-200">{preparationError}</p>}
              <ul className="mt-4 grid gap-2">
                {preparationItems.map(item => (
                  <li key={item.id}>
                    <label className="flex min-h-12 items-center gap-3 rounded-xl border border-white/15 bg-[#14281c] px-3 py-2 text-sm">
                      <input type="checkbox" className="h-4 w-4 accent-[#9ec490]" disabled={savingPreparation}
                        checked={request.preparationDone?.includes(item.id) ?? false}
                        onChange={event => void togglePreparation(item.id, event.target.checked)} />
                      {item.label}
                    </label>
                  </li>
                ))}
              </ul>
              {request.intake && (
                <details className="mt-5 rounded-xl border border-white/15 px-4 py-3">
                  <summary className="cursor-pointer font-medium">Review your submitted intake</summary>
                  <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                    {intakeLabels.map(([key, label]) => (
                      <div key={key}><dt className="text-sm text-white/65">{label}</dt>
                        <dd className="mt-1 whitespace-pre-wrap break-words">{request.intake?.[key] || 'Skipped'}</dd></div>
                    ))}
                  </dl>
                  <button type="button" className="mt-4 text-sm font-medium text-[#c3dfbb] underline underline-offset-4" onClick={askForCorrection}>Ask to correct an answer</button>
                </details>
              )}
            </section>
            <section hidden={view !== 'Messages'} className={`${styles.step} ${panel}`}>
              <h2 className="mb-4 flex items-center gap-2 font-serif text-2xl"><MessageCircle size={23} aria-hidden="true" /> Conversations</h2>
              <div className="grid grid-cols-2 gap-2" role="group" aria-label="Choose a conversation">
                {([
                  ['care-team', 'Care team', Users],
                  ['doctor', 'Doctor', Stethoscope],
                ] as const).map(([value, label, Icon]) => (
                  <button key={value} type="button" disabled={busy} aria-pressed={channel === value}
                    className={`${styles.option} flex min-h-12 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold ${channel === value ? 'border-[#9ec490] bg-[#25432e] text-[#edf7e9]' : 'border-white/20 bg-[#12261a] text-[#c6d4c8]'}`}
                    onClick={() => { if (channel !== value) { setMessages([]); setMessageText(''); setUpdateError(''); setChannel(value); } }}>
                    <Icon size={17} aria-hidden="true" />{label}
                  </button>
                ))}
              </div>
              <p className="mt-3 text-sm text-white/70">{channel === 'care-team' ? 'Get help with onboarding, orders, and scheduling.' : 'Send non-urgent questions about your care to your assigned doctor.'}</p>
              {channel === 'care-team' || request.clinician ? (
                <div key={channel} className={`${styles.step} mt-4 rounded-2xl border border-white/10 bg-[#0a170f] p-3 sm:p-4`}>
                  <ul className="flex max-h-72 min-h-24 flex-col gap-2 overflow-auto" aria-live="polite" aria-label="Messages">
                    {messages.length === 0 && <li className="px-2 py-4 text-sm text-white/65">Start the conversation with a message.</li>}
                    {messages.map((message) => (
                      <li key={message.id} className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-sm ${message.mine ? 'self-end rounded-br-sm bg-[#30593c]' : 'self-start rounded-bl-sm bg-[#1b3324]'}`}>
                        <span className="block">{message.text}</span>
                        <time className="mt-1 block text-right text-[11px] text-white/70" dateTime={message.createdAt}>{dateTime.format(new Date(message.createdAt))}</time>
                      </li>
                    ))}
                  </ul>
                  <form className="mt-3 flex items-end gap-2" onSubmit={send}>
                    <input id="care-message" aria-label="Message" placeholder="Type a message" className={`${lightField} min-w-0 flex-1`} required maxLength={2000} value={messageText} onChange={(event) => setMessageText(event.target.value)} />
                    <button className={quizNext} disabled={busy || !messageText.trim()}>Send</button>
                  </form>
                </div>
              ) : <p className="mt-4 rounded-xl bg-white/5 p-4 text-sm text-white/70">Doctor chat opens when your doctor is assigned. You can contact the Care team now.</p>}
            </section>
            <section hidden={view !== 'Appointment'} className={`${styles.step} ${panel}`}>
              <h2 className="flex items-center gap-2 font-serif text-2xl"><Phone size={22} aria-hidden="true" /> Schedule a call</h2>
              {request.scheduledAt ? (
                <>
                  <p className="mt-3 text-sm text-white/80">Confirmed for {dateTime.format(new Date(request.scheduledAt))} IST.</p>
                  <p className="mt-2 text-sm text-white/75">
                    {request.callMethod === 'phone' ? `Your doctor will call the number ending in ${String(request.basic.phone || '').slice(-4)}.`
                      : request.callMethod === 'video' ? 'Join the video call at your confirmed time.' : 'Your care team will share joining instructions.'}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    {request.dailyRoom && <VideoRoomButton requestId={request.id} />}
                    {request.callMethod === 'video' && request.callJoinUrl && !request.dailyRoom && (
                      <a className={quizNext} href={request.callJoinUrl} target="_blank" rel="noopener noreferrer">Join video call</a>
                    )}
                    <button type="button" className="inline-flex min-h-12 items-center rounded-xl border border-[#496454] px-4 font-medium text-[#c3dfbb] hover:bg-[#203929]" onClick={() => downloadConsultation(request)}>Add to calendar</button>
                  </div>
                  <p className="mt-3 text-sm text-white/65">Use Care team chat to request a time change.</p>
                </>
              ) : (
                <>
                  <p className="mt-3 text-sm text-white/75">{request.callPreferredAt ? `Requested ${dateTime.format(new Date(request.callPreferredAt))} IST. Your doctor will confirm a time here.` : 'Choose a time that works for you. Your doctor will confirm the appointment.'}</p>
                  {showCallForm ? (
                    <form onSubmit={requestCall} className="mt-4 flex flex-wrap items-end gap-3">
                      <label className="min-w-0 flex-1 text-sm">Preferred date and time (IST)
                        <input type="datetime-local" required className={`${lightField} mt-1 [color-scheme:dark]`} value={callTime} onChange={event => setCallTime(event.target.value)} />
                      </label>
                      <button className={quizNext} disabled={busy}>Send call request</button>
                      <button type="button" className="text-sm underline" onClick={() => setShowCallForm(false)}>Cancel</button>
                    </form>
                  ) : <button type="button" className={`${quizNext} mt-4`} onClick={() => setShowCallForm(true)}>{request.callRequestedAt ? 'Change preferred time' : 'Request a call'}</button>}
                </>
              )}
            </section>
            <section hidden={view !== 'Orders'} className={`${styles.step} ${panel}`}>
              <h2 className="font-serif text-2xl">Orders</h2>
              {orders.length ? (
                <ul className="mt-3 space-y-2">
                  {orders.map(order => (
                    <li key={order.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/15 p-3">
                      <div className="min-w-0">
                        <p className="font-medium">{order.items.map(({ title }) => title).join(', ')}</p>
                        <p className="mt-1 break-all text-xs text-white/70">{order.orderNumber} · {order.status.toLowerCase().replaceAll('_', ' ')}</p>
                      </div>
                      {order.payments?.length > 0 && <button type="button" className="text-sm font-medium text-[#c3dfbb] underline underline-offset-4" onClick={() => downloadPayment(order)}>Download payment confirmation</button>}
                    </li>
                  ))}
                </ul>
              ) : <p className="mt-2 text-white/70">No orders yet.</p>}
            </section>
            <div hidden={view !== 'Documents and reminders'}><CareExtras requestId={request.id} orders={orders} remindEmail={request.remindEmail ?? false} remindSms={request.remindSms ?? false} /></div>
          </>
        )}
      </main>
    </div>
  );
}
