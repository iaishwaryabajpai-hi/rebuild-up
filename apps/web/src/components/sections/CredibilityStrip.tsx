'use client';

import React from 'react';
import { ShieldCheck, Stethoscope, HeartPulse, Award, Truck, Activity, Lock } from '../Icons';

export interface CredibilityItem {
  id: string;
  icon: React.ReactNode;
  label: string;
  sublabel: string;
  verificationBadge?: string;
  citationDoc?: string;
}

const DEFAULT_CREDENTIALS: CredibilityItem[] = [
  {
    id: 'inbody-bia',
    icon: <Activity className="w-4 h-4 text-[var(--accent)]" />,
    label: 'InBody 260S Clinical BIA',
    sublabel: '8-point electrodes · ≤2.8% error',
    verificationBadge: 'Clinical Grade',
    citationDoc: 'InBody India Specifications & Peer-Reviewed BIA Testing',
  },
  {
    id: 'nmc-telemed',
    icon: <Stethoscope className="w-4 h-4 text-[var(--accent-soft)]" />,
    label: 'NMC Telemedicine Guidelines',
    sublabel: 'Fee-for-service doctor care (NMC 6.4.1)',
    verificationBadge: 'Compliant',
    citationDoc: 'National Medical Commission Gazette Notification No. MCI-211(2)/2020',
  },
  {
    id: 'pcos-first',
    icon: <HeartPulse className="w-4 h-4 text-[var(--gold)]" />,
    label: 'PCOS-First Metabolic Care',
    sublabel: 'Targeted insulin resistance protocol',
    verificationBadge: 'PGIMER Studied',
    citationDoc: 'PGIMER Chandigarh PCOS Patient Awareness Study',
  },
  {
    id: 'cost-advantage',
    icon: <Award className="w-4 h-4 text-[var(--accent)]" />,
    label: '40% Lower Than Competitors',
    sublabel: '₹11,499 vs ₹16,000+ market rate',
    verificationBadge: 'Transparent Pricing',
    citationDoc: 'Elevate Now & Healify Market Cost Benchmark',
  },
  {
    id: 'cold-chain',
    icon: <Truck className="w-4 h-4 text-[var(--accent-soft)]" />,
    label: 'Cold-Chain 2°C to 8°C Telemetry',
    sublabel: 'Continuous calibrated sensor logging',
    verificationBadge: 'Active Sensor',
    citationDoc: 'WHO Good Distribution Practices (TRS 957)',
  },
  {
    id: 'schedule-h',
    icon: <ShieldCheck className="w-4 h-4 text-[var(--gold)]" />,
    label: 'Schedule H Pharmacovigilance',
    sublabel: 'Strict doctor prescription gate',
    verificationBadge: 'Drugs & Cosmetics Act',
    citationDoc: 'Drugs and Cosmetics Rules, 1945 — Schedule H',
  },
  {
    id: 'clinical-refund',
    icon: <Lock className="w-4 h-4 text-[var(--accent)]" />,
    label: '100% Clinical Refund Guarantee',
    sublabel: 'Full refund if clinically unsuitable',
    verificationBadge: 'Patient First',
    citationDoc: 'Rebuild Up Patient Charter 2026',
  },
];

export interface CredibilityStripProps {
  items?: CredibilityItem[];
  className?: string;
  speedSeconds?: number;
}

export function CredibilityStrip({
  items = DEFAULT_CREDENTIALS,
  className = '',
  speedSeconds = 42,
}: CredibilityStripProps) {
  return (
    <section
      className={`relative w-full py-6 sm:py-8 border-y border-white/[0.05] bg-transparent backdrop-blur-sm overflow-hidden ${className}`}
      aria-label="Clinical Credentials and Regulatory Standards"
    >
      {/* Edge-fade masks for seamless infinite horizontal scroll */}
      <div
        className="pointer-events-none absolute inset-y-0 left-0 w-16 sm:w-32 z-10 bg-gradient-to-r from-[#040805] via-[#040805]/80 to-transparent"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-y-0 right-0 w-16 sm:w-32 z-10 bg-gradient-to-l from-[#040805] via-[#040805]/80 to-transparent"
        aria-hidden="true"
      />

      {/* Marquee Track Container: Pauses on hover */}
      <div className="flex w-max group hover:[animation-play-state:paused]">
        {/* Track 1: Original */}
        <div
          className="flex items-center gap-6 sm:gap-10 animate-marquee flex-shrink-0"
          style={{ animationDuration: `${speedSeconds}s` }}
        >
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-3 px-4 py-2 rounded-full bg-white/[0.03] border border-white/[0.08] hover:border-white/20 transition-colors flex-shrink-0 cursor-default"
              title={item.citationDoc ? `Source: ${item.citationDoc}` : undefined}
            >
              <div className="p-1.5 rounded-full bg-white/5 flex-shrink-0">
                {item.icon}
              </div>
              <div className="flex flex-col text-left">
                <div className="flex items-center gap-2">
                  <span className="font-sans font-semibold text-xs text-[var(--text-primary)] tracking-wide">
                    {item.label}
                  </span>
                  {item.verificationBadge && (
                    <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-[var(--accent)]/15 text-[var(--accent-soft)] border border-[var(--accent)]/30 font-medium">
                      {item.verificationBadge}
                    </span>
                  )}
                </div>
                <span className="font-sans text-[11px] text-[var(--text-secondary)]">
                  {item.sublabel}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Track 2: Duplicate for seamless loop (aria-hidden for accessibility) */}
        <div
          className="flex items-center gap-6 sm:gap-10 animate-marquee flex-shrink-0 ml-6 sm:ml-10"
          style={{ animationDuration: `${speedSeconds}s` }}
          aria-hidden="true"
        >
          {items.map((item) => (
            <div
              key={`dup-${item.id}`}
              className="flex items-center gap-3 px-4 py-2 rounded-full bg-white/[0.03] border border-white/[0.08] hover:border-white/20 transition-colors flex-shrink-0 cursor-default"
              title={item.citationDoc ? `Source: ${item.citationDoc}` : undefined}
            >
              <div className="p-1.5 rounded-full bg-white/5 flex-shrink-0">
                {item.icon}
              </div>
              <div className="flex flex-col text-left">
                <div className="flex items-center gap-2">
                  <span className="font-sans font-semibold text-xs text-[var(--text-primary)] tracking-wide">
                    {item.label}
                  </span>
                  {item.verificationBadge && (
                    <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-[var(--accent)]/15 text-[var(--accent-soft)] border border-[var(--accent)]/30 font-medium">
                      {item.verificationBadge}
                    </span>
                  )}
                </div>
                <span className="font-sans text-[11px] text-[var(--text-secondary)]">
                  {item.sublabel}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
