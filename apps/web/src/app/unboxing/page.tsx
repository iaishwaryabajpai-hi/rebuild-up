'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { SiteHeader } from '../../components/SiteHeader';
import { Package, ShieldCheck, CheckCircle2, Sparkles, Truck, HeartPulse } from '../../components/Icons';

export default function UnboxingPage() {
  const [activeItem, setActiveItem] = useState<'carton' | 'pen' | 'sachets' | 'booklet' | 'support' | 'insert'>('carton');

  const items = {
    carton: {
      name: 'Master Presentation Carton',
      dimensions: '30–32 cm (L) × 22 cm (W) × 6–7 cm (H)',
      materials: 'High-strength 350–450 GSM paperboard · Matte tactile finish',
      cost: 'Cost-Engineered: ~₹300–₹400 / kit',
      quote: '“Small steps today. A stronger you tomorrow.” — RISE. REBUILD. REPEAT.',
      desc: 'Designed as a premium folding carton rather than an expensive rigid box, delivering a world-class unboxing experience while keeping packaging affordable for patients. 100% paperboard construction with zero plastic EVA/polyethylene foam.',
      bullets: [
        'Fold-over magnetic lid closure with printed interior clinical quotes',
        'Signature dark forest emerald and warm cream wave graphics',
        'Double-walled reinforced structural corners to resist transit shock',
        'Flat-packed blank structure minimizes warehouse storage footprint',
      ],
    },
    pen: {
      name: 'GLP-1 Precision Pen Box',
      dimensions: '16.5 × 4.0 × 3.5 cm',
      materials: '350 GSM coated medical paperboard · Custom thermo-safe friction cradle',
      cost: 'Active Cold-Chain 2°C–8°C',
      quote: 'Clinically Guided Weight Care',
      desc: 'Houses your physician-prescribed subcutaneous injector pen (Semaglutide / Tirzepatide) along with 4mm micro-fine safety needles. Designed for effortless weekly self-administration.',
      bullets: [
        'Micro-titration dial for gradual dose escalation (0.25mg / 0.5mg / 1.0mg)',
        'Delivered in temperature-monitored cold-chain insulation',
        'Direct physician approval required before dosage increases',
        'Integrated needle disposal guide and sharps safety container',
      ],
    },
    sachets: {
      name: '30 Complete Nutrition Sachets',
      dimensions: '12.0 × 8.0 cm (Per Sachet) · 40g Single Serve',
      materials: 'Multi-layer barrier foil with soft-touch matte lamination',
      cost: 'Sarcopenia Defense Protocol',
      quote: 'Complete Nutrition for a Stronger You — Day 01 / Day 15 / Day 30',
      desc: '30 individually partitioned daily sachets, numbered to ensure seamless daily adherence. Provides 28g of native whey protein isolate and 3.2g leucine to stimulate muscle protein synthesis and prevent metabolic slowing.',
      bullets: [
        '28g protein per serving to preserve skeletal muscle during caloric deficit',
        '3.2g Leucine threshold: the critical trigger for mTOR activation',
        '24 clinical vitamins, minerals, and bioavailable electrolytes',
        'Prebiotic fibers + digestive enzymes for zero gastrointestinal discomfort',
      ],
    },
    booklet: {
      name: 'Clinical Protocol Guide Booklet',
      dimensions: '12.0 × 8.5 cm · 48 Pages',
      materials: '120–150 GSM FSC-certified matte natural woodfree paper',
      cost: 'Physician & Dietitian Authored',
      quote: 'Your Guide to a Stronger You',
      desc: 'A comprehensive, evidence-based manual written by board-certified endocrinologists and metabolic dietitians. Covers injection techniques, symptom management, meal planning, and resistance exercise.',
      bullets: [
        'Illustrated subcutaneous self-injection guidance',
        'Clinical strategies to manage nausea and gastric fullness',
        'Daily lean protein targets based on individual body composition',
        'The structured exit ramp: maintaining fat loss off medication',
      ],
    },
    support: {
      name: 'Care Team Support Card',
      dimensions: '9.0 × 6.0 cm Wallet Card',
      materials: '350 GSM premium paperboard · Champagne gold foil accent',
      cost: '24/7 Clinical Emergency Line',
      quote: 'Expert Support Always With You',
      desc: 'Your direct human bridge to clinical care. Contains emergency contact numbers, direct WhatsApp routing to your assigned registered nurse, and 2-way clinical chat access.',
      bullets: [
        'Direct connection to your assigned Endocrinologist (GMC/State registered)',
        'Dedicated Registered Nurse route coordinator for home visits',
        'Zero bot auto-replies — 100% human clinician communication',
        'Emergency triage line for any acute medication side effects',
      ],
    },
    insert: {
      name: 'Eco-Engineered Paperboard Insert',
      dimensions: 'Die-cut to fit 30–32 cm base',
      materials: 'Die-cut 350 GSM high-density paperboard · Zero plastic / 0% EVA foam',
      cost: '100% Recyclable Packaging',
      quote: 'Efficient, Sustainable, and Pure',
      desc: 'Engineered entirely from recycled paperboard with precision friction locks. Securely holds the GLP-1 pen, 30 sachets, guide booklet, and support card during transit without requiring non-biodegradable foam.',
      bullets: [
        'Eliminates petroleum-based EVA and polyurethane foam',
        'Friction tabs prevent components from dislodging during shipping',
        'Reduces packaging manufacturing cost by over 45%',
        '100% recyclable in standard household paper waste stream',
      ],
    },
  };

  const selected = items[activeItem];

  return (
    <div className="min-h-screen bg-[#040805] text-[#FAF8F5] antialiased selection:bg-[var(--accent)] selection:text-white relative overflow-x-hidden">
      {/* ── Fixed Clean Brand Header ── */}
      <SiteHeader activeRoute="unboxing" />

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
          className="absolute top-[45%] -right-[12%] w-[800px] h-[800px] opacity-15 blur-[160px]"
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
              PRESENTATION ARCHITECTURE
            </span>
            <span className="h-[1px] w-12 sm:w-16 bg-white/40 flex-shrink-0" aria-hidden="true" />
          </div>

          {/* Display Headline */}
          <h1 className="font-serif text-[42px] sm:text-[56px] lg:text-[70px] leading-[1.08] tracking-[-0.015em] text-white font-normal mb-6 max-w-4xl mx-auto">
            The Master<br />
            <em className="font-serif italic font-normal text-[#9EC490]">
              Presentation Kit.
            </em>
          </h1>

          {/* Subtitle */}
          <p className="font-sans text-base sm:text-lg text-[#FAF8F5]/80 max-w-[700px] mx-auto leading-relaxed mb-10">
            A medical delivery experience designed with surgical precision and environmental dignity. Zero toxic foam, 100% recyclable paperboard, and active cold-chain verification.
          </p>

          {/* Kit Explorer Tabs */}
          <div className="flex flex-wrap items-center justify-center gap-2 p-1.5 rounded-full bg-black/40 border border-white/10 max-w-3xl mx-auto">
            {(
              [
                ['carton', 'Presentation Box'],
                ['pen', 'GLP-1 Pen Case'],
                ['sachets', '30 Daily Sachets'],
                ['booklet', 'Clinical Guidebook'],
                ['support', 'Care Team Card'],
                ['insert', 'Eco Paper Insert'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setActiveItem(key)}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition-all ${
                  activeItem === key
                    ? 'bg-[#FAF8F5] text-[#041F14] shadow'
                    : 'text-[#FAF8F5]/70 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ── Active Kit Component Detail View ── */}
      <section className="relative z-10 py-20 sm:py-28">
        <div className="max-w-[1240px] mx-auto px-6 sm:px-10 lg:px-12">
          <div className="glass-card-forest p-8 sm:p-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              {/* Left Column: Specifications (6 cols) */}
              <div className="lg:col-span-6 space-y-6">
                <div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[rgba(198,167,103,0.15)] text-[#C6A767] border border-[rgba(198,167,103,0.3)] text-[10px] font-mono uppercase tracking-wider mb-3">
                    {selected.cost}
                  </div>
                  <h2 className="font-serif text-3xl sm:text-4xl text-white mb-2">
                    {selected.name}
                  </h2>
                  <p className="font-sans text-xs italic text-[#9EC490]">
                    {selected.quote}
                  </p>
                </div>

                <p className="font-sans text-xs sm:text-sm text-[#FAF8F5]/75 leading-relaxed">
                  {selected.desc}
                </p>

                <div className="space-y-3 pt-4 border-t border-white/[0.08]">
                  {selected.bullets.map((bullet, i) => (
                    <div key={i} className="flex items-start gap-2.5 text-xs text-[#FAF8F5]/85">
                      <CheckCircle2 className="w-4 h-4 text-[#29AC7A] mt-0.5 flex-shrink-0" />
                      <span className="leading-snug">{bullet}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Column: Physical Blueprint Specs (6 cols) */}
              <div className="lg:col-span-6 space-y-4">
                <div className="p-6 rounded-2xl bg-black/40 border border-white/10 space-y-4">
                  <div className="text-[11px] font-mono uppercase text-[#9EC490] tracking-wider">
                    Physical Engineering Architecture
                  </div>

                  <div>
                    <span className="text-[11px] text-[#FAF8F5]/50 uppercase tracking-wide block">
                      Dimensions & Form Factor
                    </span>
                    <span className="font-sans text-sm text-white font-medium">
                      {selected.dimensions}
                    </span>
                  </div>

                  <div className="pt-3 border-t border-white/[0.08]">
                    <span className="text-[11px] text-[#FAF8F5]/50 uppercase tracking-wide block">
                      Materials & Substrate
                    </span>
                    <span className="font-sans text-sm text-white font-medium">
                      {selected.materials}
                    </span>
                  </div>

                  <div className="pt-3 border-t border-white/[0.08]">
                    <span className="text-[11px] text-[#FAF8F5]/50 uppercase tracking-wide block">
                      Environmental Footprint
                    </span>
                    <span className="font-sans text-sm text-[#29AC7A] font-medium">
                      100% Recyclable · Zero Plastic Foam · Biodegradable Inks
                    </span>
                  </div>
                </div>

                <div className="text-center pt-4">
                  <Link href="/checkout?plan=core" className="btn-pill-cream w-full justify-center">
                    <span>Order Your Complete Kit</span>
                    <span>→</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
