'use client';

import React from 'react';
import { Hero } from '../../../components/sections/Hero';
import { CredibilityStrip } from '../../../components/sections/CredibilityStrip';
import { Header } from '../../../components/navigation/Header';
import { FloatingDock } from '../../../components/navigation/FloatingDock';
import { ScrollProgressBar } from '../../../components/navigation/ScrollProgressBar';

export default function DevCredibilityPage() {
  return (
    <div className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)]">
      <ScrollProgressBar />
      <Header />

      {/* Hero section */}
      <Hero variant="A" />

      {/* Infinite Marquee Credibility Strip */}
      <CredibilityStrip />

      {/* Explainer section below */}
      <section className="py-20 px-6 sm:px-12 max-w-[1200px] mx-auto">
        <div className="bg-[#031F14] border border-white/10 rounded-container p-8 sm:p-12">
          <span className="text-xs font-mono text-[var(--accent)] uppercase tracking-widest block mb-2">
            PRD Compliance Verification
          </span>
          <h2 className="font-serif text-3xl text-white mb-4">
            Credibility Strip Specification
          </h2>
          <p className="font-sans text-sm text-[var(--text-secondary)] leading-relaxed max-w-2xl mb-8">
            Per PRD v4.0 Section 0, 2 & 7, all press placeholders, fake awards, and generic star ratings are strictly forbidden. The strip showcases verified clinical and regulatory compliance benchmarks.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10">
              <span className="text-xs font-semibold text-white block mb-1">NMC Telemedicine</span>
              <span className="text-[11px] text-[var(--text-secondary)]">Gazette MCI-211(2)/2020 protocol</span>
            </div>
            <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10">
              <span className="text-xs font-semibold text-white block mb-1">Cold-Chain 2°C–8°C</span>
              <span className="text-[11px] text-[var(--text-secondary)]">WHO GDP TRS 957 standard</span>
            </div>
            <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10">
              <span className="text-xs font-semibold text-white block mb-1">Schedule H Gating</span>
              <span className="text-[11px] text-[var(--text-secondary)]">Drugs & Cosmetics Act compliant</span>
            </div>
            <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10">
              <span className="text-xs font-semibold text-white block mb-1">Evidence-Based</span>
              <span className="text-[11px] text-[var(--text-secondary)]">NEJM STEP-1 & Wolfe RR trials</span>
            </div>
          </div>
        </div>
      </section>

      <FloatingDock currentSection="science" />
    </div>
  );
}
