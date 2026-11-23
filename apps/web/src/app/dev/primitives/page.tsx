'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Button,
  GlassCard,
  Pill,
  Eyebrow,
  Badge,
  Reveal,
  RevealItem,
  SplitLines,
} from '../../../components/primitives';
import { SmoothScrollProvider } from '../../../components/SmoothScrollProvider';

export default function PrimitivesDevPage() {
  const [activePill, setActivePill] = useState('monthly');

  return (
    <SmoothScrollProvider>
      <div className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)] px-6 py-16 sm:px-12 lg:px-24">
        <div className="max-w-[1200px] mx-auto space-y-20">
          
          {/* Header */}
          <div className="border-b border-white/10 pb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <Eyebrow>Design System & Tokens</Eyebrow>
              <h1 className="font-serif text-4xl sm:text-5xl font-normal mt-2 text-[var(--text-primary)]">
                Component <em className="italic text-[var(--accent-soft)]">Primitives</em>
              </h1>
              <p className="text-sm text-[var(--text-secondary)] mt-2">
                REBUILD UP® Design Doc v1.0 token mapping, motion primitives, and interactive states.
              </p>
            </div>
            <Link
              href="/"
              className="text-xs uppercase tracking-widest text-[var(--accent)] hover:underline self-start sm:self-auto"
            >
              ← Back to Main App
            </Link>
          </div>

          {/* 1. Color Palette Tokens */}
          <section className="space-y-6">
            <Eyebrow>Token Palette</Eyebrow>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
              {[
                { name: 'bg-base', hex: '#040805', bg: 'bg-[#040805]', border: 'border-white/20' },
                { name: 'bg-section', hex: '#031F14', bg: 'bg-[#031F14]', border: 'border-white/20' },
                { name: 'surface-1', hex: '#063A26 55%', bg: 'bg-[var(--surface-1)]', border: 'border-white/10' },
                { name: 'surface-2', hex: '#0A4A31', bg: 'bg-[#0A4A31]', border: 'border-white/20' },
                { name: 'accent', hex: '#29AC7A', bg: 'bg-[#29AC7A]', textDark: true },
                { name: 'accent-soft', hex: '#BFD8B0', bg: 'bg-[#BFD8B0]', textDark: true },
                { name: 'text-primary', hex: '#FAF8F5', bg: 'bg-[#FAF8F5]', textDark: true },
                { name: 'text-secondary', hex: 'rgba(250,248,245,.62)', bg: 'bg-white/20' },
                { name: 'gold', hex: '#C6A767', bg: 'bg-[#C6A767]', textDark: true },
                { name: 'light-section', hex: '#F5F1EB', bg: 'bg-[#F5F1EB]', textDark: true },
              ].map((token) => (
                <div
                  key={token.name}
                  className={`p-4 rounded-card border ${token.border || 'border-transparent'} ${token.bg} flex flex-col justify-between h-28`}
                >
                  <span
                    className={`text-xs font-mono font-semibold ${
                      token.textDark ? 'text-[#040805]' : 'text-white'
                    }`}
                  >
                    {token.name}
                  </span>
                  <span
                    className={`text-[11px] font-mono opacity-80 ${
                      token.textDark ? 'text-[#040805]' : 'text-white'
                    }`}
                  >
                    {token.hex}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* 2. Motion Primitives: SplitLines */}
          <section className="space-y-6">
            <Eyebrow>Motion: Mask-Up SplitLines</Eyebrow>
            <div className="p-8 rounded-container bg-[var(--surface-1)] border border-white/10">
              <SplitLines
                as="h2"
                className="font-serif text-3xl sm:text-5xl lg:text-6xl font-normal leading-[1.08]"
                lineClassName="text-[var(--text-primary)]"
                lines={[
                  'Sustainable fat loss,',
                  <>
                    clinically <em className="italic text-[var(--accent-soft)]">backed.</em>
                  </>,
                ]}
              />
              <p className="text-xs text-[var(--text-secondary)] mt-4 font-mono">
                Animates line-by-line via mask-up container with cubic-bezier(.22,1,.36,1) ease.
              </p>
            </div>
          </section>

          {/* 3. Motion Primitives: Reveal with Stagger */}
          <section className="space-y-6">
            <Eyebrow>Motion: Reveal & Stagger</Eyebrow>
            <Reveal
              stagger
              staggerDelay={0.1}
              className="grid grid-cols-1 sm:grid-cols-3 gap-6"
            >
              {[
                { title: '01. Clinician Guidance', desc: 'Real MBBS/MD physicians reviewing metabolic history.' },
                { title: '02. Muscle Protection', desc: '28g native whey isolate with 3.2g leucine threshold.' },
                { title: '03. Nurse Home Visit', desc: 'Registered nurse doorstep onboarding & vitals check.' },
              ].map((card, i) => (
                <RevealItem key={i}>
                  <GlassCard interactive className="p-6 h-full flex flex-col justify-between">
                    <div>
                      <Badge variant="emerald">Protocol</Badge>
                      <h3 className="text-lg font-semibold mt-3 text-[var(--text-primary)]">
                        {card.title}
                      </h3>
                      <p className="text-sm text-[var(--text-secondary)] mt-2 leading-relaxed">
                        {card.desc}
                      </p>
                    </div>
                    <div className="mt-6 pt-4 border-t border-white/10 text-xs font-mono text-[var(--accent)]">
                      staggerDelay: {i * 80}ms
                    </div>
                  </GlassCard>
                </RevealItem>
              ))}
            </Reveal>
          </section>

          {/* 4. Button Primitives */}
          <section className="space-y-6">
            <Eyebrow>Button Primitives (Interactive States)</Eyebrow>
            <div className="p-8 rounded-container bg-[var(--surface-1)] border border-white/10 space-y-8">
              <div>
                <span className="text-xs font-mono text-[var(--text-secondary)] block mb-3">
                  Variants (Hover lifts 1px, Active scales 0.98, Arrow slides 4px)
                </span>
                <div className="flex flex-wrap items-center gap-4">
                  <Button variant="primary" arrow>
                    Start Your Program
                  </Button>
                  <Button variant="accent" arrow>
                    Authorize Payment
                  </Button>
                  <Button variant="ghost">
                    How It Works
                  </Button>
                  <Button variant="ghost" icon={<span className="text-xs">▶</span>}>
                    Watch Care Protocol
                  </Button>
                </div>
              </div>

              <div>
                <span className="text-xs font-mono text-[var(--text-secondary)] block mb-3">
                  Sizes (sm, md, lg)
                </span>
                <div className="flex flex-wrap items-center gap-4">
                  <Button size="sm" variant="primary" arrow>
                    Small Pill
                  </Button>
                  <Button size="md" variant="primary" arrow>
                    Medium Standard
                  </Button>
                  <Button size="lg" variant="primary" arrow>
                    Large Hero CTA
                  </Button>
                </div>
              </div>
            </div>
          </section>

          {/* 5. GlassCard Variants */}
          <section className="space-y-6">
            <Eyebrow>GlassCard Containers</Eyebrow>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <GlassCard className="p-8">
                <Badge variant="cream">Standard</Badge>
                <h3 className="text-xl font-semibold mt-3 text-[var(--text-primary)]">
                  Surface-1 Card
                </h3>
                <p className="text-sm text-[var(--text-secondary)] mt-2">
                  55% emerald tint, 1px subtle white border, 28px radius, backdrop-blur-xl.
                </p>
              </GlassCard>

              <GlassCard highlighted className="p-8">
                <Badge variant="gold">Most Popular</Badge>
                <h3 className="text-xl font-semibold mt-3 text-[var(--text-primary)]">
                  Surface-2 Highlighted Card
                </h3>
                <p className="text-sm text-[var(--text-secondary)] mt-2">
                  Accent glow border, deep green saturation for highlighted pricing & key features.
                </p>
              </GlassCard>
            </div>
          </section>

          {/* 6. Pills & Badges */}
          <section className="space-y-6">
            <Eyebrow>Pills & Badges</Eyebrow>
            <div className="p-8 rounded-container bg-[var(--surface-1)] border border-white/10 space-y-6">
              <div>
                <span className="text-xs font-mono text-[var(--text-secondary)] block mb-3">
                  Interactive Pill Toggles
                </span>
                <div className="inline-flex p-1 rounded-pill bg-white/5 border border-white/10 gap-1">
                  <button
                    onClick={() => setActivePill('monthly')}
                    className={`px-4 py-1.5 rounded-pill text-xs font-semibold transition-all ${
                      activePill === 'monthly'
                        ? 'bg-[var(--text-primary)] text-[var(--bg-base)] shadow'
                        : 'text-white/70 hover:text-white'
                    }`}
                  >
                    Monthly Care
                  </button>
                  <button
                    onClick={() => setActivePill('quarterly')}
                    className={`px-4 py-1.5 rounded-pill text-xs font-semibold transition-all ${
                      activePill === 'quarterly'
                        ? 'bg-[var(--text-primary)] text-[var(--bg-base)] shadow'
                        : 'text-white/70 hover:text-white'
                    }`}
                  >
                    3-Month Protocol
                  </button>
                </div>
              </div>

              <div>
                <span className="text-xs font-mono text-[var(--text-secondary)] block mb-3">
                  Status Pills & Accreditation Badges
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  <Pill variant="default">Default Pill</Pill>
                  <Pill variant="accent">Verified MD</Pill>
                  <Pill variant="gold">Gold Accreditation</Pill>
                  <Badge variant="gold">NMC Reg #84921</Badge>
                  <Badge variant="emerald">Cold-Chain 2°C–8°C</Badge>
                  <Badge variant="cream">FSC Woodfree Paper</Badge>
                </div>
              </div>
            </div>
          </section>

        </div>
      </div>
    </SmoothScrollProvider>
  );
}
