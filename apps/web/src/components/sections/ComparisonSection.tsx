'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Eyebrow } from '../primitives/Eyebrow';
import { Badge } from '../primitives/Badge';
import { BrandGlyph } from '../BrandIcons';
import {
  Stethoscope,
  CreditCard,
  Layers,
  Activity,
  CheckCircle2,
  X,
  ShieldCheck,
  ArrowRight,
  Sparkles,
} from '../Icons';

export interface ComparisonDimension {
  id: string;
  title: string;
  categoryTag: string;
  icon: React.ReactNode;
  rebuildUp: {
    headline: string;
    subtext: string;
    badge?: string;
    badgeVariant?: 'emerald' | 'gold' | 'cream';
  };
  competitors: {
    headline: string;
    subtext: string;
  };
}

const COMPARISON_DATA: ComparisonDimension[] = [
  {
    id: 'supervision',
    title: 'Medical Supervision',
    categoryTag: 'CLINICAL GOVERNANCE',
    icon: <Stethoscope className="w-5 h-5 text-[var(--accent)]" />,
    rebuildUp: {
      headline: 'Medical-grade supervision from day one (not afterthought)',
      subtext:
        'Direct NMC-registered clinician video consultation, personalized peptide titration, and registered nurse home visits for safe injection onboarding.',
      badge: 'Day 1 Doctor & Nurse',
      badgeVariant: 'emerald',
    },
    competitors: {
      headline: 'Bolted-on or optional',
      subtext:
        'Basic automated web questionnaires, AI bot check-ins, or expensive consultation add-ons with minimal physician contact.',
    },
  },
  {
    id: 'cost',
    title: 'Cost & Accessibility',
    categoryTag: 'TRANSPARENT VALUE',
    icon: <CreditCard className="w-5 h-5 text-[var(--gold)]" />,
    rebuildUp: {
      headline: '40% cheaper than market leader (₹11,499 vs ₹16,000+)',
      subtext:
        'All-inclusive transparent pricing: genuine prescription medication, 30-day Complete Nutrition muscle defense, nurse home visit, and ongoing doctor supervision bundled together.',
      badge: '40% Cost Advantage',
      badgeVariant: 'gold',
    },
    competitors: {
      headline: 'Premium pricing & hidden markups',
      subtext:
        'Heavily marked-up medications, unbundled doctor consult fees, surprise lab test charges, and separate billing for any nutrition coaching.',
    },
  },
  {
    id: 'ecosystem',
    title: 'Integrated Ecosystem',
    categoryTag: 'END-TO-END CARE',
    icon: <Layers className="w-5 h-5 text-[var(--accent)]" />,
    rebuildUp: {
      headline: 'Integrated ecosystem (doctor + tracking + training + nutrition + supplements)',
      subtext:
        'Everything delivered in one coordinated care box: clinical pharmacotherapy, 30g daily muscle protein defense, resistance training protocol, telemetry app, and 24/7 care concierge.',
      badge: 'Complete 5-in-1 Protocol',
      badgeVariant: 'emerald',
    },
    competitors: {
      headline: 'Fragmented features',
      subtext:
        'Standalone medication prescriptions with zero muscle-loss defense, generic calorie counter apps, or disconnected third-party coaches operating in silos.',
    },
  },
  {
    id: 'targeting',
    title: 'Clinical Targeting',
    categoryTag: 'METABOLIC PRECISION',
    icon: <Activity className="w-5 h-5 text-[var(--accent-soft)]" />,
    rebuildUp: {
      headline: 'PCOS and tier 2 first wedge strategy (guideline-endorsed)',
      subtext:
        'Guideline-endorsed protocols scientifically formulated for insulin resistance, hormonal dysregulation, PCOS, and metabolic dysfunction rather than superficial vanity weight loss.',
      badge: 'Guideline-Endorsed',
      badgeVariant: 'emerald',
    },
    competitors: {
      headline: 'General obesity focus',
      subtext:
        'One-size-fits-all weight loss marketing without addressing underlying endocrinological pathology, visceral fat biology, or metabolic adaptation.',
    },
  },
];

