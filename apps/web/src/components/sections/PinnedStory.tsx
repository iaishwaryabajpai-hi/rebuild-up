'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Eyebrow } from '../primitives/Eyebrow';
import { GlassCard } from '../primitives/GlassCard';
import { DynamicCard } from '../primitives/DynamicCard';
import { Button } from '../primitives/Button';
import { ShieldCheck, Activity, Award, CheckCircle2 } from '../Icons';

interface StoryStep {
  id: string;
  stepNumber: string;
  tabLabel: string;
  headline: string;
  subhead: string;
  muscleMetric: string;
  muscleLabel: string;
  fatMetric: string;
  fatLabel: string;
  metabolismStatus: string;
  hormoneStatus: string;
  badge: string;
  citation: string;
}

const STORY_STEPS: StoryStep[] = [
  {
    id: 'unsupervised-trap',
    stepNumber: '01',
    tabLabel: 'Unsupervised GLP-1 Trap',
    headline: '31–45% of weight lost on GLP-1 without supervision is muscle, not fat.',
    subhead:
      'Generic GLP-1 drugs just dropped to ₹1,290/month. But without clinical supervision, InBody 260S tracking, and targeted muscle nutrition, 31–45% of weight lost is structural muscle tissue — leading to weakness, reduced immunity, and metabolic rebound.',
    muscleMetric: '31–45%',
    muscleLabel: 'Muscle Lost Unsupervised',
    fatMetric: 'Rebound',
    fatLabel: 'Visceral Fat Accumulation',
    metabolismStatus: 'Metabolic rate drops drastically due to skeletal muscle wasting',
    hormoneStatus: 'Appetite rebounds post-cessation; metabolic adaptation ensues',
    badge: 'Clinical Evidence',
    citation: 'Healio 2024 & Lancet Diabetes & Endocrinology: 31–45% lean mass loss on unguided GLP-1',
  },
  {
    id: 'rebuild-up-defense',
    stepNumber: '02',
    tabLabel: 'The REBUILD UP® Protocol',
    headline: 'Doctor-guided GLP-1 access with clinical InBody 260S tracking.',
    subhead:
      'Rebuild Up wraps physician consultations, licensed pharmacy dispensing, monthly 8-point InBody 260S clinical scans, and targeted protein/multivitamins into an integrated at-home care protocol starting at ₹11,499/month (40% cheaper than competitors).',
    muscleMetric: '< 5%',
    muscleLabel: 'Lean Mass Sparing (<5% variance)',
    fatMetric: '-16.8%',
    fatLabel: 'Verified Visceral Adipose Loss',
    metabolismStatus: 'Basal metabolic rate fully defended by intact muscle and InBody tracking',
    hormoneStatus: 'Endogenous satiety signaling restored; insulin sensitivity normalized',
    badge: 'Doctor-Led Protocol',
    citation: 'InBody 260S BIA Precision (≤2.8% Error) & STEP-1 Trial Benchmarks',
  },
  {
    id: 'long-term-maintenance',
    stepNumber: '03',
    tabLabel: 'PCOS & Longitudinal Health',
    headline: 'Permanent set-point reset built for the 70% undiagnosed with PCOS.',
    subhead:
      '1 in 5 young Indian women have PCOS, and 70% remain undiagnosed. Through private at-home workouts, continuous diet coach telemetry, and gradual dosage tapering, Rebuild Up permanently resets your metabolic set-point without public gym friction.',
    muscleMetric: '+100%',
    muscleLabel: 'Muscle Integrity Preserved',
    fatMetric: 'Sustained',
    fatLabel: 'Permanent Set-Point Reset',
    metabolismStatus: 'Resting metabolic rate stabilized with preserved lean mass',
    hormoneStatus: 'Insulin resistance reversed; androgen and hormonal balance supported',
    badge: 'PCOS-First Strategy',
    citation: 'PGIMER Chandigarh PCOS Patient Awareness Study & ICMR-INDIAB-17 Guidelines',
  },
];

