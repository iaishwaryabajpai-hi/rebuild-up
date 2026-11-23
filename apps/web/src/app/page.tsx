'use client';

import React, { useState, useEffect } from 'react';
import {
  Header,
  FloatingDock,
  ScrollProgressBar,
} from '../components/navigation';
import {
  Hero,
  CredibilityStrip,
  FeaturesBento,
  PinnedStory,
  CareJourney,
  ComparisonSection,
  PricingSection,
  FaqAndInsights,
  FinalCtaSection,
  DarkFooterSection,
} from '../components/sections';
import { getActiveHeroVariant, HeroVariant } from '../utils/featureFlags';
import { ScrollReveal, StaggerContainer, StaggerItem, ParallaxFloat } from '../components/motion/CinematicReveal';
import { SmoothScroll } from '../components/motion/SmoothScroll';
import { CinematicBackground } from '../components/motion/CinematicBackground';

export default function LandingPage() {
  const [heroVariant, setHeroVariant] = useState<HeroVariant>('A');

  useEffect(() => {
    const active = getActiveHeroVariant('A');
    setHeroVariant(active);
  }, []);

  return (
    <div className="min-h-screen bg-[#040805] text-[var(--text-primary)] antialiased selection:bg-[var(--accent)] selection:text-white overflow-x-hidden relative">
      {/* ── Unified Continuous Ambient Luxury Backdrop ── */}
      <CinematicBackground />

      {/* Lenis smooth scroll engine */}
      <SmoothScroll />

      {/* 2px Emerald Scroll Progress Bar */}
      <ScrollProgressBar />

      {/* Persistent Global Header */}
      <Header />

      <main id="main-content" role="main">

        {/* ── 1. HERO — full screen, immediate render (no reveal delay) ── */}
        <Hero variant={heroVariant} />

        {/* ── 2. CREDIBILITY STRIP — fade in after hero ── */}
        <ScrollReveal variant="fadeIn" delay={0} duration={0.9} threshold={0.05}>
          <CredibilityStrip />
        </ScrollReveal>

        {/* ── 3. FEATURES BENTO — scale reveal ── */}
        <ScrollReveal variant="scale" delay={0} duration={0.75} threshold={0.08}>
          <FeaturesBento />
        </ScrollReveal>

        {/* ── 4. PINNED STORY — slide up from below ── */}
        <ScrollReveal variant="fadeUp" delay={0} duration={0.8} threshold={0.06}>
          <PinnedStory />
        </ScrollReveal>

        {/* ── 5. CARE JOURNEY — fade up ── */}
        <ScrollReveal variant="fadeUp" delay={0} duration={0.75} threshold={0.06}>
          <CareJourney />
        </ScrollReveal>

        {/* ── 5.5 COMPETITIVE ADVANTAGE: HOW REBUILD UP DIFFERENTIATES ── */}
        <ScrollReveal variant="fadeUp" delay={0} duration={0.8} threshold={0.05}>
          <ComparisonSection />
        </ScrollReveal>

        {/* ── 6. PRICING — scale in with slight delay so cards feel premium ── */}
        <div className="relative">
          {/* Ambient horizon glow above pricing */}
          <div
            aria-hidden
            className="absolute top-0 left-0 right-0 h-px"
            style={{
              background: 'linear-gradient(90deg, transparent, rgba(41,172,122,0.4), rgba(198,167,103,0.3), transparent)',
            }}
          />
          <ScrollReveal variant="fadeUp" delay={0} duration={0.8} threshold={0.05}>
            <PricingSection />
          </ScrollReveal>
        </div>

        {/* ── 7. FAQ & INSIGHTS ── */}
        <ScrollReveal variant="fadeUp" delay={0} duration={0.75} threshold={0.06}>
          <FaqAndInsights />
        </ScrollReveal>

        {/* ── 8. FINAL CTA — dramatic scale entrance ── */}
        <ScrollReveal variant="scale" delay={0} duration={0.9} threshold={0.1}>
          <FinalCtaSection />
        </ScrollReveal>

      </main>
    </div>
  );
}
