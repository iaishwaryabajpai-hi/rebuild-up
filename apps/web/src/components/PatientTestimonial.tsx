'use client';

import React, { useState } from 'react';

export function PatientTestimonial() {
  const testimonials = [
    {
      quote:
        '“I lost 14.2 kg in 4 months without losing my strength or feeling lethargic. Having Nurse Priya come to my home on Day 1 made the first injection completely anxiety-free. The Complete Nutrition shake kept my lean mass intact while the fat dropped.”',
      author: 'Vikram Sethi',
      role: 'VP Product Engineering · Bengaluru',
      stats: '14.2 kg Fat Lost · 92% Muscle Mass Retained · HbA1c 6.2% → 5.3%',
      initials: 'VS',
    },
    {
      quote:
        '“What separates Rebuild Up from other weight programs is the complete absence of fake AI bot replies. When I felt mild nausea on week 3, my assigned endocrinologist Dr. Ananya adjusted my dose within 2 hours. That level of human care is rare.”',
      author: 'Radhika Menen',
      role: 'Architect & Mother of Two · Mumbai',
      stats: '11.8 kg Fat Lost · Zero Muscle Depletion · Active Energy Sustained',
      initials: 'RM',
    },
    {
      quote:
        '“I was terrified of GLP-1 rebound weight gain because all my friends regained their weight once stopping. Rebuild Up’s structured exit-ramp protocol gave me the nutritional and resistance habits to maintain my weight effortlessly after tapering off.”',
      author: 'Amitabh Sen',
      role: 'Managing Director · New Delhi',
      stats: '18.5 kg Total Reduction · Maintained for 8 Months Post-Taper',
      initials: 'AS',
    },
  ];

  const [activeIdx, setActiveIdx] = useState(0);
  const current = testimonials[activeIdx];

  return (
    <section className="dark-section" style={{ background: '#040805', borderTop: '1px solid rgba(255, 255, 255, 0.05)' }}>
      <div className="container" style={{ position: 'relative', zIndex: 2 }}>
        <div style={{ textAlign: 'center', maxWidth: '640px', margin: '0 auto 40px' }}>
          <div className="bento-badge">Real Patient Outcomes</div>
          <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(30px, 4vw, 48px)', color: '#FAF8F5', lineHeight: 1.2 }}>
            Clinically Documented Transformations
          </h2>
        </div>

        <div className="testimonial-card-showcase">
          {/* Avatar side */}
          <div className="testimonial-avatar-wrap" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #0A1C13, #05100B)' }}>
            <div
              style={{
                width: '84px',
                height: '84px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #29AC7A, #12704D)',
                color: '#FAF8F5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '28px',
                fontWeight: 700,
                fontFamily: 'var(--font-serif)',
                boxShadow: '0 8px 24px rgba(41, 172, 122, 0.3)',
                marginBottom: '14px',
              }}
            >
              {current.initials}
            </div>
            <div style={{ fontSize: '13px', color: '#29AC7A', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span>✓</span>
              <span>Verified Patient</span>
            </div>
            <div style={{ fontSize: '11px', color: 'rgba(250, 248, 245, 0.5)', marginTop: '4px' }}>
              DEXA Scan Validated
            </div>
          </div>

          {/* Quote side */}
          <div>
            <div style={{ fontSize: '48px', color: '#29AC7A', lineHeight: 0.8, fontFamily: 'Georgia, serif', opacity: 0.5, marginBottom: '12px' }}>
              “
            </div>
            <p className="testimonial-quote-text">
              {current.quote.replace(/“|”/g, '')}
            </p>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '16px', marginTop: '24px', paddingTop: '20px', borderTop: '1px solid rgba(255, 255, 255, 0.08)' }}>
              <div>
                <div className="testimonial-author-name">{current.author}</div>
                <div className="testimonial-author-role">{current.role}</div>
                <div style={{ marginTop: '8px', display: 'inline-block', fontSize: '12px', background: 'rgba(41, 172, 122, 0.12)', color: '#29AC7A', padding: '4px 10px', borderRadius: '12px', fontWeight: 600 }}>
                  📊 {current.stats}
                </div>
              </div>

              {/* Slider dots */}
              <div style={{ display: 'flex', gap: '8px' }}>
                {testimonials.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveIdx(i)}
                    style={{
                      width: i === activeIdx ? '28px' : '10px',
                      height: '10px',
                      borderRadius: '5px',
                      background: i === activeIdx ? '#29AC7A' : 'rgba(255, 255, 255, 0.2)',
                      border: 'none',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                    }}
                    aria-label={`Go to slide ${i + 1}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
