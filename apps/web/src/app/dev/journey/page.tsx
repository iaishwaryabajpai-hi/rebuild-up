'use client';

import React from 'react';
import { Header } from '../../../components/navigation/Header';
import { FloatingDock } from '../../../components/navigation/FloatingDock';
import { ScrollProgressBar } from '../../../components/navigation/ScrollProgressBar';
import { CareJourney } from '../../../components/sections/CareJourney';

export default function DevJourneyPage() {
  return (
    <div className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)]">
      <ScrollProgressBar />
      <Header />
      <div className="pt-20">
        <CareJourney />
      </div>
      <FloatingDock currentSection="program" />
    </div>
  );
}
