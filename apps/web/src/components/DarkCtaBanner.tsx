'use client';

import React from 'react';
import Link from 'next/link';

export function DarkCtaBanner() {
  return (
    <section className="dark-section" style={{ background: '#030704', padding: '60px 0 100px' }}>
      <div className="container" style={{ position: 'relative', zIndex: 2 }}>
        <div className="bottom-cta-banner">
          <div style={{ maxWidth: '680px', margin: '0 auto', position: 'relative', zIndex: 2 }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '11px',
                fontWeight: 700,
                color: '#C6A767',
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                background: 'rgba(198, 167, 103, 0.12)',
                padding: '6px 14px',
                borderRadius: '20px',
                marginBottom: '20px',
                border: '1px solid rgba(198, 167, 103, 0.25)',
              }}
            >
              🩺 Licensed Clinical Practice · Physician Supervised
            </div>

            <h2
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: 'clamp(36px, 5vw, 60px)',
                color: '#FAF8F5',
                lineHeight: 1.1,
                marginBottom: '18px',
                fontWeight: 700,
              }}
            >
              Begin Your Medical Transformation Today
            </h2>

            <p
              style={{
                fontSize: '16.5px',
                color: 'rgba(250, 248, 245, 0.75)',
                lineHeight: 1.6,
                marginBottom: '36px',
              }}
            >
              Take our 2-minute clinical triage to verify your medical eligibility, calculate your metabolic trajectory, and match with your personal care team.
            </p>

            <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', flexWrap: 'wrap' }}>
              <Link
                href="/checkout"
                className="btn-pill-cream"
                style={{
                  padding: '14px 34px',
                  fontSize: '15px',
                  fontWeight: 700,
                }}
              >
                Start Your Program Now →
              </Link>
              <Link
                href="/unboxing"
                className="btn-pill-outline"
                style={{
                  padding: '14px 28px',
                  fontSize: '15px',
                }}
              >
                Inspect Inside The Kit
              </Link>
            </div>

            <div
              style={{
                marginTop: '28px',
                fontSize: '12px',
                color: 'rgba(250, 248, 245, 0.5)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '16px',
                flexWrap: 'wrap',
              }}
            >
              <span>✓ 100% Full Refund Guarantee</span>
              <span>•</span>
              <span>✓ Active Cold-Chain Shipping</span>
              <span>•</span>
              <span>✓ In-Person Registered Nurse Support</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