export function PinnedStory() {
  const [activeStepIndex, setActiveStepIndex] = useState(1); // Default to Step 2 (The Solution)
  const currentStep = STORY_STEPS[activeStepIndex];

  return (
    <section
      className="relative py-24 sm:py-36 px-6 sm:px-10 lg:px-12 bg-transparent text-[var(--text-primary)]"
      aria-label="Metabolic Science and Story"
    >
      {/* Background Subtle Gradient */}
      <div
        className="absolute inset-0 pointer-events-none opacity-20"
        style={{
          background:
            'radial-gradient(circle at 80% 20%, rgba(41,172,122,0.2) 0%, transparent 60%)',
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-[1200px] mx-auto">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16 sm:mb-20">
          <Eyebrow className="justify-center mb-4" withLine={false}>
            METABOLIC RESET PROTOCOL
          </Eyebrow>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-white tracking-[-0.01em] mb-5 leading-[1.12]">
            Ditch the crash diets.{' '}
            <span className="block sm:inline">
              Embrace clinical <em className="italic text-[var(--accent-soft)] font-normal">precision.</em>
            </span>
          </h2>
          <p className="font-sans text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
            Sustainable fat loss is a biochemical challenge, not a test of willpower. Discover why traditional diets fail and how clinician-supervised peptide therapy safeguards your metabolic engine.
          </p>
        </div>

        {/* Step Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4 mb-12">
          {STORY_STEPS.map((step, idx) => {
            const isActive = idx === activeStepIndex;
            return (
              <button
                key={step.id}
                onClick={() => setActiveStepIndex(idx)}
                className={`relative px-5 py-3 rounded-full text-xs sm:text-sm font-semibold transition-all duration-300 flex items-center gap-2.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent)] ${isActive
                  ? 'bg-[#FAF8F5] text-[#041F14] shadow-[0_4px_24px_rgba(0,0,0,0.35)] scale-105'
                  : 'bg-white/[0.04] text-[var(--text-secondary)] hover:bg-white/[0.08] hover:text-white border border-white/10'
                  }`}
              >
                <span
                  className={`font-mono text-[10px] px-1.5 py-0.5 rounded-full ${isActive ? 'bg-black/10 text-[#041F14]' : 'bg-white/10 text-white/60'
                    }`}
                >
                  {step.stepNumber}
                </span>
                <span>{step.tabLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Interactive Story Showcase Card */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <DynamicCard
              enableTilt
              enableFloat
              floatDistance={5}
              floatDuration={7}
              highlighted={activeStepIndex === 1}
              className="p-8 sm:p-12 lg:p-14"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">

                {/* Left Column: Clinical Narrative */}
                <div className="lg:col-span-7 flex flex-col items-start">
                  <div className="flex items-center gap-3 mb-4">
                    <span className="font-mono text-xs text-[var(--accent-soft)] tracking-widest uppercase">
                      STAGE {currentStep.stepNumber} OF 03
                    </span>
                    <span className="w-1 h-1 rounded-full bg-white/40" />
                    <span className="text-[10px] font-mono uppercase px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-[var(--gold)]">
                      {currentStep.badge}
                    </span>
                  </div>

                  <h3 className="font-serif text-2xl sm:text-3xl lg:text-4xl text-white mb-4 leading-tight">
                    {currentStep.headline}
                  </h3>

                  <p className="font-sans text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed mb-8">
                    {currentStep.subhead}
                  </p>

                  {/* Physiological mechanism breakdown */}
                  <div className="w-full space-y-3.5 pt-6 border-t border-white/10 text-xs font-sans">
                    <div className="flex items-start gap-3">
                      <span className="w-2 h-2 rounded-full bg-[var(--accent)] mt-1.5 flex-shrink-0" />
                      <div>
                        <strong className="text-white font-medium">Metabolic Rate: </strong>
                        <span className="text-[var(--text-secondary)]">
                          {currentStep.metabolismStatus}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <span className="w-2 h-2 rounded-full bg-[var(--gold)] mt-1.5 flex-shrink-0" />
                      <div>
                        <strong className="text-white font-medium">Satiety Hormones: </strong>
                        <span className="text-[var(--text-secondary)]">
                          {currentStep.hormoneStatus}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Scientific Citation */}
                  <div className="mt-8 text-[11px] font-sans text-white/45 italic">
                    Source: {currentStep.citation}
                  </div>
                </div>

                {/* Right Column: Dynamic Biomarker Metric Cards */}
                <div className="lg:col-span-5 flex flex-col gap-5 w-full">

                  {/* Metric 1: Muscle Preservation / Loss */}
                  <div className="p-6 rounded-2xl bg-black/40 border border-white/10 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-mono text-[var(--text-secondary)] uppercase block">
                        Lean Body Mass Impact
                      </span>
                      <span className="text-xs text-white/70 mt-1 block">
                        {currentStep.muscleLabel}
                      </span>
                    </div>
                    <div className="text-right">
                      <span
                        className={`font-serif text-3xl sm:text-4xl font-bold ${activeStepIndex === 0
                          ? 'text-rose-400'
                          : 'text-[var(--accent)]'
                          }`}
                      >
                        {currentStep.muscleMetric}
                      </span>
                    </div>
                  </div>

                  {/* Metric 2: Fat Loss Target */}
                  <div className="p-6 rounded-2xl bg-black/40 border border-white/10 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-mono text-[var(--text-secondary)] uppercase block">
                        Visceral Fat Trajectory
                      </span>
                      <span className="text-xs text-white/70 mt-1 block">
                        {currentStep.fatLabel}
                      </span>
                    </div>
                    <div className="text-right">
                      <span
                        className={`font-serif text-3xl sm:text-4xl font-bold ${activeStepIndex === 0
                          ? 'text-rose-400'
                          : 'text-[var(--accent-soft)]'
                          }`}
                      >
                        {currentStep.fatMetric}
                      </span>
                    </div>
                  </div>

                  {/* Interactive CTA to next step or intake */}
                  <div className="pt-2 flex justify-between items-center">
                    <button
                      onClick={() =>
                        setActiveStepIndex((prev) => (prev + 1) % STORY_STEPS.length)
                      }
                      className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--accent-soft)] hover:text-white transition-colors"
                    >
                      <span>Explore Next Stage</span>
                      <span>→</span>
                    </button>

                    <Button variant="primary" size="sm" arrow href="/checkout">
                      Get Evaluated
                    </Button>
                  </div>

                </div>

              </div>
            </DynamicCard>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
