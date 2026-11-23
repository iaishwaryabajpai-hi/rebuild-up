'use client';

import React from 'react';
import Link from 'next/link';
import { SiteHeader } from '../../components/SiteHeader';
import { Activity, HeartPulse, Stethoscope, ShieldCheck, Sparkles } from '../../components/Icons';

export default function AppPage() {
  const appFeatures = [
    {
      icon: '📸',
      badge: 'Nutritional Telemetry',
      title: 'Smart Food & Protein Scanner',
      desc: 'Snap a photo of your meal. The app instantly estimates protein grams, leucine threshold, and calories to ensure you hit your daily lean mass targets.',
    },
    {
      icon: '💉',
      badge: 'Pharmacovigilance',
      title: 'Injection Site & Dose Tracker',
      desc: 'Visual body diagram rotates injection sites (abdomen, thigh, upper arm) every week. Tracks your titration schedule and logs cold-chain batch numbers.',
    },
    {
      icon: '💬',
      badge: 'Human Clinical Care',
      title: 'Zero-Bot Clinician Chat',
      desc: 'Direct, 2-way encrypted messaging with your personal endocrinologist and registered nurse. Every reply is signed by a licensed human practitioner.',
    },
    {
      icon: '📊',
      badge: 'Body Composition',
      title: 'DEXA & Body Composition Sync',
      desc: 'Connects directly with Bluetooth smart scales and lab DEXA scans to track fat mass loss versus skeletal muscle retention over time.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#040805] text-[#FAF8F5] antialiased selection:bg-[var(--accent)] selection:text-white relative overflow-x-hidden">
      {/* ── Fixed Clean Brand Header ── */}
      <SiteHeader activeRoute="app" />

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
          className="absolute top-[40%] -right-[12%] w-[800px] h-[800px] opacity-15 blur-[160px]"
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
              COMPANION MOBILE TECHNOLOGY
            </span>
            <span className="h-[1px] w-12 sm:w-16 bg-white/40 flex-shrink-0" aria-hidden="true" />
          </div>

          {/* Display Headline */}
          <h1 className="font-serif text-[42px] sm:text-[56px] lg:text-[70px] leading-[1.08] tracking-[-0.015em] text-white font-normal mb-6 max-w-4xl mx-auto">
            The Rebuild Up<br />
            <em className="font-serif italic font-normal text-[#9EC490]">
              Patient Companion.
            </em>
          </h1>

          {/* Subtitle */}
          <p className="font-sans text-base sm:text-lg text-[#FAF8F5]/80 max-w-[700px] mx-auto leading-relaxed mb-10">
            Your daily metabolic sanctuary. Seamless macronutrient logging, dose titration alerts, and encrypted 2-way clinical communication with your assigned endocrinologist.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link href="/checkout?plan=starter" className="btn-pill-cream">
              <span>Get Started with Full App Access</span>
              <span className="text-base font-normal">→</span>
            </Link>
            <a
              href="http://localhost:8081"
              target="_blank"
              rel="noreferrer"
              className="btn-pill-outline"
            >
              <span>Open Mobile Web Portal (Port 8081) ↗</span>
            </a>
          </div>
        </div>
      </section>

      {/* ── App Features Grid ── */}
      <section className="relative z-10 py-24 sm:py-32">
        <div className="max-w-[1240px] mx-auto px-6 sm:px-10 lg:px-12">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 sm:gap-10">
            {appFeatures.map((feat, idx) => (
              <div
                key={idx}
                className="glass-card-forest p-8 sm:p-10 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <span className="text-3xl sm:text-4xl">{feat.icon}</span>
                    <span className="text-[11px] font-mono px-3 py-1 rounded-full bg-white/[0.05] border border-white/10 text-[#9EC490]">
                      {feat.badge}
                    </span>
                  </div>

                  <h3 className="font-serif text-2xl sm:text-3xl text-white mb-3">
                    {feat.title}
                  </h3>

                  <p className="font-sans text-xs sm:text-sm text-[#FAF8F5]/75 leading-relaxed">
                    {feat.desc}
                  </p>
                </div>

                <div className="pt-6 mt-6 border-t border-white/[0.08] flex items-center justify-between text-xs text-[#FAF8F5]/60 font-sans">
                  <span>Continuous 2-Way Sync</span>
                  <span className="text-[#29AC7A]">✓ Active</span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-16 text-center">
            <Link href="/checkout?plan=starter" className="btn-pill-cream text-base px-9 py-4">
              <span>Join Rebuild Up & Download App</span>
              <span className="text-lg">→</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
