'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Eyebrow } from '../primitives/Eyebrow';
import { GlassCard } from '../primitives/GlassCard';
import { DynamicCard } from '../primitives/DynamicCard';
import { ChevronDown, ChevronUp, FileText, Award, ShieldCheck, Stethoscope } from '../Icons';

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: 'medical' | 'logistics' | 'nutrition' | 'refund';
}

const FAQS: FaqItem[] = [
  {
    id: 'tiers-comparison',
    question: 'What is included in the Core Protocol (₹11,499/mo) vs competitors?',
    answer:
      'Rebuild Up Core Protocol includes monthly NMC doctor consultations, licensed generic semaglutide dispensed by partner pharmacies, monthly clinical InBody 260S body composition scans, targeted protein and multivitamin supplement defense, and AI wearable tracking with a human diet coach. At ₹11,499/month, it is 40% cheaper than competitors (who charge ₹16,000+/month for fragmented features without body composition tracking).',
    category: 'medical',
  },
  {
    id: 'inbody-technology',
    question: 'Why the InBody 260S instead of a standard bathroom scale?',
    answer:
      'Standard scales cannot distinguish between fat and muscle loss. The InBody 260S features an 8-point tactile electrode system (thumb, palm, sole, and heel contacts) measuring 5 segments independently (trunk, both arms, both legs) with ≤2.8% precision error. This clinical accuracy guarantees that 31–45% muscle wasting seen on unmonitored GLP-1 is detected and prevented.',
    category: 'medical',
  },
  {
    id: 'pcos-support',
    question: 'How is Rebuild Up designed for women with PCOS and insulin resistance?',
    answer:
      '1 in 5 young Indian women have PCOS, and 70% remain undiagnosed. GLP-1 therapy addresses underlying insulin resistance and metabolic dysfunction. Rebuild Up provides a private, at-home alternative to gym culture with tailored nutrition coaching and structured 10–20 min home workouts, helping patients achieve 2x better metabolic outcomes.',
    category: 'medical',
  },
  {
    id: 'premium-max-tiers',
    question: 'What is the difference between Core, Premium (₹15,999), and Max (₹52,999) tiers?',
    answer:
      'Core (₹11,499/mo) includes generic semaglutide, monthly InBody scan, and muscle nutrition. Premium (₹15,999/mo) adds partner gym access across Delhi-NCR, more frequent InBody scans, priority coach access, and a bundled diagnostic blood panel. Max (₹52,999/mo) bundles Mounjaro (tirzepatide) — the highest-efficacy GLP-1/GIP dual agonist — with no separate pharmacy billing.',
    category: 'medical',
  },
  {
    id: 'consultation',
    question: 'How does the doctor video consultation work?',
    answer:
      'After completing your online medical intake, you select a convenient appointment slot with an NMC-registered clinician. The private video consultation covers your metabolic history, lab work, lifestyle, and contraindications. If clinically indicated, your doctor issues a digitally signed Schedule H prescription.',
    category: 'medical',
  },
  {
    id: 'refund-policy',
    question: 'What happens if the doctor determines I am not eligible?',
    answer:
      'Patient safety is our primary clinical principle. If our physician discovers any contraindications (such as personal/family history of medullary thyroid carcinoma, MEN 2, acute pancreatitis, or pregnancy) or determines medication is inappropriate, your payment is refunded immediately in full without deductions.',
    category: 'refund',
  },
];

const CLINICAL_ARTICLES = [
  {
    id: 'muscle-defense',
    title: 'Skeletal Muscle Defense During Peptide Agonism',
    journal: 'American Journal of Clinical Nutrition',
    authors: 'Wolfe RR et al.',
    summary:
      'How targeted dietary protein and essential amino acid supplementation prevents lean body mass deterioration during rapid caloric deficit.',
    year: 'Clinical Reference',
    link: 'https://pubmed.ncbi.nlm.nih.gov/16365096/',
  },
  {
    id: 'step-1-trial',
    title: '68-Week Once-Weekly Peptide Outcomes in Overweight Adults',
    journal: 'The New England Journal of Medicine (NEJM)',
    authors: 'Wilding JPH, Batterham RL, et al.',
    summary:
      'Landmark randomized controlled trial establishing 14.9% mean total body weight reduction alongside lifestyle and behavioral guidance.',
    year: 'NEJM Benchmark',
    link: 'https://www.nejm.org/doi/full/10.1056/NEJMoa2032183',
  },
  {
    id: 'cold-chain-bioavail',
    title: 'Peptide Temperature Stability & Cold-Chain Standards',
    journal: 'WHO Good Distribution Practices (TRS 957)',
    authors: 'World Health Organization Technical Report',
    summary:
      'Protocol standards defining thermal limits (2°C–8°C) for biological macromolecule stability during storage and refrigerated distribution.',
    year: 'Regulatory Standard',
    link: 'https://www.who.int/medicines/areas/quality_safety/quality_assurance/gdp/en/',
  },
  {
    id: 'nmc-telemed',
    title: 'Telemedicine Practice Guidelines for Registered Medical Practitioners',
    journal: 'National Medical Commission (NMC Gazette)',
    authors: 'Board of Governors / Ministry of Health & Family Welfare',
    summary:
      'Regulatory framework governing remote clinical consultations, patient consent documentation, and electronic prescribing in India.',
    year: 'Gazette 2020',
    link: 'https://www.nmc.org.in/',
  },
];

