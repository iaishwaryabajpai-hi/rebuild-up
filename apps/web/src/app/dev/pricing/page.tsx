'use client';

import React from 'react';
import { Header } from '../../../components/navigation/Header';
import { FloatingDock } from '../../../components/navigation/FloatingDock';
import { ScrollProgressBar } from '../../../components/navigation/ScrollProgressBar';
import { PricingSection } from '../../../components/sections/PricingSection';

export default function DevPricingPage() {
  return (
    <div className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)]">
      <ScrollProgressBar />
      <Header />
      <div className="pt-20">
        <PricingSection />
      </div>
      <FloatingDock currentSection="products" />
    </div>
  );
}
