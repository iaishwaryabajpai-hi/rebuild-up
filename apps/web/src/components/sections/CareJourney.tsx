'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Eyebrow } from '../primitives/Eyebrow';
import { GlassCard } from '../primitives/GlassCard';
import { DynamicCard } from '../primitives/DynamicCard';
import { Button } from '../primitives/Button';
import {
  Stethoscope,
  ShieldCheck,
  Truck,
  HeartPulse,
  Activity,
  CheckCircle2,
  Lock,
} from '../Icons';

export interface JourneyStep {
  step: string;
  title: string;
  badge: string;
  shortDesc: string;
  detail: string[];
  timing: string;
  regulatoryNote: string;
  icon: React.ReactNode;
}

const JOURNEY_STEPS: JourneyStep[] = [
  {
    step: '01',
    title: 'Medical Intake & Risk Screening',
    badge: 'Digital Intake',
    shortDesc: 'Comprehensive metabolic health questionnaire and contraindication review.',
    detail: [
      'Validated screening for BMI, metabolic markers, personal & family medical history',
      'Rigorous exclusion criteria check: MEN 2, medullary thyroid carcinoma, acute pancreatitis',
      'Initial baseline profiling for lean mass protection requirements',
    ],
    timing: '5 Minutes',
    regulatoryNote: 'NMC Telemedicine Practice Guidelines compliant patient consent',
    icon: <ShieldCheck className="w-5 h-5 text-[var(--accent)]" />,
  },
  {
    step: '02',
    title: 'Physician Video Consultation',
    badge: 'NMC Doctor',
    shortDesc: 'Direct 1-on-1 telemedicine appointment with an NMC-registered clinician.',
    detail: [
      'Comprehensive clinical interview and lab work evaluation',
      'Personalized review of metabolic goals, dietary habits, and dosage strategy',
      'Mutual decision on whether peptide pharmacotherapy is medically appropriate',
    ],
    timing: 'Day 1–2',
    regulatoryNote: 'Doctor registration number and digital consultation record retained',
    icon: <Stethoscope className="w-5 h-5 text-[var(--accent-soft)]" />,
  },
  {
    step: '03',
    title: 'Schedule H e-Prescription & Payment Gate',
    badge: 'Prescription Gate',
    shortDesc: 'Payment authorization captured only AFTER clinical doctor approval.',
    detail: [
      'Digitally signed Schedule H e-prescription generated with doctor credentials',
      'Payment processed only after approval; zero charge if doctor advises against medication',
      '100% automated refund guarantee for patients screened as clinically ineligible',
    ],
    timing: 'Instant Post-Consult',
    regulatoryNote: 'Complies with Indian Drugs & Cosmetics Act (Schedule H Gating)',
    icon: <Lock className="w-5 h-5 text-[var(--gold)]" />,
  },
  {
    step: '04',
    title: 'Cold-Chain Pharmacy Dispatch',
    badge: '2°C to 8°C Verified',
    shortDesc: 'Smart temperature-monitored packaging shipped directly to your door.',
    detail: [
      'Dispensed exclusively by certified partner pharmacies under licensed pharmacist supervision',
      'Packaged in validated Phase Change Material (PCM) boxes with real-time temperature telemetry',
      'Express courier delivery with live tracking and doorstep handover',
    ],
    timing: '24–48 Hours',
    regulatoryNote: 'WHO Good Distribution Practices (GDP) cold-chain compliance',
    icon: <Truck className="w-5 h-5 text-[var(--accent)]" />,
  },
  {
    step: '05',
    title: 'InBody 260S Scan & Nurse Onboarding',
    badge: 'Clinical BIA & Nurse',
    shortDesc: 'A certified nurse visits your residence for InBody 260S scan and injection onboarding.',
    detail: [
      'Clinical InBody 260S scan: 8-point tactile electrodes measure trunk and limbs independently (≤2.8% error)',
      'Baseline vitals recording (blood pressure, resting heart rate, metabolic markers)',
      'Hands-on micro-needle injection technique training and dosage verification',
      'Safe clinical sharps disposal container setup and biohazard protocol',
    ],
    timing: 'Upon Delivery',
    regulatoryNote: 'Indian Nursing Council standard operating procedures & InBody clinical protocols',
    icon: <HeartPulse className="w-5 h-5 text-[var(--accent-soft)]" />,
  },
  {
    step: '06',
    title: 'Longitudinal Telemetry & Verified Fat Loss',
    badge: 'Muscle Preserved',
    shortDesc: 'Ongoing physician chat, metabolic app tracking, and muscle-preservation analytics.',
    detail: [
      'Daily protein defense and photo nutrition tracking with your dedicated human diet coach',
      'Monthly InBody 260S trend lines to ensure weight lost is visceral fat, not lean muscle',
      'Wearable sync (Whoop, Apple Health) paired with 10–20 min structured home workouts',
      '31–45% muscle loss prevented with sustainable metabolic set-point tapering',
    ],
    timing: 'Ongoing (Months 1–12)',
    regulatoryNote: 'Full clinical record portability and longitudinal audit trail',
    icon: <Activity className="w-5 h-5 text-[var(--gold)]" />,
  },
];

