'use client';

import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export interface VideoModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
}

export function VideoModal({
  isOpen,
  onClose,
  title = 'How REBUILD UP® Works — Clinician-Led Care',
}: VideoModalProps) {
  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 md:p-10"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#040805]/85 backdrop-blur-md"
            aria-hidden="true"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', damping: 26, stiffness: 320 }}
            className="relative w-full max-w-4xl bg-[#063A26]/90 border border-white/15 rounded-container overflow-hidden shadow-[0_24px_80px_rgba(0,0,0,0.8)] z-10"
          >
            {/* Header bar */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-[#031F14]/60">
              <div className="flex items-center gap-3">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--accent)] animate-pulse" />
                <h3 className="font-sans font-semibold text-sm text-[var(--text-primary)]">
                  {title}
                </h3>
              </div>
              <button
                onClick={onClose}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent)] cursor-pointer"
                aria-label="Close dialog"
              >
                ✕
              </button>
            </div>

            {/* Video / Interactive Experience Area */}
            <div className="relative aspect-video w-full bg-black flex flex-col items-center justify-center overflow-hidden">
              {/* Simulated Ambient Glow & Clinical Visualizer */}
              <div
                className="absolute inset-0 opacity-40 pointer-events-none"
                style={{
                  background:
                    'radial-gradient(circle at 50% 50%, rgba(41,172,122,0.3) 0%, rgba(6,58,38,0.1) 60%, transparent 80%)',
                }}
              />

              <div className="relative z-10 max-w-lg text-center px-6 py-8">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-pill bg-white/10 border border-white/15 text-xs text-accent-soft mb-4">
                  <span>Program Overview</span>
                  <span className="text-white/40">·</span>
                  <span>3 Minutes</span>
                </div>

                <h4 className="font-serif text-2xl sm:text-3xl text-white mb-3">
                  Clinician-Led Metabolic Protocol
                </h4>
                <p className="font-sans text-xs sm:text-sm text-[var(--text-secondary)] mb-6 leading-relaxed">
                  Understand how our triple-pillar system combines physician-calibrated GLP-1 therapy, clinical macronutrient defense, and in-person home nursing to protect lean body mass while eliminating visceral fat.
                </p>

                {/* 4 Step Roadmap Pill */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-left mb-6">
                  <div className="bg-white/5 border border-white/10 rounded-xl p-2.5">
                    <span className="text-[10px] text-accent block font-mono">01 ASSESS</span>
                    <span className="text-xs text-white font-medium">Doctor Intake</span>
                  </div>
                  <div className="bg-white/5 border border-white/10 rounded-xl p-2.5">
                    <span className="text-[10px] text-accent block font-mono">02 PRESCRIBE</span>
                    <span className="text-xs text-white font-medium">Schedule H Rx</span>
                  </div>
                  <div className="bg-white/5 border border-white/10 rounded-xl p-2.5">
                    <span className="text-[10px] text-accent block font-mono">03 DISPATCH</span>
                    <span className="text-xs text-white font-medium">Cold-Chain Kit</span>
                  </div>
                  <div className="bg-white/5 border border-white/10 rounded-xl p-2.5">
                    <span className="text-[10px] text-accent block font-mono">04 ONBOARD</span>
                    <span className="text-xs text-white font-medium">Home Nurse</span>
                  </div>
                </div>

                <a
                  href="/program"
                  onClick={onClose}
                  className="inline-flex items-center justify-center font-sans font-semibold text-xs tracking-wider uppercase px-6 py-3 rounded-pill bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white transition-all shadow-lg"
                >
                  Explore Complete Clinical Science →
                </a>
              </div>
            </div>

            {/* Footer regulatory note */}
            <div className="px-6 py-3 bg-[#031F14]/90 border-t border-white/10 flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
              <span>NMC-Registered Telemedicine Guidance compliant</span>
              <span className="hidden sm:inline">Cold-chain certified (2°C to 8°C)</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
