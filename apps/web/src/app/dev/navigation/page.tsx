'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Header,
  FloatingDock,
  ScrollProgressBar,
} from '../../../components/navigation';
import { Eyebrow, GlassCard, Badge, Button } from '../../../components/primitives';
import { SmoothScrollProvider } from '../../../components/SmoothScrollProvider';

export default function NavigationDevPage() {
  const [demoScroll, setDemoScroll] = useState(false);

  return (
    <SmoothScrollProvider>
      {/* 1. Top 2px Emerald Scroll Progress Line */}
      <ScrollProgressBar />

      {/* 2. Top Header: Logo only, transparent, dark backdrop after 80px scroll */}
      <Header />

      {/* 3. Floating Bottom Dock */}
      <FloatingDock />

      {/* Page Body to simulate scroll behaviour */}
      <div className="min-h-[280vh] bg-[var(--bg-base)] text-[var(--text-primary)] px-6 pt-32 pb-24 sm:px-12 lg:px-24">
        <div className="max-w-[1200px] mx-auto space-y-16">
          
          {/* Intro Section */}
          <div className="border-b border-white/10 pb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <Eyebrow>Prompt 2 Verification</Eyebrow>
              <h1 className="font-serif text-4xl sm:text-5xl font-normal mt-2 text-[var(--text-primary)]">
                Navigation & <em className="italic text-[var(--accent-soft)]">Scroll Mechanics</em>
              </h1>
              <p className="text-sm text-[var(--text-secondary)] mt-2">
                Demonstrates top 2px emerald progress bar, transparent-to-blurred header, and sliding active pill floating dock.
              </p>
            </div>
            <Link
              href="/"
              className="text-xs uppercase tracking-widest text-[var(--accent)] hover:underline"
            >
              ← Back to Main App
            </Link>
          </div>

          {/* Test Checkpoints Card */}
          <GlassCard className="p-8">
            <Badge variant="emerald">Live Verification Checklist</Badge>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
              <div className="p-4 rounded-xl bg-white/[0.04] border border-white/[0.08]">
                <div className="text-xs font-mono text-[var(--accent)] mb-1">State 01</div>
                <div className="font-semibold text-sm">Scroll &lt; 80px</div>
                <p className="text-xs text-[var(--text-secondary)] mt-1">
                  Header is completely transparent over hero. Scroll progress is near 0%.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-white/[0.04] border border-white/[0.08]">
                <div className="text-xs font-mono text-[var(--accent)] mb-1">State 02</div>
                <div className="font-semibold text-sm">Scroll &gt; 80px</div>
                <p className="text-xs text-[var(--text-secondary)] mt-1">
                  Header smoothly gains blurred dark backdrop (`#040805`/85) and bottom border.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-white/[0.04] border border-white/[0.08]">
                <div className="text-xs font-mono text-[var(--accent)] mb-1">State 03</div>
                <div className="font-semibold text-sm">Scroll &ge; 350px</div>
                <p className="text-xs text-[var(--text-secondary)] mt-1">
                  Floating dock glides in from bottom with active sliding pill tab and filled "Start" button.
                </p>
              </div>
            </div>
          </GlassCard>

          {/* Simulated content blocks to enable scrolling */}
          {[
            { id: 'program', title: 'Program Section Anchor (#program)' },
            { id: 'products', title: 'Products Section Anchor (#products)' },
            { id: 'science', title: 'Science Section Anchor (#science)' },
            { id: 'find-care', title: 'Find Care Section Anchor (#find-care)' },
          ].map((sec, idx) => (
            <div
              key={sec.id}
              id={sec.id}
              className="p-12 rounded-container bg-[var(--surface-1)] border border-white/[0.08] min-h-[50vh] flex flex-col justify-center"
            >
              <Badge variant="gold">Anchor 0{idx + 1}</Badge>
              <h2 className="font-serif text-3xl font-normal mt-3 text-[var(--text-primary)]">
                {sec.title}
              </h2>
              <p className="text-sm text-[var(--text-secondary)] mt-2 max-w-xl">
                Observe the top 2px emerald line tracking your exact scroll percentage, and the floating dock floating 24px from bottom.
              </p>
              <div className="mt-6">
                <Button variant="ghost" size="sm">
                  Jump to Section
                </Button>
              </div>
            </div>
          ))}

        </div>
      </div>
    </SmoothScrollProvider>
  );
}
