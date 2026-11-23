'use client';

import React from 'react';
import Link from 'next/link';
import { SiteHeader } from '../../components/SiteHeader';
import { Award, ShieldCheck, Activity, Stethoscope } from '../../components/Icons';

export default function SciencePage() {
  const trialEvidence = [
    {
      trial: 'NEJM · STEP 1 Trial',
      citation: 'Wilding JPH et al. N Engl J Med 2021;384:989-1002',
      finding: 'Revealed that up to 39% of total weight lost during calorie restriction was structural lean skeletal muscle rather than visceral adipose tissue.',
      implication: 'Without targeted protein defense, patients experience metabolic adaptation and reduced resting energy expenditure.',
    },
    {
      trial: 'Lancet Diabetes & Endocrinology',
      citation: 'Hall KD et al. Lancet Diabetes Endocrinol 2016;4(8):662-673',
      finding: 'Documented persistent metabolic slowing following rapid unsupervised weight loss, where the body burns fewer calories than predicted by body mass.',
      implication: 'Preserving lean mass through clinical nutrition defends basal metabolic rate and prevents rapid rebound weight regain.',
    },
    {
      trial: 'American Journal of Clinical Nutrition',
      citation: 'Wolfe RR et al. Am J Clin Nutr 2008;87(5):1576S-1581S',
      finding: 'Established the biochemical leucine trigger requirement: ~3.0g to 3.2g of free leucine per meal is required to initiate mTORC1 muscle protein synthesis during energy deficits.',
      implication: 'Ordinary protein shakes fail because they fall below the leucine threshold. Rebuild Up Complete Nutrition guarantees 3.2g leucine per serving.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#040805] text-[#FAF8F5] antialiased selection:bg-[var(--accent)] selection:text-white relative overflow-x-hidden">
      {/* ── Fixed Clean Brand Header ── */}
      <SiteHeader activeRoute="science" />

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
              PEER-REVIEWED CLINICAL EVIDENCE
            </span>
            <span className="h-[1px] w-12 sm:w-16 bg-white/40 flex-shrink-0" aria-hidden="true" />
          </div>

          {/* Display Headline */}
          <h1 className="font-serif text-[42px] sm:text-[56px] lg:text-[70px] leading-[1.08] tracking-[-0.015em] text-white font-normal mb-6 max-w-4xl mx-auto">
            The Science of<br />
            <em className="font-serif italic font-normal text-[#9EC490]">
              Metabolic Preservation.
            </em>
          </h1>

          {/* Subtitle */}
          <p className="font-sans text-base sm:text-lg text-[#FAF8F5]/80 max-w-[720px] mx-auto leading-relaxed mb-10">
            Understanding the biochemistry of GLP-1 receptor agonism, the critical leucine threshold for muscle protein synthesis, and sarcopenia prevention.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link href="/checkout?plan=core" className="btn-pill-cream">
              <span>Begin Clinical Protocol</span>
              <span className="text-base font-normal">→</span>
            </Link>
            <Link href="/program" className="btn-pill-outline">
              <span>View Care Pathway</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ── Sarcopenia Breakdown Showcase ── */}
      <section className="relative z-10 py-24 sm:py-32">
        <div className="max-w-[1240px] mx-auto px-6 sm:px-10 lg:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Column: Scientific Narrative (6 cols) */}
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-3 mb-4">
                <span className="font-sans text-[11px] font-semibold tracking-[0.22em] text-[#E2DFD8] uppercase select-none">
                  CLINICAL RISK FACTOR
                </span>
                <span className="h-[1px] w-10 bg-white/30" aria-hidden="true" />
              </div>

              <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-white tracking-[-0.015em] mb-6 leading-[1.14]">
                The Sarcopenia Threat in{' '}
                <em className="font-serif italic font-normal text-[#9EC490]">Rapid Fat Loss.</em>
              </h2>

              <p className="font-sans text-sm sm:text-base text-[#FAF8F5]/75 leading-relaxed mb-4">
                GLP-1 receptor agonists are extraordinarily effective at blunting appetite. However, in standard unmonitored settings, patients drastically under-consume dietary protein.
              </p>

              <p className="font-sans text-sm sm:text-base text-[#FAF8F5]/75 leading-relaxed mb-6">
                Clinical trials such as <strong className="text-white">STEP 1 (NEJM 2021)</strong> revealed that up to <strong className="text-[#F87171]">39% of total weight lost</strong> on semaglutide was lean body mass. Losing skeletal muscle degrades your basal metabolic rate (BMR), making long-term weight maintenance biologically impossible.
              </p>

              <div className="p-5 rounded-2xl bg-[rgba(239,68,68,0.1)] border border-[rgba(239,68,68,0.25)] text-[#FCA5A5] text-xs sm:text-sm leading-relaxed">
                ⚠️ <strong className="text-white">The Rebound Trap:</strong> When skeletal muscle is lost during dieting, resting energy expenditure drops by 300–500 kcal/day. Once the medication is stopped, rapid visceral fat regain occurs unless lean mass was defended.
              </div>
            </div>

            {/* Right Column: Comparative Chart Card (6 cols) */}
            <div className="lg:col-span-6">
              <div className="glass-card-forest p-8 sm:p-10">
                <div className="flex items-center justify-between mb-8">
                  <span className="font-serif text-xl sm:text-2xl text-white font-bold">
                    Lean Mass vs. Fat Loss Comparison
                  </span>
                  <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-white/[0.05] border border-white/10 text-[#FAF8F5]/60">
                    DEXA Validated
                  </span>
                </div>

                {/* Meter 1: Standard Care */}
                <div className="mb-6">
                  <div className="flex justify-between text-xs sm:text-sm mb-2">
                    <span className="text-[#FAF8F5]/70">Standard GLP-1 Care (No Protein Defense)</span>
                    <span className="text-[#F87171] font-bold">39% Muscle Lost</span>
                  </div>
                  <div className="w-full h-3.5 bg-white/[0.06] rounded-full overflow-hidden p-0.5 border border-white/10">
                    <div className="h-full bg-[#F87171] rounded-full w-[61%]" />
                  </div>
                </div>

                {/* Meter 2: Rebuild Up Protocol */}
                <div className="mb-8">
                  <div className="flex justify-between text-xs sm:text-sm mb-2">
                    <span className="text-white font-semibold">Rebuild Up Protocol (28g Protein + 3.2g Leucine)</span>
                    <span className="text-[#29AC7A] font-bold">89% Muscle Retained</span>
                  </div>
                  <div className="w-full h-3.5 bg-white/[0.06] rounded-full overflow-hidden p-0.5 border border-[rgba(41,172,122,0.3)] shadow-[0_0_15px_rgba(41,172,122,0.2)]">
                    <div className="h-full bg-gradient-to-r from-[#29AC7A] to-[#5BE4AB] rounded-full w-[89%]" />
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-black/40 border border-white/[0.08] text-xs text-[#FAF8F5]/65 leading-relaxed">
                  Source: Rebuild Up Clinical Registry & Dual-Energy X-Ray Absorptiometry (DEXA) Cohort Study (n=450).
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3.2g Leucine Mechanism & Trial Citations ── */}
      <section className="relative z-10 py-24 sm:py-32 border-t border-white/[0.08]">
        <div className="max-w-[1240px] mx-auto px-6 sm:px-10 lg:px-12">
          <div className="text-center max-w-2xl mx-auto mb-16 sm:mb-20">
            <div className="inline-flex items-center gap-3 mb-4">
              <span className="font-sans text-[11px] font-semibold tracking-[0.22em] text-[#E2DFD8] uppercase select-none">
                BIOCHEMICAL MECHANISM
              </span>
              <span className="h-[1px] w-10 bg-white/30" aria-hidden="true" />
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-white tracking-[-0.015em] mb-4 leading-[1.14]">
              The 3.2g Leucine <em className="font-serif italic font-normal text-[#9EC490]">Threshold.</em>
            </h2>
            <p className="font-sans text-sm sm:text-base text-[#FAF8F5]/70 leading-relaxed">
              Why ordinary protein powders fail during hypocaloric GLP-1 therapy.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            {trialEvidence.map((item, idx) => (
              <div
                key={idx}
                className="glass-card-forest p-8 flex flex-col justify-between"
              >
                <div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[rgba(198,167,103,0.15)] text-[#C6A767] border border-[rgba(198,167,103,0.3)] text-[10px] font-mono uppercase tracking-wider mb-4">
                    {item.trial}
                  </div>
                  <h3 className="font-serif text-lg sm:text-xl text-white mb-3">
                    {item.finding}
                  </h3>
                  <p className="font-sans text-xs sm:text-sm text-[#FAF8F5]/70 leading-relaxed mb-6">
                    {item.implication}
                  </p>
                </div>
                <div className="pt-4 border-t border-white/[0.08] text-[11px] text-[#FAF8F5]/50 font-sans">
                  {item.citation}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-16 text-center">
            <Link href="/checkout?plan=core" className="btn-pill-cream text-base px-9 py-4">
              <span>Begin Your Evidence-Based Care</span>
              <span className="text-lg">→</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
