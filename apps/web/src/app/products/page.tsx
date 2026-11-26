'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { SiteHeader } from '../../components/SiteHeader';
import { BowlIcon, SyringeIcon, DumbbellIcon, InfinityIcon } from '../../components/BrandIcons';
import { CheckCircle2, ShieldCheck, Truck, Sparkles } from '../../components/Icons';

export default function ProductsPage() {
  const [activeCategory, setActiveCategory] = useState<'all' | 'clinical' | 'nutrition'>('all');

  const products = [
    {
      id: 'core',
      category: 'clinical',
      name: 'Rebuild Up Core Protocol',
      badge: '40% Lower Than Competitors · Core Tier',
      badgeVariant: 'emerald',
      price: '₹11,499',
      period: '/ month',
      image: '/images/mockup-variant-2.jpg',
      desc: 'Doctor-led GLP-1 access with clinical InBody 260S body composition tracking, targeted protein + multivitamin muscle defense, and dedicated diet coach.',
      highlights: [
        'Doctor Consultation (1x / month direct NMC telemedicine)',
        'GLP-1 Prescription (Licensed generic semaglutide dispensed)',
        'Monthly InBody 260S Clinical BIA Check (≤2.8% error)',
        'Clinical Protein + Multivitamin Muscle Defense Layer',
        'AI Activity Ecosystem & Diet Coach (Whoop & Apple Health sync)',
        '40% cheaper than market leader (₹11,499 vs ₹16,000+)',
      ],
      cta: 'Start Core Protocol',
      href: '/checkout?plan=core',
    },
    {
      id: 'premium',
      category: 'clinical',
      name: 'Rebuild Up Premium Protocol',
      badge: 'Partner Gym Access · Diagnostic Panel',
      badgeVariant: 'gold',
      price: '₹15,999',
      period: '/ month',
      image: '/images/mockup-variant-1.jpg',
      desc: 'Upgraded clinical support for patients seeking hands-on coaching, Delhi-NCR partner gym access, and a full diagnostic metabolic panel.',
      highlights: [
        'Everything included in Core Protocol',
        'Partner Gym Access across Delhi-NCR network',
        'More frequent InBody 260S body composition monitoring',
        'Priority 1-on-1 human diet & fitness coach access',
        'Comprehensive Diagnostic Panel bundled (Dr. Lal PathLabs)',
        'Continuous cold-chain 2°C–8°C sensor-tracked delivery',
      ],
      cta: 'Select Premium Care',
      href: '/checkout?plan=premium',
    },
    {
      id: 'max',
      category: 'clinical',
      name: 'Max Protocol (Mounjaro Bundled)',
      badge: 'Highest-Efficacy GLP-1 / GIP',
      badgeVariant: 'emerald',
      price: '₹52,999',
      period: '/ month',
      image: '/images/kit-packaging.jpg',
      desc: 'The most comprehensive tier bundling Mounjaro (tirzepatide) at mid-maintenance dose with zero separate pharmacy billing.',
      highlights: [
        'Everything in Premium Protocol included',
        'Mounjaro (tirzepatide) bundled at mid-maintenance dose',
        'Highest-efficacy GLP-1/GIP dual receptor agonist available',
        'Zero separate pharmacy billing or surprise markups',
        'Priority 24/7 care concierge & direct physician channel',
        'Doorstep sharps biohazard return & disposal included',
      ],
      cta: 'Consult for Max Tier',
      href: '/checkout?plan=max',
    },
    {
      id: 'pouch',
      category: 'nutrition',
      name: 'Complete Nutrition Pouch (1.2 kg)',
      badge: 'Direct Dispatch · Lean Mass Defense',
      badgeVariant: 'gold',
      price: '₹3,499',
      period: 'per pouch / 30 servings',
      image: '/images/clean-bg-v1.jpg',
      desc: 'Formulated specifically for patients on GLP-1 therapy. 30g bioavailable protein, 3.2g leucine mTOR trigger, and 26 clinical vitamins & minerals to preserve muscle mass.',
      highlights: [
        '30g protein per serving with 3.2g leucine mTOR muscle trigger',
        '26 clinical vitamins, minerals, and bioavailable electrolytes',
        'Prebiotic fibers + digestive enzymes for zero GI distress',
        'Naturally flavored & sweetened, zero maltodextrin, zero sugar',
        'Available in Madagascar Vanilla, Belgian Dark Cocoa, Café Latte',
      ],
      cta: 'Order Nutrition Pouch',
      href: '/checkout?plan=pouch',
    },
  ];

  const filtered = activeCategory === 'all' ? products : products.filter((p) => p.category === activeCategory);

  return (
    <div className="min-h-screen bg-[#040805] text-[#FAF8F5] antialiased selection:bg-[var(--accent)] selection:text-white relative overflow-x-hidden">
      {/* ── Fixed Clean Brand Header ── */}
      <SiteHeader activeRoute="products" />

      {/* ── Ambient Forest Sanctuary Backdrop ── */}
      <div
        className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
        aria-hidden="true"
      >
        <div
          className="absolute top-0 left-1/2 -translate-x-1/2 w-[1200px] h-[700px] opacity-25 blur-[140px]"
          style={{
            background: 'radial-gradient(ellipse 60% 40% at 50% 10%, rgba(41,172,122,0.5), rgba(198,167,103,0.18) 50%, transparent 75%)',
          }}
        />
        <div
          className="absolute top-[45%] -left-[12%] w-[800px] h-[800px] opacity-15 blur-[160px]"
          style={{
            background: 'radial-gradient(circle, rgba(198,167,103,0.35) 0%, transparent 70%)',
          }}
        />
      </div>

      {/* ── Hero Editorial Header ── */}
      <section className="relative z-10 pt-36 sm:pt-44 pb-16 sm:pb-20 border-b border-white/[0.08] overflow-hidden text-center">
        <div className="max-w-[1240px] mx-auto px-6 sm:px-10 lg:px-12">
          {/* Eyebrow */}
          <div className="inline-flex items-center gap-3 mb-6">
            <span className="font-sans text-[11px] sm:text-xs font-semibold tracking-[0.22em] text-[#E2DFD8] uppercase select-none">
              MEDICAL-GRADE FORMULATIONS
            </span>
            <span className="h-[1px] w-12 sm:w-16 bg-white/40 flex-shrink-0" aria-hidden="true" />
          </div>

          {/* Display Headline */}
          <h1 className="font-serif text-[42px] sm:text-[56px] lg:text-[70px] leading-[1.08] tracking-[-0.015em] text-white font-normal mb-6 max-w-4xl mx-auto">
            Choose the program<br />
            <em className="font-serif italic font-normal text-[#9EC490]">
              that fits your needs.
            </em>
          </h1>

          {/* Subtitle */}
          <p className="font-sans text-base sm:text-lg text-[#FAF8F5]/80 max-w-[700px] mx-auto leading-relaxed mb-10">
            Engineered specifically to solve the muscle loss paradox in GLP-1 weight therapy. High-leucine clinical macronutrients paired with physician-calibrated pharmacotherapy.
          </p>

          {/* Category Filter Switcher */}
          <div className="inline-flex items-center p-1.5 rounded-full bg-black/40 border border-white/10">
            <button
              onClick={() => setActiveCategory('all')}
              className={`px-5 py-2.5 rounded-full text-xs font-semibold transition-all ${
                activeCategory === 'all'
                  ? 'bg-[#FAF8F5] text-[#041F14] shadow'
                  : 'text-[#FAF8F5]/70 hover:text-white'
              }`}
            >
              All Formulations
            </button>
            <button
              onClick={() => setActiveCategory('clinical')}
              className={`px-5 py-2.5 rounded-full text-xs font-semibold transition-all ${
                activeCategory === 'clinical'
                  ? 'bg-[#FAF8F5] text-[#041F14] shadow'
                  : 'text-[#FAF8F5]/70 hover:text-white'
              }`}
            >
              Clinical Care Programs
            </button>
            <button
              onClick={() => setActiveCategory('nutrition')}
              className={`px-5 py-2.5 rounded-full text-xs font-semibold transition-all ${
                activeCategory === 'nutrition'
                  ? 'bg-[#FAF8F5] text-[#041F14] shadow'
                  : 'text-[#FAF8F5]/70 hover:text-white'
              }`}
            >
              Nutrition Defense
            </button>
          </div>
        </div>
      </section>

      {/* ── Product Catalog Grid ── */}
      <section className="relative z-10 py-20 sm:py-28">
        <div className="max-w-[1240px] mx-auto px-6 sm:px-10 lg:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 sm:gap-10">
            {filtered.map((product) => (
              <div
                key={product.id}
                className="glass-card-forest p-8 sm:p-10 flex flex-col justify-between"
              >
                <div>
                  {/* Top Badge & Price */}
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono uppercase tracking-wider ${
                        product.badgeVariant === 'gold'
                          ? 'bg-[rgba(198,167,103,0.15)] text-[#C6A767] border border-[rgba(198,167,103,0.3)]'
                          : 'bg-[rgba(41,172,122,0.15)] text-[#9EC490] border border-[rgba(41,172,122,0.3)]'
                      }`}
                    >
                      {product.badge}
                    </span>

                    <div className="text-right">
                      <span className="font-serif text-2xl sm:text-3xl font-bold text-white">
                        {product.price}
                      </span>
                      <span className="font-sans text-xs text-[#FAF8F5]/60 block">
                        {product.period}
                      </span>
                    </div>
                  </div>

                  {/* Title & Description */}
                  <h3 className="font-serif text-2xl sm:text-3xl text-white mb-3">
                    {product.name}
                  </h3>
                  <p className="font-sans text-xs sm:text-sm text-[#FAF8F5]/75 leading-relaxed mb-6">
                    {product.desc}
                  </p>

                  {/* Highlights Checklist */}
                  <div className="space-y-3 mb-8 pt-6 border-t border-white/[0.08]">
                    {product.highlights.map((item, i) => (
                      <div key={i} className="flex items-start gap-2.5 text-xs text-[#FAF8F5]/85">
                        <CheckCircle2 className="w-4 h-4 text-[#29AC7A] mt-0.5 flex-shrink-0" />
                        <span className="leading-snug">{item}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Bottom CTA Button */}
                <div className="pt-6 border-t border-white/[0.08] flex items-center justify-between gap-4">
                  <div className="text-[11px] text-[#FAF8F5]/60 font-sans">
                    {product.category === 'clinical' ? 'Doctor Prescription Required' : 'Direct Dispatch in 24h'}
                  </div>

                  <Link href={product.href} className="btn-pill-cream text-xs px-6 py-3">
                    <span>{product.cta}</span>
                    <span>→</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
