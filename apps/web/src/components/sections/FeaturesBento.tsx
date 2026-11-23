
'use client';

import React, { useState, useEffect } from 'react';
import { motion, useReducedMotion, AnimatePresence } from 'framer-motion';
import { Eyebrow } from '../primitives/Eyebrow';
import { GlassCard } from '../primitives/GlassCard';
import { DynamicCard } from '../primitives/DynamicCard';
import {
  Stethoscope,
  Activity,
  Truck,
  HeartPulse,
  ShieldCheck,
  CheckCircle2,
  Clock,
} from '../Icons';
import { SyringeIcon, BowlIcon } from '../BrandIcons';

// ============================================================================
// CARD 1: Care Wheel (Built backwards from muscle preservation, Slide 10)
// ============================================================================
const CARE_PILLARS = [
  {
    role: 'Doctor-Led GLP-1 Access',
    detail: 'NMC Telemedicine consult + licensed partner pharmacy dispensing',
    badge: 'Physician First',
    icon: <Stethoscope className="w-4 h-4 text-[var(--accent)]" />,
  },
  {
    role: 'Monthly InBody 260S Check',
    detail: 'Clinical-grade 8-point BIA: fat vs muscle tracked separately',
    badge: '≤2.8% Error',
    icon: <Activity className="w-4 h-4 text-[var(--accent-soft)]" />,
  },
  {
    role: 'AI Activity Ecosystem',
    detail: 'Whoop, Apple Health, and wearable sync in one unified dashboard',
    badge: 'Biomarkers',
    icon: <HeartPulse className="w-4 h-4 text-[var(--gold)]" />,
  },
  {
    role: 'Structured Home Workouts',
    detail: '10–20 min bodyweight & dumbbell routines for muscle defense',
    badge: 'Private At-Home',
    icon: <ShieldCheck className="w-4 h-4 text-[var(--accent)]" />,
  },
  {
    role: 'AI-Powered Nutrition Tracking',
    detail: 'Photo-based meal logging plus human diet coach guidance',
    badge: 'Diet Coach',
    icon: <BowlIcon size={16} className="text-[var(--accent-soft)]" />,
  },
  {
    role: 'Targeted Supplement Layer',
    detail: 'Clinical protein + multivitamin dosed to lean-mass targets',
    badge: 'Nutraceutical',
    icon: <SyringeIcon size={16} className="text-[var(--gold)]" />,
  },
];

