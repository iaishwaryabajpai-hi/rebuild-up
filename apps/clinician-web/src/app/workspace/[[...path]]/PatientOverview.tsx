import Image from 'next/image';
import Link from 'next/link';
import { Activity, Droplet, Footprints, HeartPulse, Ruler, Weight } from 'lucide-react';
import type { ReactNode } from 'react';

export type Reading = {
  id: string;
  type?: string;
  value?: string | number;
  unit?: string;
  source?: string;
  measuredAt?: string;
};

const clinicZone = 'Asia/Kolkata';
const dayKey = (date: Date) => date.toLocaleDateString('en-CA', { timeZone: clinicZone });
const displayDate = (date: Date) => date.toLocaleDateString('en-IN', { dateStyle: 'medium', timeZone: clinicZone });

function Trend({ readings }: { readings: Reading[] }) {
  const points = [...readings].reverse().map(reading => Number(reading.value));
  if (points.length < 2) return <div className="po-trend-empty">Trend needs two readings</div>;
  const low = Math.min(...points);
  const range = Math.max(...points) - low || 1;
  return <div className="po-trend" role="img" aria-label={`Recent readings, oldest first: ${points.join(', ')}`}>
    {points.map((point, index) => <i key={readings[readings.length - index - 1].id} style={{ height: `${22 + (point - low) / range * 73}%` }} />)}
  </div>;
}

export default function PatientOverview({ readings, heightCm, appointment, nextVisitHref, loading, children }: {
  readings: Reading[];
  heightCm?: number;
  appointment?: string;
  nextVisitHref: string;
  loading: boolean;
  children: ReactNode;
}) {
  const values = (type: string) => readings.filter(reading => reading.type === type && reading.value != null && Number.isFinite(Number(reading.value)))
    .sort((first, second) => (second.measuredAt || '').localeCompare(first.measuredAt || ''));
  const weight = values('WEIGHT')[0];
  const height = values('HEIGHT')[0];
  const heightValue = height?.unit?.toLowerCase() === 'cm' ? Number(height.value) : heightCm;
  const weightValue = weight?.unit?.toLowerCase() === 'kg' ? Number(weight.value) : undefined;
  const bmi = heightValue && heightValue > 0 && weightValue && weightValue > 0 ? weightValue / (heightValue / 100) ** 2 : null;
  const waist = values('WAIST_CIRCUMFERENCE')[0];
  const days = Array.from({ length: 7 }, (_, index) => new Date(Date.now() - (6 - index) * 86_400_000));
  const stepsByDay = new Map<string, Reading>();
  for (const reading of values('STEPS')) {
    if (!reading.measuredAt) continue;
    const key = dayKey(new Date(reading.measuredAt));
    if (!stepsByDay.has(key)) stepsByDay.set(key, reading);
  }
  const peakSteps = Math.max(1, ...days.map(day => Number(stepsByDay.get(dayKey(day))?.value || 0)));
  const cards = [
    { title: 'Blood sugar', type: 'GLUCOSE', icon: Droplet, tone: 'amber' },
    { title: 'Heart rate', type: 'HEART_RATE', icon: HeartPulse, tone: 'rose' },
    { title: 'Blood pressure', type: 'BLOOD_PRESSURE_SYSTOLIC', icon: Activity, tone: 'teal' },
  ];
  return <div className="po-grid">
    <div className="po-main">
      <div className="po-vitals">{cards.map(({ title, type, icon: Icon, tone }) => {
        const series = values(type).slice(0, 10);
        const latest = series[0];
        const matchedDiastolic = type === 'BLOOD_PRESSURE_SYSTOLIC' && latest?.measuredAt
          ? values('BLOOD_PRESSURE_DIASTOLIC').find(item => item.measuredAt === latest.measuredAt && item.source === latest.source)
          : undefined;
        return <section className={`po-card po-vital po-${tone}`} key={title}>
          <div className="po-vital-label"><span><Icon size={21} /></span><h2>{title}</h2></div>
          <div className="po-value">{latest?.value ?? '—'}{matchedDiastolic && <> / {matchedDiastolic.value}</>} <small>{latest?.unit}</small></div>
          <p>{latest ? [latest.source?.replaceAll('_', ' '), latest.measuredAt && displayDate(new Date(latest.measuredAt))].filter(Boolean).join(' · ') || 'Source and date unavailable' : loading ? 'Loading reading…' : 'No reading recorded'}</p>
          <Trend readings={series} />
        </section>;
      })}</div>
      <section className="po-card po-activity">
        <header><h2><Footprints size={19} /> Daily steps</h2><span>Last 7 days</span></header>
        {days.some(day => stepsByDay.has(dayKey(day))) ? <ul className="po-steps">
          {days.map(day => {
            const reading = stepsByDay.get(dayKey(day));
            return <li key={dayKey(day)} aria-label={`${displayDate(day)}: ${reading ? reading.value + ' steps' : 'no steps recorded'}`}>
              <strong>{reading?.value ?? '—'}</strong><span><i style={{ height: reading ? `${Math.max(3, Number(reading.value) / peakSteps * 100)}%` : 0 }} /></span>
              <small>{day.toLocaleDateString('en-IN', { weekday: 'short', timeZone: clinicZone })}</small>
            </li>;
          })}
        </ul> : <p className="po-empty">{loading ? 'Loading activity…' : 'No step readings in the last seven days.'}</p>}
      </section>
      <section className="po-card po-appointment"><h2>Upcoming appointment</h2>
        {appointment ? <Link href={nextVisitHref}>{displayDate(new Date(appointment))} · View visit</Link> : <p>No upcoming appointment scheduled.</p>}
      </section>
      {children}
    </div>
    <aside className="po-measurements" aria-label="BMI and body measurements">
      <section>
        <h2>BMI calculator</h2>
        <div className="po-inputs"><div><Ruler size={17} /> Height <strong>{heightValue != null ? `${heightValue} cm` : '—'}</strong></div>
          <div><Weight size={17} /> Weight <strong>{weightValue != null ? `${weightValue} kg` : '—'}</strong></div></div>
        <div className="po-bmi"><span>Body mass index</span><strong>{bmi?.toFixed(1) ?? '—'}</strong>
          <small>{bmi == null ? 'A recorded height and weight are needed.' : 'Calculated from recorded height and weight.'}</small></div>
      </section>
      <section className="po-body">
        <h2>Body measurements</h2>
        <div className="po-body-layout">
          <dl>
            <div><dt>Chest</dt><dd>—</dd></div>
            <div><dt>Waist</dt><dd>{waist ? `${waist.value} ${waist.unit || ''}`.trim() : '—'}</dd>{waist?.measuredAt && <small>{displayDate(new Date(waist.measuredAt))}</small>}</div>
            <div><dt>Hip</dt><dd>—</dd></div>
          </dl>
          <figure className="po-guide">
            <div className="po-guide-art">
              <Image src="/body-measurement-guide.png" alt="Illustrated guide showing three measurement bands around the torso." width={354} height={1190} />
            </div>
            <figcaption>Measurement guide</figcaption>
          </figure>
        </div>
        <p>Unavailable measurements are shown as a dash.</p>
      </section>
    </aside>
  </div>;
}
