'use client';

import React from 'react';
import { Header } from '../../../components/navigation/Header';
import { FloatingDock } from '../../../components/navigation/FloatingDock';
import { ScrollProgressBar } from '../../../components/navigation/ScrollProgressBar';
import { FeaturesBento } from '../../../components/sections/FeaturesBento';

export default function DevBentoPage() {
  return (
    <div className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)]">
      <ScrollProgressBar />
      <Header />

      <div className="pt-24">
        <FeaturesBento />
      </div>

      <FloatingDock currentSection="program" />
    </div>
  );
}
