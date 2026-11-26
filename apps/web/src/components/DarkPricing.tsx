'use client';

import React from 'react';
import Link from 'next/link';

interface DarkPricingProps {
  onSelectPlan?: (plan: { id: string; name: string; amount: number }) => void;
}

export function DarkPricing({ onSelectPlan }: DarkPricingProps) {
  const plans = [
    {
      id: 'core',
      tier: 'CORE PROTOCOL · 40% BELOW COMPETITORS',
      price: '₹11,499',
      numericPrice: 11499,
      name: 'Rebuild Up Core Protocol',
      period: '/ month',
      desc: 'Doctor-Led GLP-1 + InBody 260S BIA Tracking + Muscle Nutrition Defense.',
      featured: true,
      btnLabel: 'Start Core Protocol →',
      btnHighlight: true,
      features: [
        'NMC Doctor Teleconsultation (1x/month)',
        'GLP-1 Prescription (Generic semaglutide dispensed)',
        'Monthly Clinical InBody 260S Scan (Fat vs Muscle)',
        'Clinical Protein + Multivitamin Supplement Layer',
        'AI Activity Ecosystem & Diet Coach (Whoop/Health sync)',
        '40% cheaper than competitors (₹11,499 vs ₹16,000+)',
        '100% Full Refund if deemed clinically ineligible',
      ],
    },
    {
      id: 'premium',
      tier: 'PREMIUM CARE & FITNESS',
      price: '₹15,999',
      numericPrice: 15999,
      name: 'Rebuild Up Premium Protocol',
      period: '/ month',
      desc: 'Upgraded Clinical Oversight + Partner Gym Access + Bundled Diagnostics.',
      featured: false,
      btnLabel: 'Select Premium Care →',
      btnHighlight: false,
      features: [
        'Everything in Core Protocol included',
        'Partner Gym Access across Delhi-NCR network',
        'More frequent InBody 260S progress monitoring',
        'Priority 1-on-1 human diet & fitness coach access',
        'Comprehensive Diagnostic Metabolic Panel bundled',
        'Active 2°C–8°C Cold-Chain smart shipper delivery',
        'Structured Home & Gym Resistance Training Plans',
      ],
    },
    {
      id: 'max',
      tier: 'MAX PROTOCOL · HIGHEST EFFICACY',
      price: '₹52,999',
      numericPrice: 52999,
      name: 'Max Protocol (Mounjaro Bundled)',
      period: '/ month',
      desc: 'Mounjaro (Tirzepatide) Bundled + Highest-Efficacy GLP-1/GIP Care.',
      featured: false,
      btnLabel: 'Consult for Max Tier →',
      btnHighlight: false,
      features: [
        'Everything in Premium Protocol included',
        'Mounjaro (tirzepatide) bundled at mid-maintenance dose',
        'Highest-efficacy GLP-1/GIP dual agonist in the market',
        'No separate pharmacy billing or medication markup',
        'Unlimited priority physician direct access channel',
        'Doorstep sharps biohazard disposal return service',
        'Dedicated clinical concierge & endocrinology review',
      ],
    },
  ];

  return (
    <section className="dark-section" id="pricing" style={{ background: '#060B08', borderTop: '1px solid rgba(255, 255, 255, 0.05)' }}>
      <div className="container" style={{ position: 'relative', zIndex: 2 }}>
        <div style={{ textAlign: 'center', maxWidth: '720px', margin: '0 auto 48px' }}>
          <div className="bento-badge">Transparent Clinical Pricing</div>
          <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(32px, 4.2vw, 52px)', color: '#FAF8F5', lineHeight: 1.15, marginBottom: '16px' }}>
            Simple, Transparent Healthcare Pricing
          </h2>
          <p style={{ fontSize: '16px', color: 'rgba(250, 248, 245, 0.7)', lineHeight: 1.6 }}>
            No hidden clinic fees or surge pricing. Complete cold-chain delivery, board-certified physician oversight, and registered nurse home visits included.
          </p>
        </div>

        <div className="dark-pricing-grid">
          {plans.map((p) => (
            <div
              key={p.id}
              className={`dark-pricing-card ${p.featured ? 'featured' : ''}`}
            >
              <div>
                <div
                  className="plan-tier-label"
                  style={{ color: p.featured ? '#29AC7A' : 'rgba(250, 248, 245, 0.6)' }}
                >
                  {p.tier}
                </div>

                <div className="plan-price-row">
                  <span className="plan-price-amount">{p.price}</span>
                  <span className="plan-price-period">{p.period}</span>
                </div>

                <p className="plan-desc-text">{p.desc}</p>

                <div className="plan-divider" />

                <ul className="plan-feature-list">
                  {p.features.map((feat, idx) => (
                    <li key={idx} className="plan-feature-item">
                      <span className="plan-feature-check">✓</span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                {onSelectPlan ? (
                  <button
                    type="button"
                    onClick={() => onSelectPlan({ id: p.id, name: p.name, amount: p.numericPrice })}
                    className={`btn-plan-select ${p.btnHighlight ? 'highlight' : ''}`}
                    style={{ width: '100%', cursor: 'pointer' }}
                  >
                    {p.btnLabel}
                  </button>
                ) : (
                  <Link
                    href={`/${p.id === 'pouch' ? 'checkout' : 'care'}?plan=${p.id}`}
                    className={`btn-plan-select ${p.btnHighlight ? 'highlight' : ''}`}
                  >
                    {p.btnLabel}
                  </Link>
                )}

                <div style={{ display: 'flex', justifyContent: 'center', gap: '14px', marginTop: '14px' }}>
                  <Link
                    href={`/${p.id === 'pouch' ? 'checkout' : 'care'}?plan=${p.id}`}
                    style={{
                      fontSize: '12px',
                      color: 'rgba(250, 248, 245, 0.65)',
                      textDecoration: 'underline',
                      textUnderlineOffset: '3px',
                    }}
                  >
                    Or complete clinical intake first →
                  </Link>
                </div>

                {p.featured && (
                  <div
                    style={{
                      textAlign: 'center',
                      marginTop: '10px',
                      fontSize: '11px',
                      color: '#29AC7A',
                      fontWeight: 600,
                    }}
                  >
                    🛡️ 100% Full Refund Guarantee if medically ineligible
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