export function CareJourney() {
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const activeStep = JOURNEY_STEPS[activeStepIndex];

  return (
    <section
      className="relative py-24 sm:py-36 px-6 sm:px-10 lg:px-12 bg-transparent text-[var(--text-primary)]"
      aria-label="Care Journey and Clinical Process"
    >
      <div className="max-w-[1200px] mx-auto">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16 sm:mb-20">
          <Eyebrow className="justify-center mb-4" withLine={false}>
            THE SIX-PILLAR CLINICAL PATHWAY
          </Eyebrow>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-white tracking-[-0.015em] mb-4 leading-[1.14]">
            Your Complete <em className="font-serif italic font-normal text-[#9EC490]">Clinical Journey.</em>
          </h2>
          <p className="font-sans text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
            From initial risk stratification to in-home nurse onboarding, every phase is engineered around medical safety, clinical efficacy, and patient dignity.
          </p>
        </div>

        {/* Desktop & Mobile Interactive Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left: 6-Step Vertical Timeline List (5 cols) */}
          <div className="lg:col-span-5 space-y-3">
            {JOURNEY_STEPS.map((stepItem, idx) => {
              const isActive = idx === activeStepIndex;
              return (
                <div
                  key={stepItem.step}
                  onClick={() => setActiveStepIndex(idx)}
                  className={`p-4 sm:p-5 rounded-2xl cursor-pointer transition-all duration-300 border flex items-center justify-between ${
                    isActive
                      ? 'bg-[#063A26]/80 border-[var(--accent)] shadow-[0_8px_30px_rgba(41,172,122,0.25)]'
                      : 'bg-white/[0.02] border-white/10 hover:bg-white/[0.05] hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <span
                      className={`font-mono text-xs font-bold w-8 h-8 rounded-full flex items-center justify-center ${
                        isActive
                          ? 'bg-[var(--accent)] text-white'
                          : 'bg-white/5 text-[var(--text-secondary)]'
                      }`}
                    >
                      {stepItem.step}
                    </span>
                    <div>
                      <h4
                        className={`font-sans font-semibold text-xs sm:text-sm ${
                          isActive ? 'text-white' : 'text-white/80'
                        }`}
                      >
                        {stepItem.title}
                      </h4>
                      <span className="font-sans text-[11px] text-[var(--text-secondary)] line-clamp-1">
                        {stepItem.shortDesc}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-full flex-shrink-0 ml-2 ${
                      isActive
                        ? 'bg-[var(--accent)]/20 text-[var(--accent-soft)]'
                        : 'bg-white/5 text-white/40'
                    }`}
                  >
                    {stepItem.timing}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Right: Active Step Deep Dive Card (7 cols) */}
          <div className="lg:col-span-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeStep.step}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              >
                <DynamicCard
                  enableTilt
                  enableFloat
                  floatDistance={6}
                  floatDuration={6}
                  className="p-8 sm:p-12 shadow-[0_24px_80px_rgba(0,0,0,0.7)]"
                >
                  {/* Step Header */}
                  <div className="flex items-center justify-between pb-6 border-b border-white/10 mb-6">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                        {activeStep.icon}
                      </div>
                      <div>
                        <span className="text-[10px] font-mono uppercase tracking-widest text-[var(--accent)] block">
                          STEP {activeStep.step} OF 06
                        </span>
                        <h3 className="font-serif text-2xl sm:text-3xl text-white">
                          {activeStep.title}
                        </h3>
                      </div>
                    </div>
                    <span className="text-xs font-mono px-3 py-1 rounded-full bg-[var(--accent)]/15 border border-[var(--accent)]/30 text-[var(--accent-soft)]">
                      {activeStep.badge}
                    </span>
                  </div>

                  {/* Summary */}
                  <p className="font-sans text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed mb-6">
                    {activeStep.shortDesc}
                  </p>

                  {/* Bullet details */}
                  <div className="space-y-3 mb-8">
                    {activeStep.detail.map((bullet, i) => (
                      <div key={i} className="flex items-start gap-3">
                        <CheckCircle2 className="w-4 h-4 text-[var(--accent)] mt-0.5 flex-shrink-0" />
                        <span className="font-sans text-xs sm:text-sm text-white/90 leading-snug">
                          {bullet}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Regulatory & Safety Guarantee Footer */}
                  <div className="pt-6 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="text-[11px] font-sans text-white/60">
                      <span className="text-[var(--gold)] font-medium">Compliance: </span>
                      <span>{activeStep.regulatoryNote}</span>
                    </div>

                    <Button
                      variant="primary"
                      size="sm"
                      arrow
                      href="/checkout"
                    >
                      Begin Consultation
                    </Button>
                  </div>
                </DynamicCard>
              </motion.div>
            </AnimatePresence>
          </div>

        </div>
      </div>
    </section>
  );
}