function CareWheelWidget() {
  const [activeIndex, setActiveIndex] = useState(0);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (shouldReduceMotion) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % CARE_PILLARS.length);
    }, 3200);
    return () => clearInterval(timer);
  }, [shouldReduceMotion]);

  return (
    <div className="w-full flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between mb-4">
          <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--accent)]">
            Doctor-Led System
          </span>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[var(--text-secondary)]">
            6 Clinical Pillars
          </span>
        </div>
        <h3 className="font-serif text-2xl sm:text-3xl text-white mb-2">
          Built Backwards from Muscle Preservation
        </h3>
        <p className="font-sans text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed mb-6">
          Generic GLP-1 drugs just got cheap. The system around them didn&apos;t. 31–45% of weight lost on GLP-1 without supervision is muscle, not fat. Rebuild Up wraps physician consultations, InBody 260S tracking, and daily muscle nutrition into one integrated care box.
        </p>
      </div>

      {/* Rotating Wheel Stack */}
      <div className="relative bg-black/40 border border-white/10 rounded-2xl p-4 overflow-hidden">
        {/* Subtle active glow bracket */}
        <div className="space-y-2">
          {CARE_PILLARS.map((pillar, idx) => {
            const isActive = idx === activeIndex;
            return (
              <motion.div
                key={pillar.role}
                onClick={() => setActiveIndex(idx)}
                className={`relative flex items-center justify-between p-3 rounded-xl cursor-pointer transition-all duration-300 ${isActive
                    ? 'bg-[#063A26]/90 border border-[var(--accent)]/40 shadow-[0_4px_20px_rgba(41,172,122,0.2)]'
                    : 'bg-white/[0.02] border border-transparent hover:bg-white/[0.05] opacity-50 hover:opacity-80'
                  }`}
                animate={{ scale: isActive ? 1 : 0.98 }}
                transition={{ duration: 0.2 }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`p-1.5 rounded-lg ${isActive ? 'bg-[var(--accent)]/20 text-white' : 'bg-white/5 text-white/60'
                      }`}
                  >
                    {pillar.icon}
                  </div>
                  <div>
                    <h4
                      className={`font-sans font-semibold text-xs tracking-wide ${isActive ? 'text-white' : 'text-white/70'
                        }`}
                    >
                      {pillar.role}
                    </h4>
                    <p className="font-sans text-[11px] text-[var(--text-secondary)] line-clamp-1">
                      {pillar.detail}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`text-[9px] font-mono uppercase px-2 py-0.5 rounded-full ${isActive
                        ? 'bg-[var(--accent)]/20 text-[var(--accent-soft)] border border-[var(--accent)]/40'
                        : 'bg-white/5 text-white/40'
                      }`}
                  >
                    {pillar.badge}
                  </span>
                  {isActive && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] animate-ping" />
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// CARD 2: Daily Progress Widget (Lean mass defense & nutrition telemetry)
// ============================================================================
function ProgressWidget() {
  const [proteinGrams, setProteinGrams] = useState(94);
  const targetProtein = 105;
  const percentage = Math.min(100, Math.round((proteinGrams / targetProtein) * 100));

  // Circumference for 64px radius circle (2 * PI * 54 = 339.29)
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="w-full flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between mb-4">
          <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--accent-soft)]">
            Clinical BIA Technology
          </span>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[var(--accent)]/15 border border-[var(--accent)]/30 text-[var(--accent-soft)]">
            InBody 260S
          </span>
        </div>
        <h3 className="font-serif text-2xl sm:text-3xl text-white mb-2">
          Why InBody 260S, Not a Bathroom Scale
        </h3>
        <p className="font-sans text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed mb-6">
          8-point tactile electrodes measure trunk, both arms, and both legs independently with ≤2.8% precision error. Reproducibility separates verified medical fat loss from device noise.
        </p>
      </div>

      {/* Interactive Telemetry Card */}
      <div className="bg-black/40 border border-white/10 rounded-2xl p-5 space-y-4">
        {/* Top: Circular Protein Goal Meter */}
        <div className="flex items-center justify-between bg-white/[0.03] border border-white/10 rounded-xl p-4">
          <div>
            <span className="text-[11px] font-sans text-[var(--text-secondary)] block">
              Lean Mass Retention Rate
            </span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="font-serif text-2xl font-bold text-white">96.2%</span>
              <span className="font-sans text-xs text-[var(--text-secondary)]">preserved</span>
            </div>
            <span className="text-[10px] text-[var(--accent)] font-medium block mt-1">
              ✓ 5-Segment BIA tracking verified
            </span>
          </div>

          {/* SVG Circular Progress Ring */}
          <div className="relative w-20 h-20 flex items-center justify-center flex-shrink-0">
            <svg className="w-20 h-20 -rotate-90" viewBox="0 0 110 110">
              <circle
                cx="55"
                cy="55"
                r={radius}
                className="stroke-white/10"
                strokeWidth="8"
                fill="transparent"
              />
              <circle
                cx="55"
                cy="55"
                r={radius}
                className="stroke-[var(--accent)] transition-all duration-700 ease-out"
                strokeWidth="8"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                fill="transparent"
              />
            </svg>
            <span className="absolute font-sans font-bold text-xs text-white">
              {percentage}%
            </span>
          </div>
        </div>

        {/* Micro stats: 8-Point Electrodes & ≤2.8% Precision */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white/[0.03] border border-white/10 rounded-xl p-3">
            <span className="text-[10px] font-mono text-[var(--text-secondary)] uppercase block">
              8-Point Electrodes
            </span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="font-sans font-semibold text-sm text-white">5 Segments</span>
            </div>
            <div className="w-full h-1.5 bg-white/10 rounded-full mt-2 overflow-hidden">
              <div className="w-full h-full bg-[var(--accent-soft)] rounded-full" />
            </div>
            <span className="text-[9px] text-white/50 block mt-1">Trunk + Limbs direct</span>
          </div>

          <div className="bg-white/[0.03] border border-white/10 rounded-xl p-3">
            <span className="text-[10px] font-mono text-[var(--text-secondary)] uppercase block">
              Precision Error
            </span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="font-sans font-semibold text-sm text-[var(--accent)]">≤ 2.8%</span>
              <span className="text-[10px] text-white/50">Clinical</span>
            </div>
            <div className="w-full h-1.5 bg-white/10 rounded-full mt-2 overflow-hidden">
              <div className="w-[96%] h-full bg-[var(--accent)] rounded-full" />
            </div>
            <span className="text-[9px] text-white/50 block mt-1">Peer-reviewed testing</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// CARD 3: Cold-Chain Delivery Tracker (Smart packaging & sensor telemetry)
// ============================================================================
function DeliveryTrackerWidget() {
  return (
    <div className="w-full flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between mb-4">
          <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--gold)]">
            Cold-Chain Integrity
          </span>
          {/* Live Sensor Chip */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#063A26] border border-[var(--accent)]/40 text-xs text-white">
            <span className="w-2 h-2 rounded-full bg-[var(--accent)] animate-ping" />
            <span className="font-mono text-[11px] font-semibold">3.8°C</span>
            <span className="text-[10px] text-[var(--accent-soft)]">(Safe 2°C–8°C)</span>
          </div>
        </div>
        <h3 className="font-serif text-2xl sm:text-3xl text-white mb-2">
          Sensor-Tracked Delivery
        </h3>
        <p className="font-sans text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed mb-6">
          Schedule H medication packaged in validated Phase Change Material (PCM) thermal boxes with continuous calibrated temperature logging until doorstep handover.
        </p>
      </div>

      {/* Live Timeline Tracker */}
      <div className="bg-black/40 border border-white/10 rounded-2xl p-5 space-y-4">
        {/* Tracking header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/10 text-xs">
          <span className="font-mono text-white/70">Waybill: RBU-CC-560034-89</span>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/10 text-[var(--accent-soft)]">
            Live Telemetry
          </span>
        </div>

        {/* 3 Step Visual Pipeline */}
        <div className="relative pl-6 space-y-4 border-l border-white/15">
          {/* Step 1: Dispensed */}
          <div className="relative">
            <span className="absolute -left-[31px] top-0.5 w-4 h-4 rounded-full bg-[var(--accent)] flex items-center justify-center text-[10px] text-white">
              ✓
            </span>
            <div className="flex items-center justify-between">
              <span className="font-sans font-semibold text-xs text-white">
                Dispensed & Pharmacist Checked
              </span>
              <span className="text-[10px] font-mono text-white/50">08:15 AM</span>
            </div>
            <span className="text-[11px] text-[var(--text-secondary)] block">
              Central Cold-Chain Hub, Bengaluru
            </span>
          </div>

          {/* Step 2: In-Transit */}
          <div className="relative">
            <span className="absolute -left-[31px] top-0.5 w-4 h-4 rounded-full bg-[var(--accent)] flex items-center justify-center text-[10px] text-white">
              ✓
            </span>
            <div className="flex items-center justify-between">
              <span className="font-sans font-semibold text-xs text-white">
                In Transit (Continuous 3.8°C)
              </span>
              <span className="text-[10px] font-mono text-white/50">10:40 AM</span>
            </div>
            <span className="text-[11px] text-[var(--text-secondary)] block">
              Express Cold-Chain Courier Route
            </span>
          </div>

          {/* Step 3: Out for Delivery */}
          <div className="relative">
            <span className="absolute -left-[31px] top-0.5 w-4 h-4 rounded-full bg-[var(--gold)] animate-pulse flex items-center justify-center text-[10px] text-black font-bold">
              ●
            </span>
            <div className="flex items-center justify-between">
              <span className="font-sans font-semibold text-xs text-[var(--gold)]">
                Out for Delivery + Nurse Onboarding
              </span>
              <span className="text-[10px] font-mono text-[var(--gold)] font-medium">ETA 11:30 AM</span>
            </div>
            <span className="text-[11px] text-[var(--text-secondary)] block">
              Nurse Priya S. assigned with biohazard kit
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MAIN BENTO GRID COMPONENT
// ============================================================================
export function FeaturesBento() {
  return (
    <section
      className="relative py-24 sm:py-32 px-6 sm:px-10 lg:px-12 bg-transparent text-[var(--text-primary)]"
      aria-label="Features and Clinical Capabilities"
    >
      <div className="max-w-[1200px] mx-auto">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-16 sm:mb-20">
          <Eyebrow className="justify-center mb-4" withLine={false}>
            BUILT BACKWARDS FROM MUSCLE PRESERVATION
          </Eyebrow>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-white tracking-[-0.015em] mb-4 leading-[1.14]">
            Medical-grade weight loss.{' '}
            <em className="font-serif italic font-normal text-[#9EC490]">Not just a prescription and a prayer.</em>
          </h2>
          <p className="font-sans text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
            Doctor-led GLP-1 access, InBody 260S tracking, and a muscle-preservation system built for the women PCOS left undiagnosed and time-poor professionals who need private, at-home clinical care.
          </p>
        </div>

        {/* 3 Dynamically Moving Bento Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8 items-stretch perspective-1000">
          {/* Card 1: Care Wheel (Dynamic Tilt + Organic Float) */}
          <DynamicCard
            enableTilt
            enableFloat
            floatDelay={0}
            floatDistance={7}
            floatDuration={6}
            parallaxSpeed={-0.03}
            className="flex flex-col justify-between p-6 sm:p-8"
          >
            <CareWheelWidget />
          </DynamicCard>

          {/* Card 2: Progress Widget (Highlighted, Counter-Floating with Differential Parallax) */}
          <DynamicCard
            enableTilt
            enableFloat
            floatDelay={1.8}
            floatDistance={9}
            floatDuration={6.5}
            parallaxSpeed={0.04}
            highlighted
            className="flex flex-col justify-between p-6 sm:p-8"
          >
            <ProgressWidget />
          </DynamicCard>

          {/* Card 3: Cold-Chain Tracker (Dynamic Tilt + Organic Float) */}
          <DynamicCard
            enableTilt
            enableFloat
            floatDelay={3.2}
            floatDistance={6}
            floatDuration={5.5}
            parallaxSpeed={-0.02}
            className="flex flex-col justify-between p-6 sm:p-8"
          >
            <DeliveryTrackerWidget />
          </DynamicCard>
        </div>
      </div>
    </section>
  );
}
