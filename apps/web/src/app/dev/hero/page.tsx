'use client';

import React, { useState, useEffect } from 'react';
import { Hero } from '../../../components/sections/Hero';
import { Header } from '../../../components/navigation/Header';
import { FloatingDock } from '../../../components/navigation/FloatingDock';
import { ScrollProgressBar } from '../../../components/navigation/ScrollProgressBar';
import { getActiveHeroVariant, setHeroVariant, HeroVariant } from '../../../utils/featureFlags';

export default function DevHeroPage() {
  const [variant, setVariant] = useState<HeroVariant>('A');
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
    const initial = getActiveHeroVariant('A');
    setVariant(initial);
  }, []);

  const handleSelectVariant = (v: HeroVariant) => {
    setVariant(v);
    setHeroVariant(v);
  };

  return (
    <div className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)]">
      {/* 2px Emerald Scroll Progress Bar */}
      <ScrollProgressBar />

      {/* Persistent Clean Header */}
      <Header />

      {/* Floating Dev Controller for A/B Variant Testing */}
      <div className="fixed top-24 right-6 z-40 bg-[#063A26]/90 backdrop-blur-md border border-white/15 p-2 rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.6)] flex items-center gap-2">
        <span className="text-[10px] tracking-wider uppercase font-mono text-[var(--text-secondary)] pl-2">
          A/B Hero:
        </span>
        <button
          onClick={() => handleSelectVariant('A')}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
            variant === 'A'
              ? 'bg-[var(--accent)] text-white shadow-md'
              : 'bg-white/5 text-white/70 hover:bg-white/10'
          }`}
        >
          Variant A (Travertine)
        </button>
        <button
          onClick={() => handleSelectVariant('B')}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
            variant === 'B'
              ? 'bg-[var(--accent)] text-white shadow-md'
              : 'bg-white/5 text-white/70 hover:bg-white/10'
          }`}
        >
          Variant B (Emerald)
        </button>
      </div>

      {/* 100vh Hero Section Under Test */}
      <Hero variant={variant} />

      {/* Scrollable Spacer Content to Test Scroll Parallax & Floating Dock */}
      <section className="py-24 px-6 sm:px-12 max-w-[1200px] mx-auto">
        <div className="bg-[#031F14] border border-white/10 rounded-container p-8 sm:p-12">
          <div className="max-w-2xl mb-8">
            <span className="text-xs font-mono text-[var(--accent)] uppercase tracking-widest block mb-2">
              Engineering Verification
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-white mb-4">
              Hero Section Motion & Spec Verification
            </h2>
            <p className="font-sans text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
              Scroll down to test how the 3D product layers respond with scroll parallax multipliers (0.15, 0.25, 0.1), check the header glass transition at 80px, and observe the floating dock gliding in smoothly at 350px.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/10">
              <h3 className="font-sans font-semibold text-sm text-[var(--accent-soft)] mb-2">
                1. Typography & SplitLines
              </h3>
              <p className="font-sans text-xs text-[var(--text-secondary)] leading-relaxed">
                Headline rendered in Playfair Display with the accent word in italic <code>text-accent-soft (#BFD8B0)</code>. Staggered line reveal uses cubic bezier <code>[0.22, 1, 0.36, 1]</code>.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/10">
              <h3 className="font-sans font-semibold text-sm text-[var(--accent-soft)] mb-2">
                2. 3D Cursor Parallax
              </h3>
              <p className="font-sans text-xs text-[var(--text-secondary)] leading-relaxed">
                Mouse movement over the hero calculates ±12px translate and ±4° rotation with smooth spring physics dampening. Disabled when <code>prefers-reduced-motion</code> is active.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/10">
              <h3 className="font-sans font-semibold text-sm text-[var(--accent-soft)] mb-2">
                3. A/B Analytics Flag
              </h3>
              <p className="font-sans text-xs text-[var(--text-secondary)] leading-relaxed">
                Variant exposure is logged once per session with custom events and local storage persistence. Toggle variants above or pass <code>?v=a</code> / <code>?v=b</code>.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Floating Dock (Appears when scrollY > 350px) */}
      <FloatingDock currentSection="program" />
    </div>
  );
}
