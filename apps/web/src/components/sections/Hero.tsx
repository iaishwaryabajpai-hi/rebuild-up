'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  SyringeIcon,
  BowlIcon,
  DumbbellIcon,
  BarChartIcon,
} from '../BrandIcons';
import { HeroVariant } from '../../utils/featureFlags';

export interface HeroFeature {
  icon?: React.ReactNode;
  title: string;
  subtitle: string;
}

export interface HeroProps {
  variant?: HeroVariant;
  onStartProgram?: () => void;
  onOpenVideo?: () => void;
  features?: HeroFeature[];
}

export function Hero({ onStartProgram }: HeroProps) {
  const handleStart = () => {
    if (onStartProgram) {
      onStartProgram();
    } else {
      window.location.href = '/checkout?plan=core';
    }
  };

  return (
    <section
      className="relative min-h-[100svh] lg:h-[100svh] flex flex-col justify-between pt-20 sm:pt-22 pb-3 sm:pb-5 overflow-hidden bg-[#040805] text-[var(--text-primary)] select-none"
      aria-label="REBUILD UP Hero Introduction"
    >
      {/* ── Cinematic Video Background Canvas ── */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden select-none">
        <video
          ref={(el) => {
            if (el) {
              el.muted = true;
              el.play().catch(() => {});
            }
          }}
          autoPlay
          muted
          loop
          playsInline
          poster="/images/hero-emblem-poster.jpg"
          className="w-full h-full object-cover object-[72%_center] lg:object-center select-none"
        >
          <source src="/videos/homepage-bg.mp4?v=3" type="video/mp4" />
          <source src="/videos/hero-emblem.mp4?v=3" type="video/mp4" />
          <source src="/videos/hero-bg.mp4?v=3" type="video/mp4" />
        </video>

        {/* Subtle left-side dark gradient to guarantee optimal typography legibility */}
        <div
          className="absolute inset-y-0 left-0 w-full lg:w-[58%] pointer-events-none"
          style={{
            background:
              'linear-gradient(90deg, rgba(3,22,14,0.72) 0%, rgba(3,22,14,0.4) 50%, rgba(3,22,14,0) 100%)',
          }}
          aria-hidden="true"
        />

        {/* Bottom subtle dissolve into subsequent page sections */}
        <div
          className="absolute bottom-0 inset-x-0 h-16 bg-gradient-to-t from-[#040805] to-transparent pointer-events-none"
          aria-hidden="true"
        />
      </div>

      {/* ── Hero Main Content (Desktop Left-Aligned Editorial Copy) ── */}
      <div className="relative z-10 max-w-[1240px] xl:max-w-[1320px] w-full mx-auto px-6 sm:px-10 lg:px-12 flex-1 flex items-center">
        <div className="max-w-[520px] lg:max-w-[560px] flex flex-col items-start text-left py-4 sm:py-6">
          {/* Eyebrow */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center gap-3.5 mb-4 sm:mb-5"
          >
            <span className="font-sans text-[11px] sm:text-xs font-semibold tracking-[0.22em] text-[#E2DFD8] uppercase select-none">
              DELHI-FIRST · MEDICAL-GRADE WEIGHT LOSS
            </span>
            <span className="h-[1px] w-12 sm:w-16 bg-white/40 flex-shrink-0" aria-hidden="true" />
          </motion.div>

          {/* Display Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="font-serif text-[38px] sm:text-[48px] lg:text-[56px] xl:text-[62px] leading-[1.08] tracking-[-0.015em] text-white font-normal mb-3 sm:mb-4"
          >
            Medical-grade<br />
            sustainable<br />
            <em className="font-serif italic font-normal text-[#9EC490]">
              weight loss.
            </em>
          </motion.h1>

          {/* Subhead Body (Slide 1 Pitch Deck) */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="font-sans text-sm sm:text-base lg:text-[16px] text-[#FAF8F5]/85 leading-relaxed max-w-[460px] mb-5 sm:mb-6"
          >
            Doctor-led GLP-1 access, InBody 260S tracking, and a muscle-preservation system built for the women PCOS left undiagnosed.
          </motion.p>

          {/* Primary CTA Button */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <Link
              href="/checkout?plan=core"
              onClick={(e) => {
                if (onStartProgram) {
                  e.preventDefault();
                  onStartProgram();
                }
              }}
              className="inline-flex items-center gap-2.5 bg-[#FAF8F5] text-[#041F14] hover:bg-white font-semibold text-sm sm:text-base px-7 sm:px-8 py-3.5 sm:py-3.5 rounded-full shadow-[0_8px_30px_rgba(0,0,0,0.35)] transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <span>Start Core Program</span>
              <span className="text-base font-normal">→</span>
            </Link>
          </motion.div>
        </div>
      </div>

      {/* ── Bottom Feature Deck: 4 Horizontal Pillars with Hairline Divider ── */}
      <div className="relative z-10 max-w-[1240px] xl:max-w-[1320px] w-full mx-auto px-6 sm:px-10 lg:px-12 mt-auto">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="border-t border-white/20 pt-3 sm:pt-4 pb-2 sm:pb-3"
        >
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8">
            {/* 1. Doctor-Led GLP-1 */}
            <div className="flex items-start gap-3 sm:gap-3.5">
              <div className="text-white shrink-0 mt-0.5">
                <SyringeIcon size={22} color="#FFFFFF" />
              </div>
              <div>
                <h4 className="font-sans font-semibold text-xs sm:text-sm text-white leading-snug">
                  Doctor-Led GLP-1
                </h4>
                <p className="font-sans text-[11px] sm:text-xs text-white/70 mt-0.5 leading-snug">
                  Licensed generic semaglutide & consult
                </p>
              </div>
            </div>

            {/* 2. InBody 260S Check */}
            <div className="flex items-start gap-3 sm:gap-3.5">
              <div className="text-white shrink-0 mt-0.5">
                <BarChartIcon size={22} color="#FFFFFF" />
              </div>
              <div>
                <h4 className="font-sans font-semibold text-xs sm:text-sm text-white leading-snug">
                  InBody 260S Check
                </h4>
                <p className="font-sans text-[11px] sm:text-xs text-white/70 mt-0.5 leading-snug">
                  Clinical BIA · fat vs muscle tracked
                </p>
              </div>
            </div>

            {/* 3. Supplement Layer */}
            <div className="flex items-start gap-3 sm:gap-3.5">
              <div className="text-white shrink-0 mt-0.5">
                <BowlIcon size={22} color="#FFFFFF" />
              </div>
              <div>
                <h4 className="font-sans font-semibold text-xs sm:text-sm text-white leading-snug">
                  Supplement Layer
                </h4>
                <p className="font-sans text-[11px] sm:text-xs text-white/70 mt-0.5 leading-snug">
                  Protein + multivitamin muscle defense
                </p>
              </div>
            </div>

            {/* 4. Home Workouts & AI */}
            <div className="flex items-start gap-3 sm:gap-3.5">
              <div className="text-white shrink-0 mt-0.5">
                <DumbbellIcon size={22} color="#FFFFFF" />
              </div>
              <div>
                <h4 className="font-sans font-semibold text-xs sm:text-sm text-white leading-snug">
                  Home Workouts & AI
                </h4>
                <p className="font-sans text-[11px] sm:text-xs text-white/70 mt-0.5 leading-snug">
                  10–20 min routines & wearable sync
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
