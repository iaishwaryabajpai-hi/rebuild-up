'use client';

import React from 'react';
import Link from 'next/link';

export function MedicalInsights() {
  const articles = [
    {
      title: 'Why 40% of Standard GLP-1 Weight Loss is Lean Muscle',
      desc: 'Rapid appetite suppression causes severe protein deficit. Learn how targeted clinical nutrition defends muscle protein synthesis.',
      tag: 'Clinical Research',
      date: 'Oct 2026',
      readTime: '4 min read',
      slug: '/science',
    },
    {
      title: 'The 3.2g Leucine Threshold for Hypocaloric Satiety',
      desc: 'Why ordinary protein powders fail to trigger mTOR complex 1 during calorie restriction, and the exact amino profile required.',
      tag: 'Biochemistry',
      date: 'Nov 2026',
      readTime: '6 min read',
      slug: '/science',
    },
    {
      title: 'The Metabolic Exit-Ramp: Preventing the Rebound',
      desc: 'Step-by-step clinical titration protocol to gradually reduce peptide dosage while cementing metabolic flexibility.',
      tag: 'Protocol Guide',
      date: 'Nov 2026',
      readTime: '5 min read',
      slug: '/program',
    },
  ];

  return (
    <section className="dark-section" style={{ background: '#050A07', borderTop: '1px solid rgba(255, 255, 255, 0.05)' }}>
      <div className="container" style={{ position: 'relative', zIndex: 2 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '20px', marginBottom: '48px' }}>
          <div>
            <div className="bento-badge">Peer-Reviewed Insights</div>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(30px, 4vw, 48px)', color: '#FAF8F5', lineHeight: 1.2 }}>
              Clinical Evidence & Education
            </h2>
          </div>
          <Link href="/science" className="hero-text-link" style={{ fontSize: '15px', color: '#29AC7A' }}>
            View All Clinical Whitepapers →
          </Link>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '28px' }}>
          {articles.map((art, idx) => (
            <div
              key={idx}
              style={{
                background: 'rgba(14, 25, 18, 0.55)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: '24px',
                padding: '36px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                transition: 'all 0.3s ease',
              }}
              className="glass-card-hover"
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      color: '#29AC7A',
                      textTransform: 'uppercase',
                      letterSpacing: '0.1em',
                      background: 'rgba(41, 172, 122, 0.12)',
                      padding: '4px 10px',
                      borderRadius: '12px',
                    }}
                  >
                    {art.tag}
                  </span>
                  <span style={{ fontSize: '12px', color: 'rgba(250, 248, 245, 0.45)' }}>
                    {art.readTime}
                  </span>
                </div>

                <h3
                  style={{
                    fontFamily: 'var(--font-serif)',
                    fontSize: '22px',
                    color: '#FAF8F5',
                    lineHeight: 1.35,
                    marginBottom: '12px',
                  }}
                >
                  {art.title}
                </h3>

                <p
                  style={{
                    fontSize: '14px',
                    color: 'rgba(250, 248, 245, 0.65)',
                    lineHeight: 1.6,
                    marginBottom: '28px',
                  }}
                >
                  {art.desc}
                </p>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '16px', borderTop: '1px solid rgba(255, 255, 255, 0.08)' }}>
                <span style={{ fontSize: '12px', color: 'rgba(250, 248, 245, 0.4)' }}>
                  {art.date}
                </span>
                <Link
                  href={art.slug}
                  style={{
                    fontSize: '13px',
                    color: '#FAF8F5',
                    fontWeight: 600,
                    textDecoration: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  Read Paper <span>→</span>
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
