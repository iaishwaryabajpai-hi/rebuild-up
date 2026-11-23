'use client';

import React from 'react';
import { Header } from '../../../components/navigation/Header';
import { FloatingDock } from '../../../components/navigation/FloatingDock';
import { ScrollProgressBar } from '../../../components/navigation/ScrollProgressBar';
import { ComparisonSection } from '../../../components/sections/ComparisonSection';

export default function DevDifferentiationPage() {
  return (
    <div className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)]">
      <ScrollProgressBar />
      <Header />
      <div className="pt-20">
        <ComparisonSection />
      </div>
      <FloatingDock currentSection="program" />
    </div>
  );
}
