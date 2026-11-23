'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { SyringeIcon, BowlIcon, DumbbellIcon, InfinityIcon } from './BrandIcons';

export function DitchCrashDiets() {
  return (
    <section className="dark-section" style={{ background: '#040906', borderTop: '1px solid rgba(255, 255, 255, 0.05)' }}>
      <div className="container" style={{ position: 'relative', zIndex: 2 }}>
        <div style={{ textAlign: 'center', maxWidth: '780px', margin: '0 auto 60px' }}>
          <div className="bento-badge">A Better Standard of Care</div>
          <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(34px, 4.5vw, 56px)', color: '#FAF8F5', lineHeight: 1.15, marginBottom: '16px' }}>
            Ditch the Crash Diets. <br />
            <em>Embrace Clinical Precision.</em>
          </h2>
          <p style={{ fontSize: '16px', color: 'rgba(250, 248, 245, 0.7)', lineHeight: 1.6 }}>
            Crash diets trigger metabolic adaptation and rebound bingeing. Rebuild Up provides a doctor-led, at-home ecosystem to lose fat, retain muscle, and stay consistent.
          </p>
        </div>

        <div className="side-showcase-grid">
          {/* Left: 3D Visual Card with Metabolic Telemetry */}
          <div className="side-showcase-card">
            <div style={{ position: 'relative', width: '100%', height: '240px', borderRadius: '16px', overflow: 'hidden', marginBottom: '24px' }}>
              <Image
                src="/images/kit-packaging.jpg"
                alt="Rebuild Up Unboxing Box"
                fill
                style={{ objectFit: 'cover' }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(180deg, transparent 50%, rgba(6, 16, 11, 0.95) 100%)',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  bottom: '16px',
                  left: '16px',
                  right: '16px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-end',
                }}
              >
                <div>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#C6A767', letterSpacing: '0.1em' }}>
                    UNBOXING RITUAL
                  </div>
                  <div style={{ fontSize: '16px', fontWeight: 700, color: '#FAF8F5' }}>
                    The Rebuild Up Care Box
                  </div>
                </div>
                <span
                  style={{
                    background: 'rgba(41, 172, 122, 0.25)',
                    color: '#29AC7A',
                    fontSize: '11px',
                    fontWeight: 700,
                    padding: '4px 10px',
                    borderRadius: '12px',
                    border: '1px solid rgba(41, 172, 122, 0.4)',
                  }}
                >
                  Cold-Chain 2°C–8°C
                </span>
              </div>
            </div>

            {/* Sparkline Graph widget */}
            <div
              style={{
                background: 'rgba(0, 0, 0, 0.4)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: '14px',
                padding: '16px 20px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '12px', color: 'rgba(250, 248, 245, 0.7)', fontWeight: 600 }}>
                  Body Composition Trajectory
                </span>
                <span style={{ fontSize: '11px', color: '#29AC7A', fontWeight: 700 }}>
                  ● Muscle Preserved / ▼ Visceral Fat
                </span>
              </div>

              {/* SVG Sparkline */}
              <svg width="100%" height="60" viewBox="0 0 300 60" fill="none">
                {/* Fat loss curve (going down) */}
                <path
                  d="M0 10 Q 75 25, 150 42 T 300 52"
                  stroke="#29AC7A"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                {/* Lean mass curve (staying high) */}
                <path
                  d="M0 18 Q 75 16, 150 17 T 300 16"
                  stroke="#C6A767"
                  strokeWidth="2.5"
                  strokeDasharray="4 4"
                  strokeLinecap="round"
                />
              </svg>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'rgba(250, 248, 245, 0.5)', marginTop: '4px' }}>
                <span>Day 0 (Baseline)</span>
                <span>Month 1 (Adaptation)</span>
                <span>Month 3 (Preserved Muscle)</span>
              </div>
            </div>
          </div>

          {/* Right: 4 Core Pillars */}
          <div>
            <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '28px', color: '#FAF8F5', lineHeight: 1.25, marginBottom: '14px' }}>
              Mastering Clinical Solutions for a Future of Vitality
            </h3>
            <p style={{ fontSize: '15px', color: 'rgba(250, 248, 245, 0.7)', lineHeight: 1.6, marginBottom: '28px' }}>
              At Rebuild Up, our commitment goes beyond prescribing injections. We build an entire clinical support structure around your lifestyle.
            </p>

            <div className="side-points-grid">
              <div className="side-point-item">
                <div className="side-point-icon">
                  <SyringeIcon size={20} />
                </div>
                <div className="side-point-title">We Put You First</div>
                <div className="side-point-desc">
                  Every care decision is made by your personal physician. Zero automated bots, zero generic meal templates.
                </div>
              </div>

              <div className="side-point-item">
                <div className="side-point-icon">
                  <BowlIcon size={20} />
                </div>
                <div className="side-point-title">In-Person Nurse Route</div>
                <div className="side-point-desc">
                  A registered nurse visits your home for injection technique training, cold-chain checks, and metabolic vitals.
                </div>
              </div>

              <div className="side-point-item">
                <div className="side-point-icon">
                  <DumbbellIcon size={20} />
                </div>
                <div className="side-point-title">Muscle Defense First</div>
                <div className="side-point-desc">
                  28g of clinical protein with 3.2g leucine guarantees you hit the mTOR trigger to preserve metabolically active muscle.
                </div>
              </div>

              <div className="side-point-item">
                <div className="side-point-icon">
                  <InfinityIcon size={20} />
                </div>
                <div className="side-point-title">Structured Exit Ramp</div>
                <div className="side-point-desc">
                  We prepare your body for life after medication, tapering dosage gradually to prevent the classic weight rebound.
                </div>
              </div>
            </div>

            <div style={{ marginTop: '36px' }}>
              <Link href="/checkout" className="btn-pill-cream">
                Start Your Clinical Program →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
