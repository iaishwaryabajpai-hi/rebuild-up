'use client';

import React from 'react';
import { Header } from '../../../components/navigation/Header';
import { FloatingDock } from '../../../components/navigation/FloatingDock';
import { ScrollProgressBar } from '../../../components/navigation/ScrollProgressBar';
import { PinnedStory } from '../../../components/sections/PinnedStory';

export default function DevStoryPage() {
  return (
    <div className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)]">
      <ScrollProgressBar />
      <Header />
      <div className="pt-20">
        <PinnedStory />
      </div>
      <FloatingDock currentSection="science" />
    </div>
  );
}