export function FaqAndInsights() {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const toggleFaq = (index: number) => {
    setOpenFaqIndex(openFaqIndex === index ? null : index);
  };

  // Structured Data (JSON-LD FAQPage for SEO)
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };

  return (
    <section
      id="faq"
      className="relative py-24 sm:py-36 px-6 sm:px-10 lg:px-12 bg-transparent text-[var(--text-primary)]"
      aria-label="Frequently Asked Questions and Clinical Insights"
    >
      {/* Inject JSON-LD structured data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <div className="max-w-[1200px] mx-auto">

        {/* ================================================================= */}
        {/* PART 1: FREQUENTLY ASKED QUESTIONS (ACCORDION) */}
        {/* ================================================================= */}
        <div className="max-w-3xl mx-auto mb-28">
          <div className="text-center mb-14">
            <Eyebrow className="justify-center mb-4" withLine={false}>
              CLINICAL FAQ & COMPLIANCE
            </Eyebrow>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-white tracking-[-0.015em] mb-4 leading-[1.14]">
              Clear answers, <em className="font-serif italic font-normal text-[#9EC490]">no ambiguity.</em>
            </h2>
            <p className="font-sans text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
              We operate under transparent clinical protocols. Here is everything you need to know about doctors, prescriptions, cold-chain safety, and refunds.
            </p>
          </div>

          <div className="space-y-4">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={faq.id}
                  className="rounded-2xl border border-white/10 bg-[#063A26]/30 overflow-hidden transition-all duration-200"
                >
                  <button
                    onClick={() => toggleFaq(idx)}
                    className="w-full p-5 sm:p-6 text-left flex items-center justify-between gap-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                    aria-expanded={isOpen}
                  >
                    <span className="font-sans font-semibold text-sm sm:text-base text-white">
                      {faq.question}
                    </span>
                    <span
                      className={`p-1.5 rounded-full bg-white/5 transition-transform duration-200 flex-shrink-0 ${isOpen ? 'rotate-180 text-[var(--accent)]' : 'text-white/60'
                        }`}
                    >
                      <ChevronDown className="w-4 h-4" />
                    </span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <div className="px-5 sm:px-6 pb-6 pt-2 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed border-t border-white/5">
                          {faq.answer}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>

        {/* ================================================================= */}
        {/* PART 2: CLINICAL EVIDENCE & MEDICAL CITATIONS (2x2 GRID) */}
        {/* ================================================================= */}
        <div>
          <div className="text-center max-w-2xl mx-auto mb-14">
            <Eyebrow className="justify-center mb-4" withLine={false}>
              PEER-REVIEWED FOUNDATION
            </Eyebrow>
            <h3 className="font-serif text-3xl sm:text-4xl text-white tracking-[-0.01em] mb-3">
              Scientific Literature & Evidence Base
            </h3>
            <p className="font-sans text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
              Every medical protocol, dosage titration guideline, and nutritional formulation at REBUILD UP® is grounded in published clinical trials.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {CLINICAL_ARTICLES.map((art, artIdx) => (
              <DynamicCard
                key={art.id}
                enableTilt
                enableFloat
                floatDelay={artIdx * 1.2}
                floatDistance={5}
                floatDuration={5.5}
                parallaxSpeed={artIdx % 2 === 0 ? -0.02 : 0.02}
                className="p-6 sm:p-8 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[var(--accent)]/15 border border-[var(--accent)]/30 text-[var(--accent-soft)]">
                      {art.year}
                    </span>
                    <span className="font-sans text-[11px] text-white/50">{art.authors}</span>
                  </div>

                  <h4 className="font-serif text-lg sm:text-xl text-white mb-2 leading-snug">
                    {art.title}
                  </h4>

                  <span className="font-sans text-xs text-[var(--gold)] font-medium block mb-3">
                    {art.journal}
                  </span>

                  <p className="font-sans text-xs text-[var(--text-secondary)] leading-relaxed mb-6">
                    {art.summary}
                  </p>
                </div>

                <a
                  href={art.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--accent-soft)] hover:text-white transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Read Published Literature ↗</span>
                </a>
              </DynamicCard>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
}
