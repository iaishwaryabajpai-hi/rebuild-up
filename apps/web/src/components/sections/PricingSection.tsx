'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Eyebrow } from '../primitives/Eyebrow';
import { GlassCard } from '../primitives/GlassCard';
import { DynamicCard } from '../primitives/DynamicCard';
import { Button } from '../primitives/Button';
import { Badge } from '../primitives/Badge';
import { CheckCircle2, ShieldCheck, Truck, Lock } from '../Icons';
import { launchRazorpayCheckout } from '../../utils/razorpay';
import { RazorpayModal } from '../RazorpayModal';

export interface PricingPlan {
  id: string;
  name: string;
  tagline: string;
  badge?: string;
  isPopular?: boolean;
  requiresPrescription: boolean;
  priceMonthly: number;
  priceQuarterly: number;
  periodMonthly: string;
  periodQuarterly: string;
  features: string[];
  ctaLabel: string;
  dispatchNote: string;
}

const PLANS: PricingPlan[] = [
  {
    id: 'core',
    name: 'Core Protocol',
    tagline: 'Doctor-led GLP-1 access with clinical InBody 260S tracking & muscle defense.',
    isPopular: true,
    requiresPrescription: true,
    badge: '40% Lower Cost · Most Popular',
    priceMonthly: 11499,
    priceQuarterly: 9799,
    periodMonthly: 'per month',
    periodQuarterly: 'per month (Quarterly save 15%)',
    features: [
      'Doctor Consultation (1x / month with NMC-registered clinician)',
      'GLP-1 Prescription (Licensed generic semaglutide dispensed)',
      'Monthly InBody 260S Check (Clinical-grade 8-point BIA scan)',
      'Clinical Supplement Layer (Protein + multivitamin dosed to targets)',
      'AI Tracking Ecosystem (Workouts + human diet coach + wearable sync)',
      '40% cheaper than market leader (₹11,499 vs ₹16,000+)',
    ],
    ctaLabel: 'Start Core Program',
    dispatchNote: 'Delhi-First Launch · Licensed pharmacy dispensing',
  },
  {
    id: 'premium',
    name: 'Premium Protocol',
    tagline: 'Upgraded clinical support, partner gym access, and bundled diagnostics.',
    isPopular: false,
    requiresPrescription: true,
    badge: 'Advanced Care & Fitness',
    priceMonthly: 15999,
    priceQuarterly: 13999,
    periodMonthly: 'per month',
    periodQuarterly: 'per month (Quarterly save 15%)',
    features: [
      'Everything in Core Protocol included',
      'Partner gym access across Delhi-NCR network',
      'More frequent InBody 260S body composition monitoring',
      'Priority 1-on-1 human diet & fitness coach access',
      'Comprehensive diagnostic panel bundled (Dr. Lal PathLabs)',
      'Active cold-chain smart shipper (2°C–8°C continuous telemetry)',
    ],
    ctaLabel: 'Select Premium Care',
    dispatchNote: 'Includes full diagnostic panel & partner gym access',
  },
  {
    id: 'max',
    name: 'Max Protocol (Mounjaro)',
    tagline: 'The most comprehensive tier bundling Mounjaro (tirzepatide) for maximum results.',
    isPopular: false,
    requiresPrescription: true,
    badge: 'Highest-Efficacy GLP-1',
    priceMonthly: 52999,
    priceQuarterly: 46999,
    periodMonthly: 'per month',
    periodQuarterly: 'per month (Quarterly cycle)',
    features: [
      'Everything in Premium Protocol included',
      'Mounjaro (tirzepatide) bundled at mid-maintenance dose',
      'Highest-efficacy GLP-1/GIP dual receptor agonist available',
      'Zero separate pharmacy billing or medication surcharge',
      'Priority 24/7 care concierge & direct clinician channel',
      'Sharps disposal & doorstep medical courier service',
    ],
    ctaLabel: 'Consult for Max Tier',
    dispatchNote: 'Subject to strict physician qualification & eligibility review',
  },
];