export function ComparisonSection() {
  return (
    <section
      id="differentiation"
      className="relative py-24 sm:py-32 px-6 sm:px-10 lg:px-12 bg-transparent text-[var(--text-primary)]"
      aria-label="How Rebuild Up Differentiates"
    >
      <div className="max-w-[1200px] mx-auto">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-14 sm:mb-16">
          <Eyebrow className="justify-center mb-4" withLine={false}>
            COMPETITIVE ADVANTAGE
          </Eyebrow>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-white tracking-[-0.01em] mb-4">
            How Rebuild Up{' '}
            <em className="font-serif italic text-[var(--accent-soft)] font-normal">
              differentiates.
            </em>
          </h2>
          <p className="font-sans text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
            Most programs sell an isolated medication pen or an automated calorie-counting app and leave you to navigate the risks alone. Here is how Rebuild Up is built different by clinical design.
          </p>
        </div>

        {/* ── Desktop Comparison Matrix (md and up) ── */}
        <div className="hidden md:block">
          <div className="rounded-3xl border border-white/[0.08] bg-[#070E09]/70 backdrop-blur-xl overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.6)]">
            {/* Header Row */}
            <div className="grid grid-cols-12 border-b border-white/[0.08] bg-black/40 items-center">
              <div className="col-span-3 p-6 text-xs font-mono tracking-[0.18em] text-[var(--text-secondary)] uppercase">
                Core Dimension
              </div>
              <div className="col-span-5 p-6 bg-[rgba(14,40,26,0.35)] border-x border-[var(--accent)]/30 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <BrandGlyph size={20} color="#FFFFFF" />
                  <span className="font-sans font-bold text-sm tracking-[0.14em] text-white uppercase">
                    REBUILD UP®
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold tracking-wider uppercase bg-[var(--accent)]/15 text-[var(--accent)] border border-[var(--accent)]/30">
                  <Sparkles size={11} />
                  Clinical Protocol
                </span>
              </div>
              <div className="col-span-4 p-6 text-xs font-mono tracking-[0.18em] text-[var(--text-secondary)] uppercase">
                Market Leaders & Apps
              </div>
            </div>

            {/* Comparison Rows */}
            {COMPARISON_DATA.map((row, idx) => (
              <div
                key={row.id}
                className={`grid grid-cols-12 items-center transition-colors duration-200 hover:bg-white/[0.02] ${
                  idx < COMPARISON_DATA.length - 1 ? 'border-b border-white/[0.06]' : ''
                }`}
              >
                {/* 1. Feature Dimension */}
                <div className="col-span-3 p-6 sm:p-7">
                  <div className="flex items-center gap-2.5 mb-1.5">
                    <div className="w-8 h-8 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center">
                      {row.icon}
                    </div>
                    <span className="font-serif text-lg font-medium text-white">
                      {row.title}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono tracking-wider text-[var(--text-secondary)] opacity-80 uppercase block pl-10">
                    {row.categoryTag}
                  </span>
                </div>

                {/* 2. Rebuild Up (Elevated Emerald Cell) */}
                <div className="col-span-5 p-6 sm:p-7 bg-[rgba(14,40,26,0.22)] border-x border-[var(--accent)]/25 relative">
                  <div className="flex items-start gap-3.5">
                    <div className="w-6 h-6 rounded-full bg-[var(--accent)]/20 border border-[var(--accent)]/40 flex items-center justify-center shrink-0 mt-0.5">
                      <CheckCircle2 className="w-4 h-4 text-[var(--accent)]" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                        <h4 className="font-sans font-bold text-sm sm:text-[15px] text-white leading-snug">
                          {row.rebuildUp.headline}
                        </h4>
                        {row.rebuildUp.badge && (
                          <Badge variant={row.rebuildUp.badgeVariant || 'emerald'}>
                            {row.rebuildUp.badge}
                          </Badge>
                        )}
                      </div>
                      <p className="font-sans text-xs sm:text-[13px] text-[var(--text-secondary)] leading-relaxed">
                        {row.rebuildUp.subtext}
                      </p>
                    </div>
                  </div>
                </div>

                {/* 3. Competitors (Muted Cell) */}
                <div className="col-span-4 p-6 sm:p-7">
                  <div className="flex items-start gap-3.5">
                    <div className="w-6 h-6 rounded-full bg-red-500/10 border border-red-500/25 flex items-center justify-center shrink-0 mt-0.5">
                      <X className="w-3.5 h-3.5 text-red-400/70" />
                    </div>
                    <div>
                      <h4 className="font-sans font-semibold text-sm text-white/80 mb-1 leading-snug">
                        {row.competitors.headline}
                      </h4>
                      <p className="font-sans text-xs text-[var(--text-secondary)]/75 leading-relaxed">
                        {row.competitors.subtext}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Mobile Responsive Stacked Cards (< md) ── */}
        <div className="md:hidden space-y-4">
          {COMPARISON_DATA.map((row) => (
            <div
              key={row.id}
              className="rounded-2xl border border-white/[0.08] bg-[#070E09]/80 backdrop-blur-lg p-5 shadow-[0_12px_32px_rgba(0,0,0,0.5)]"
            >
              {/* Feature Title */}
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-8 h-8 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center">
                  {row.icon}
                </div>
                <div>
                  <h3 className="font-serif text-lg text-white font-medium">
                    {row.title}
                  </h3>
                  <span className="text-[10px] font-mono tracking-wider text-[var(--text-secondary)] uppercase block">
                    {row.categoryTag}
                  </span>
                </div>
              </div>

              {/* Rebuild Up Box */}
              <div className="p-4 rounded-xl bg-[rgba(14,40,26,0.35)] border border-[var(--accent)]/35 mb-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-white uppercase tracking-wider">
                    <BrandGlyph size={14} color="#29AC7A" />
                    <span>REBUILD UP®</span>
                  </div>
                  {row.rebuildUp.badge && (
                    <Badge variant={row.rebuildUp.badgeVariant || 'emerald'}>
                      {row.rebuildUp.badge}
                    </Badge>
                  )}
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-white mb-1">
                      {row.rebuildUp.headline}
                    </h4>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {row.rebuildUp.subtext}
                    </p>
                  </div>
                </div>
              </div>

              {/* Competitors Box */}
              <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.06]">
                <div className="text-[11px] font-mono tracking-wider text-[var(--text-secondary)] uppercase mb-1.5">
                  Competitors
                </div>
                <div className="flex items-start gap-2.5">
                  <X className="w-3.5 h-3.5 text-red-400/60 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-medium text-white/80 mb-0.5">
                      {row.competitors.headline}
                    </h4>
                    <p className="text-[11px] text-[var(--text-secondary)]/70 leading-relaxed">
                      {row.competitors.subtext}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* ── Summary KPI Footer Banner ── */}
        <div className="mt-10 sm:mt-12 rounded-2xl border border-[var(--accent)]/20 bg-gradient-to-r from-[rgba(14,40,26,0.5)] via-[rgba(6,22,14,0.7)] to-[rgba(14,40,26,0.5)] backdrop-blur-xl p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-[0_16px_40px_rgba(0,0,0,0.5)]">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 w-full md:w-auto flex-1">
            <div>
              <div className="font-serif text-2xl sm:text-3xl text-[var(--accent)] font-semibold mb-0.5">
                40%
              </div>
              <div className="text-xs text-white/90 font-medium">Cost Savings</div>
              <div className="text-[11px] text-[var(--text-secondary)]">vs ₹16,000+ market rate</div>
            </div>
            <div>
              <div className="font-serif text-2xl sm:text-3xl text-white font-semibold mb-0.5">
                Day 1
              </div>
              <div className="text-xs text-white/90 font-medium">Doctor Led</div>
              <div className="text-[11px] text-[var(--text-secondary)]">Nurse home onboarding</div>
            </div>
            <div>
              <div className="font-serif text-2xl sm:text-3xl text-[var(--gold)] font-semibold mb-0.5">
                5-in-1
              </div>
              <div className="text-xs text-white/90 font-medium">Integrated Kit</div>
              <div className="text-[11px] text-[var(--text-secondary)]">Medicine + nutrition defense</div>
            </div>
            <div>
              <div className="font-serif text-2xl sm:text-3xl text-[var(--accent-soft)] font-semibold mb-0.5">
                PCOS
              </div>
              <div className="text-xs text-white/90 font-medium">Targeted Care</div>
              <div className="text-[11px] text-[var(--text-secondary)]">Guideline-endorsed protocol</div>
            </div>
          </div>

          <Link
            href="/checkout?plan=core"
            className="btn-pill-cream shrink-0 w-full md:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold rounded-pill"
          >
            <span>Start Your Assessment</span>
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </section>
  );
}
