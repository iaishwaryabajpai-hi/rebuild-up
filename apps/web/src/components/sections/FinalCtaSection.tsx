'use client';

import React from 'react';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { Eyebrow } from '../primitives/Eyebrow';
import { Button } from '../primitives/Button';
import { ShieldCheck, Stethoscope, Truck } from '../Icons';

export function FinalCtaSection() {
  return (
    <section
      className="relative py-28 sm:py-36 px-6 sm:px-10 lg:px-12 bg-transparent text-[var(--text-primary)] overflow-hidden"
      aria-label="Final Program Call to Action"
    >
      {/* Radial Horizon Glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 70% 50% at 50% 60%, rgba(41,172,122,0.25) 0%, rgba(198,167,103,0.08) 40%, transparent 75%)',
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-[1000px] mx-auto text-center">
        {/* Eyebrow */}
        <Eyebrow className="justify-center mb-6" withLine={false}>
          CLINICAL TRANSFORMATION
        </Eyebrow>

        {/* Display Headline */}
        <h2 className="font-serif text-3xl sm:text-5xl lg:text-6xl text-white tracking-[-0.02em] leading-[1.08] mb-6">
          Ready to lose fat without losing your{' '}
          <em className="italic text-[var(--accent-soft)] font-normal">metabolic engine?</em>
        </h2>

        {/* Subtitle */}
        <p className="font-sans text-sm sm:text-base lg:text-lg text-[var(--text-secondary)] max-w-2xl mx-auto leading-relaxed mb-10">
          Join patients who have replaced crash dieting with doctor-prescribed GLP-1 therapy, InBody 260S clinical tracking, and targeted muscle defense. Starting at ₹11,499/month — 40% cheaper than competitors.
        </p>

        {/* Button Actions */}
        <div className="flex flex-wrap items-center justify-center gap-4 mb-12">
          <Button
            variant="primary"
            size="lg"
            arrow
            href="/checkout?plan=core"
            className="shadow-[0_8px_32px_rgba(250,248,245,0.22)]"
          >
            Start Core Program
          </Button>

          <Button
            variant="ghost"
            size="lg"
            href="/#pricing"
          >
            View All Tiers
          </Button>
        </div>

        {/* Triple Regulatory Confidence Strip */}
        <div className="inline-flex flex-wrap items-center justify-center gap-6 sm:gap-10 pt-8 border-t border-white/10 text-xs text-[var(--text-secondary)] font-sans">
          <div className="flex items-center gap-2">
            <Stethoscope className="w-4 h-4 text-[var(--accent)]" />
            <span>NMC Telemedicine Verified</span>
          </div>
          <div className="flex items-center gap-2">
            <Truck className="w-4 h-4 text-[var(--accent-soft)]" />
            <span>Cold-Chain 2°C–8°C Assured</span>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[var(--gold)]" />
            <span>100% Refund If Ineligible</span>
          </div>
        </div>
      </div>
    </section>
  );
}