export function PricingSection() {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'quarterly'>('monthly');
  const [isRazorpayModalOpen, setIsRazorpayModalOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<{ name: string; amount: number }>({
    name: 'Core Protocol',
    amount: 11499,
  });

  const handleSelectPlan = (plan: PricingPlan) => {
    const cycleParam = billingCycle === 'quarterly' ? '&billing=quarterly' : '';
    window.location.href = `/checkout?plan=${plan.id}${cycleParam}`;
  };
  return (
    <>
      <section
        id="pricing"
        className="relative py-24 sm:py-36 px-6 sm:px-10 lg:px-12 bg-transparent text-[var(--text-primary)]"
        aria-label="Membership and Pricing Options"
      >
        <div className="max-w-[1200px] mx-auto">
          {/* Section Header */}
          <div className="text-center max-w-3xl mx-auto mb-14 sm:mb-16">
            <Eyebrow className="justify-center mb-4" withLine={false}>
              TRANSPARENT CLINICAL PRICING
            </Eyebrow>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-white tracking-[-0.015em] mb-4 leading-[1.14]">
              Medical-grade supervision at <em className="font-serif italic font-normal text-[#9EC490]">40% lower cost.</em>
            </h2>
            <p className="font-sans text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed mb-8">
              Competitor programs charge ₹16,000+/month for fragmented coaching. Rebuild Up bundles NMC physician consultations, generic semaglutide or Mounjaro, clinical InBody 260S tracking, and targeted muscle nutrition starting at ₹11,499/month.
            </p>

            {/* Monthly / Quarterly Savings Switcher */}
            <div className="inline-flex items-center p-1.5 rounded-full bg-black/40 border border-white/10">
              <button
                onClick={() => setBillingCycle('monthly')}
                className={`px-5 py-2 rounded-full text-xs font-semibold transition-all ${
                  billingCycle === 'monthly'
                    ? 'bg-[#FAF8F5] text-[#041F14] shadow'
                    : 'text-[var(--text-secondary)] hover:text-white'
                }`}
              >
                Monthly Plan
              </button>
              <button
                onClick={() => setBillingCycle('quarterly')}
                className={`px-5 py-2 rounded-full text-xs font-semibold transition-all flex items-center gap-2 ${
                  billingCycle === 'quarterly'
                    ? 'bg-[#FAF8F5] text-[#041F14] shadow'
                    : 'text-[var(--text-secondary)] hover:text-white'
                }`}
              >
                <span>3-Month Program</span>
                <span className="text-[10px] font-mono uppercase bg-black/25 px-1.5 py-0.5 rounded-full text-[var(--accent-soft)]">
                  Save 15%
                </span>
              </button>
            </div>
          </div>

          {/* 3 Dynamically Moving Pricing Cards Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8 items-stretch">
            {PLANS.map((plan, planIdx) => {
              const price = billingCycle === 'quarterly' ? plan.priceQuarterly : plan.priceMonthly;
              const period = billingCycle === 'quarterly' ? plan.periodQuarterly : plan.periodMonthly;

              return (
                <DynamicCard
                  key={plan.id}
                  enableTilt
                  enableFloat
                  floatDelay={planIdx * 1.5}
                  floatDistance={plan.isPopular ? 10 : 6}
                  floatDuration={plan.isPopular ? 6 : 5.2}
                  parallaxSpeed={plan.isPopular ? 0.04 : -0.03}
                  highlighted={plan.isPopular}
                  className={`relative flex flex-col justify-between p-8 ${
                    plan.isPopular ? 'scale-[1.02] z-10' : ''
                  }`}
                >
                  {/* Top Badge */}
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      {plan.badge && (
                        <span
                          className={`text-[10px] font-mono uppercase px-2.5 py-1 rounded-full ${
                            plan.isPopular
                              ? 'bg-[var(--gold)]/20 text-[var(--gold)] border border-[var(--gold)]/40 font-bold'
                              : 'bg-white/10 text-white/70'
                          }`}
                        >
                          {plan.badge}
                        </span>
                      )}
                      {plan.requiresPrescription ? (
                        <span className="text-[10px] font-mono text-[var(--accent-soft)] flex items-center gap-1">
                          <Lock className="w-3 h-3" /> Schedule H
                        </span>
                      ) : (
                        <span className="text-[10px] font-mono text-white/50 flex items-center gap-1">
                          <Truck className="w-3 h-3" /> Direct Ship
                        </span>
                      )}
                    </div>

                    <h3 className="font-serif text-2xl font-bold text-white mb-2">
                      {plan.name}
                    </h3>
                    <p className="font-sans text-xs text-[var(--text-secondary)] leading-relaxed mb-6">
                      {plan.tagline}
                    </p>

                    {/* Price Display */}
                    <div className="pb-6 border-b border-white/10 mb-6">
                      <div className="flex items-baseline gap-1">
                        <span className="font-sans text-sm text-[var(--text-secondary)] font-normal">
                          ₹
                        </span>
                        <span className="font-serif text-4xl sm:text-5xl font-bold text-white tracking-tight">
                          {price.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <span className="font-sans text-xs text-[var(--text-secondary)] mt-1 block">
                        {period}
                      </span>
                    </div>

                    {/* Features List */}
                    <div className="space-y-3 mb-8">
                      {plan.features.map((feature, i) => (
                        <div key={i} className="flex items-start gap-2.5 text-xs text-white/85">
                          <CheckCircle2 className="w-4 h-4 text-[var(--accent)] mt-0.5 flex-shrink-0" />
                          <span className="leading-snug">{feature}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Card Bottom: Button & Regulatory Guarantee */}
                  <div>
                    <Button
                      variant={plan.isPopular ? 'primary' : 'ghost'}
                      size="md"
                      arrow
                      onClick={() => handleSelectPlan(plan)}
                      className="w-full justify-center mb-3"
                    >
                      {plan.ctaLabel}
                    </Button>
                    <span className="font-sans text-[11px] text-center block text-[var(--text-secondary)]">
                      {plan.dispatchNote}
                    </span>
                  </div>
                </DynamicCard>
              );
            })}
          </div>

          {/* Refund Guarantee Callout Box */}
          <div className="mt-12 p-6 rounded-2xl bg-black/40 border border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-6 h-6 text-[var(--gold)] flex-shrink-0" />
              <div>
                <strong className="text-white font-semibold block">
                  100% Medical Eligibility Refund Policy
                </strong>
                <span className="text-[var(--text-secondary)]">
                  If our doctors determine that GLP-1 therapy is medically contraindicated for your health profile during the video consultation, your payment is refunded immediately in full.
                </span>
              </div>
            </div>
            <a
              href="/science"
              className="text-[var(--accent-soft)] hover:text-white font-medium whitespace-nowrap underline"
            >
              Read Clinical Protocol →
            </a>
          </div>
        </div>
      </section>

      {/* Razorpay Gateway Modal */}
      <RazorpayModal
        isOpen={isRazorpayModalOpen}
        onClose={() => setIsRazorpayModalOpen(false)}
        onSuccess={(data) => {
          setIsRazorpayModalOpen(false);
          window.location.href = `/checkout?payment_id=${data.paymentId}&status=confirmed`;
        }}
        planName={selectedPlan.name}
        amount={selectedPlan.amount}
      />
    </>
  );
}
