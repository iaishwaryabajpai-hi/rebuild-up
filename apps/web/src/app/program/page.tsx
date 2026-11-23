'use client';

import React from 'react';
import Link from 'next/link';
import { SiteHeader } from '../../components/SiteHeader';
import { SyringeIcon, BowlIcon, DumbbellIcon, InfinityIcon } from '../../components/BrandIcons';
import { ShieldCheck, Stethoscope, HeartPulse, Activity } from '../../components/Icons';

export default function ProgramPage() {
  const steps = [
    {
      num: '01',
      title: 'Digital Health & Metabolic Triage',
      desc: 'Complete our 2-minute clinical intake. We analyze your BMI, metabolic biomarkers, previous weight-loss history, and screen for GLP-1 contraindications (MTC, MEN-2, pancreatitis).',
      highlight: 'Instant eligibility calculation',
      icon: <ShieldCheck className="w-5 h-5 text-[var(--accent)]" />,
    },
    {
      num: '02',
      title: '1-on-1 Physician Teleconsultation',
      desc: 'A dedicated board-certified endocrinologist conducts a comprehensive video review. They review your metabolic panels, discuss clinical goals, and author your personalized prescription.',
      highlight: 'MD evaluation & dose customization',
      icon: <Stethoscope className="w-5 h-5 text-[var(--accent-soft)]" />,
    },
    {
      num: '03',
      title: 'Active 2°C–8°C Cold-Chain Dispatch',
      desc: 'Your medication and clinical nutrition are prepared at our licensed pharmacy hub and shipped in temperature-assured packaging with active IoT thermal loggers to guarantee peptide potency.',
      highlight: 'Zero temperature degradation',
      icon: <SyringeIcon size={20} className="text-[var(--gold)]" />,
    },
    {
      num: '04',
      title: 'In-Person Registered Nurse Home Visit',
      desc: 'A registered nurse visits your home for your first injection. They verify the cold-chain temperature indicator, conduct baseline metabolic vitals, and coach you on painless self-injection.',
      highlight: 'Hands-on clinical safety onboarding',
      icon: <HeartPulse className="w-5 h-5 text-[var(--accent)]" />,
    },
    {
      num: '05',
      title: 'Sarcopenia Defense & Weekly Micro-Titration',
      desc: 'You begin daily Complete Nutrition (28g protein + 3.2g leucine) to protect lean skeletal muscle. Your doctor monitors symptoms weekly and titrates your dose safely to avoid nausea.',
      highlight: 'mTOR activation & 89% muscle retained',
      icon: <BowlIcon size={20} className="text-[var(--accent-soft)]" />,
    },
    {
      num: '06',
      title: 'The Structured Metabolic Exit-Ramp',
      desc: 'Once your target body fat percentage is achieved, we begin a gradual 8-week medication taper while solidifying your lean mass nutrition, ensuring permanent weight maintenance.',
      highlight: 'Zero rebound weight regain',
      icon: <Activity className="w-5 h-5 text-[var(--gold)]" />,
    },
  ];

  return (
    <div className="min-h-screen bg-[#040805] text-[#FAF8F5] antialiased selection:bg-[var(--accent)] selection:text-white relative overflow-x-hidden">
      {/* ── Fixed Clean Brand Header ── */}
      <SiteHeader activeRoute="program" />

      {/* ── Ambient Forest Sanctuary Backdrop ── */}
      <div
        className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
        aria-hidden="true"
      >
        <div
          className="absolute top-0 left-1/2 -translate-x-1/2 w-[1200px] h-[700px] opacity-25 blur-[140px]"
          style={{
            background: 'radial-gradient(ellipse 60% 40% at 50% 10%, rgba(41,172,122,0.5), rgba(198,167,103,0.18) 50%, transparent 75%)',
          }}
        />
        <div
          className="absolute top-[40%] -right-[15%] w-[800px] h-[800px] opacity-15 blur-[160px]"
          style={{
            background: 'radial-gradient(circle, rgba(41,172,122,0.4) 0%, transparent 70%)',
          }}
        />
      </div>

      {/* ── Hero Editorial Header ── */}
      <section className="relative z-10 pt-36 sm:pt-44 pb-20 sm:pb-24 border-b border-white/[0.08] overflow-hidden text-center">
        <div className="max-w-[1240px] mx-auto px-6 sm:px-10 lg:px-12">
          {/* Eyebrow */}
          <div className="inline-flex items-center gap-3 mb-6">
            <span className="font-sans text-[11px] sm:text-xs font-semibold tracking-[0.22em] text-[#E2DFD8] uppercase select-none">
              PHYSICIAN-LED METABOLIC PROTOCOL
            </span>
            <span className="h-[1px] w-12 sm:w-16 bg-white/40 flex-shrink-0" aria-hidden="true" />
          </div>

          {/* Display Headline */}
          <h1 className="font-serif text-[42px] sm:text-[56px] lg:text-[70px] leading-[1.08] tracking-[-0.015em] text-white font-normal mb-6 max-w-4xl mx-auto">
            The Rebuild Up<br />
            <em className="font-serif italic font-normal text-[#9EC490]">
              Clinical Protocol.
            </em>
          </h1>

          {/* Subtitle */}
          <p className="font-sans text-base sm:text-lg text-[#FAF8F5]/80 max-w-[700px] mx-auto leading-relaxed mb-10">
            Doctor-led GLP-1 access, InBody 260S tracking, and a muscle-preservation system built for the women PCOS left undiagnosed. Starting at ₹11,499/month — 40% cheaper than competitors.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link href="/checkout?plan=core" className="btn-pill-cream">
              <span>Start Core Clinical Triage</span>
              <span className="text-base font-normal">→</span>
            </Link>
            <Link href="/science" className="btn-pill-outline">
              <span>Review Clinical Evidence</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ── The 4 Clinical Pillars ── */}
      <section className="relative z-10 py-24 sm:py-32">
        <div className="max-w-[1240px] mx-auto px-6 sm:px-10 lg:px-12">
          <div className="text-center max-w-2xl mx-auto mb-16 sm:mb-20">
            <div className="inline-flex items-center gap-3 mb-4">
              <span className="font-sans text-[11px] font-semibold tracking-[0.22em] text-[#E2DFD8] uppercase select-none">
                CORE PILLARS
              </span>
              <span className="h-[1px] w-10 bg-white/30" aria-hidden="true" />
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-white tracking-[-0.015em] mb-4 leading-[1.14]">
              Why Rebuild Up Works When{' '}
              <em className="font-serif italic font-normal text-[#9EC490]">Diets Fail.</em>
            </h2>
            <p className="font-sans text-sm sm:text-base text-[#FAF8F5]/70 leading-relaxed">
              Commercial diets slow basal metabolism by burning skeletal muscle. Our multidisciplinary care protects your metabolic engine at every phase.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            {/* Pillar 1 */}
            <div className="glass-card-forest p-8 flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-[rgba(41,172,122,0.15)] border border-[rgba(41,172,122,0.3)] text-[#29AC7A] flex items-center justify-center mb-6">
                  <SyringeIcon size={22} color="#29AC7A" />
                </div>
                <h3 className="font-serif text-xl sm:text-2xl text-white mb-3">
                  Precision Pharmacotherapy
                </h3>
                <p className="font-sans text-xs sm:text-sm text-[#FAF8F5]/70 leading-relaxed">
                  Weekly micro-titrated GLP-1 receptor agonists (Semaglutide / Tirzepatide) silence metabolic food noise and normalize insulin sensitivity.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-white/[0.08] text-[11px] font-mono tracking-wide text-[#9EC490] uppercase">
                Schedule H · Physician Prescribed
              </div>
            </div>

            {/* Pillar 2 */}
            <div className="glass-card-forest p-8 flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-[rgba(198,167,103,0.15)] border border-[rgba(198,167,103,0.3)] text-[#C6A767] flex items-center justify-center mb-6">
                  <BowlIcon size={22} color="#C6A767" />
                </div>
                <h3 className="font-serif text-xl sm:text-2xl text-white mb-3">
                  Sarcopenia Muscle Defense
                </h3>
                <p className="font-sans text-xs sm:text-sm text-[#FAF8F5]/70 leading-relaxed">
                  28g native whey isolate + 3.2g leucine triggers the mTOR threshold, ensuring weight lost comes from visceral adipose tissue, not skeletal muscle.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-white/[0.08] text-[11px] font-mono tracking-wide text-[#C6A767] uppercase">
                3.2g Leucine · mTOR Stimulus
              </div>
            </div>

            {/* Pillar 3 */}
            <div className="glass-card-forest p-8 flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-[rgba(41,172,122,0.15)] border border-[rgba(41,172,122,0.3)] text-[#29AC7A] flex items-center justify-center mb-6">
                  <DumbbellIcon size={22} color="#29AC7A" />
                </div>
                <h3 className="font-serif text-xl sm:text-2xl text-white mb-3">
                  In-Person Nurse Route
                </h3>
                <p className="font-sans text-xs sm:text-sm text-[#FAF8F5]/70 leading-relaxed">
                  A registered nurse visits your doorstep for safe injection training, cold-chain checks, and baseline metabolic vitals measurement.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-white/[0.08] text-[11px] font-mono tracking-wide text-[#9EC490] uppercase">
                Doorstep Visit · INC Certified
              </div>
            </div>

            {/* Pillar 4 */}
            <div className="glass-card-forest p-8 flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-[rgba(198,167,103,0.15)] border border-[rgba(198,167,103,0.3)] text-[#C6A767] flex items-center justify-center mb-6">
                  <InfinityIcon size={22} color="#C6A767" />
                </div>
                <h3 className="font-serif text-xl sm:text-2xl text-white mb-3">
                  Metabolic Exit-Ramp
                </h3>
                <p className="font-sans text-xs sm:text-sm text-[#FAF8F5]/70 leading-relaxed">
                  A planned, gradual medication taper with behavioral habit anchoring so your new set-point holds permanently after completing therapy.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-white/[0.08] text-[11px] font-mono tracking-wide text-[#C6A767] uppercase">
                Zero Rebound · Permanent BMR
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 6-Step Pathway ── */}
      <section className="relative z-10 py-24 sm:py-32 border-t border-white/[0.08]">
        <div className="max-w-[1240px] mx-auto px-6 sm:px-10 lg:px-12">
          <div className="text-center max-w-2xl mx-auto mb-16 sm:mb-20">
            <div className="inline-flex items-center gap-3 mb-4">
              <span className="font-sans text-[11px] font-semibold tracking-[0.22em] text-[#E2DFD8] uppercase select-none">
                PATIENT PATHWAY
              </span>
              <span className="h-[1px] w-10 bg-white/30" aria-hidden="true" />
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-white tracking-[-0.015em] mb-4 leading-[1.14]">
              The 6-Step <em className="font-serif italic font-normal text-[#9EC490]">Clinical Pathway.</em>
            </h2>
            <p className="font-sans text-sm sm:text-base text-[#FAF8F5]/70 leading-relaxed">
              From online intake to long-term set-point maintenance, every touchpoint is physician-governed.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {steps.map((s) => (
              <div
                key={s.num}
                className="glass-card-forest p-8 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="font-serif text-3xl sm:text-4xl font-bold text-[#29AC7A]/40">
                      {s.num}
                    </span>
                    <div className="p-2 rounded-xl bg-white/[0.05] border border-white/10">
                      {s.icon}
                    </div>
                  </div>
                  <h3 className="font-serif text-xl sm:text-2xl text-white mb-3">
                    {s.title}
                  </h3>
                  <p className="font-sans text-xs sm:text-sm text-[#FAF8F5]/70 leading-relaxed mb-6">
                    {s.desc}
                  </p>
                </div>
                <div className="pt-4 border-t border-white/[0.08] flex items-center gap-2 text-xs font-semibold text-[#9EC490]">
                  <span>✓</span>
                  <span>{s.highlight}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Bottom Call to Action */}
          <div className="mt-16 text-center">
            <Link href="/checkout?plan=core" className="btn-pill-cream text-base px-9 py-4">
              <span>Start Core Clinical Protocol Now</span>
              <span className="text-lg">→</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
