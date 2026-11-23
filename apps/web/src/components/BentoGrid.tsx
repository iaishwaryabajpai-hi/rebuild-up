'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { SyringeIcon, BowlIcon, DumbbellIcon } from './BrandIcons';

export function BentoGrid() {
  const [activeFeatureIndex, setActiveFeatureIndex] = useState(0);
  const [testPincode, setTestPincode] = useState('560034');
  const [matchedCity, setMatchedCity] = useState('Bengaluru South');

  const features = [
    {
      title: 'Doctor-prescribed GLP-1',
      desc: 'Precision micro-titration (Semaglutide / Tirzepatide) guided weekly by licensed endocrinologists.',
    },
    {
      title: '28g High-Leucine Protein',
      desc: 'Formulated to hit the 3.2g leucine threshold, stimulating muscle protein synthesis to prevent metabolic slow-down.',
    },
    {
      title: 'Registered Nurse Home Visits',
      desc: 'In-person onboarding at your door for temperature verification, injection coaching, and vitals assessment.',
    },
    {
      title: 'Active 2°C–8°C Cold-Chain',
      desc: 'Smart temperature-monitored medical packaging preserving peptide potency from clinical lab to your fridge.',
    },
    {
      title: 'Structured Metabolic Exit-Ramp',
      desc: 'A gradual medication taper protocol so you maintain your goal weight and active metabolism permanently.',
    },
  ];

  const handlePincodeChange = (val: string) => {
    setTestPincode(val);
    if (val.startsWith('56')) setMatchedCity('Bengaluru Core & South (2 Doctors, 5 Nurses Active)');
    else if (val.startsWith('11')) setMatchedCity('Delhi NCR (3 Doctors, 7 Nurses Active)');
    else if (val.startsWith('40')) setMatchedCity('Mumbai MMR (2 Doctors, 6 Nurses Active)');
    else if (val.startsWith('50')) setMatchedCity('Hyderabad Cyberabad (2 Doctors, 4 Nurses Active)');
    else if (val.length >= 6) setMatchedCity('Active Coverage Available — 24h Cold-Chain Express');
    else setMatchedCity('Checking local care radius...');
  };

  return (
    <section className="dark-section" id="features">
      <div className="container" style={{ position: 'relative', zIndex: 2 }}>
        <div style={{ textAlign: 'center', maxWidth: '720px', margin: '0 auto' }}>
          <div className="bento-badge">Clinical Capabilities</div>
          <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(32px, 4vw, 52px)', color: '#FAF8F5', lineHeight: 1.15, marginBottom: '16px' }}>
            Powerful Clinical Features
          </h2>
          <p style={{ fontSize: '16px', color: 'rgba(250, 248, 245, 0.7)', lineHeight: 1.6 }}>
            Every element of the Rebuild Up platform is designed to overcome the pitfalls of standard diet culture and unmonitored GLP-1 use.
          </p>
        </div>

        <div className="bento-grid">
          {/* Left Tall Card: Rotating Feature List */}
          <div className="bento-card-tall">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
                <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(41, 172, 122, 0.15)', color: '#29AC7A', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <SyringeIcon size={20} />
                </div>
                <span style={{ fontSize: '13px', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#29AC7A' }}>
                  Core Protocol
                </span>
              </div>
              <h3 className="bento-card-title">Comprehensive Weight Ecosystem</h3>
              <p className="bento-card-desc">
                {features[activeFeatureIndex].desc}
              </p>

              <div className="rotating-feature-list">
                {features.map((f, idx) => (
                  <div
                    key={idx}
                    className={`rotating-feature-item ${idx === activeFeatureIndex ? 'active' : ''}`}
                    onClick={() => setActiveFeatureIndex(idx)}
                  >
                    <span>{f.title}</span>
                    {idx === activeFeatureIndex && (
                      <span style={{ fontSize: '18px', color: '#29AC7A' }}>●</span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div style={{ marginTop: '36px', paddingTop: '24px', borderTop: '1px solid rgba(255, 255, 255, 0.08)' }}>
              <Link href="/program" className="btn-pill-cream" style={{ width: '100%', justifyContent: 'center' }}>
                Explore The Full Medical Protocol →
              </Link>
            </div>
          </div>

          {/* Right Stack: 2 Sub-Cards */}
          <div className="bento-card-right-stack">
            {/* Top Subcard: Lean Mass & Body Composition */}
            <div className="bento-subcard">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(41, 172, 122, 0.15)', color: '#29AC7A', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <DumbbellIcon size={18} />
                  </div>
                  <span style={{ fontSize: '13px', fontWeight: 700, color: '#FAF8F5' }}>
                    Sarcopenia Defense
                  </span>
                </div>
                <span style={{ fontSize: '24px', fontWeight: 800, color: '#29AC7A', fontFamily: 'var(--font-serif)' }}>
                  89%
                </span>
              </div>

              <h4 style={{ fontSize: '18px', color: '#FAF8F5', marginBottom: '8px', fontWeight: 700 }}>
                Lean Muscle Preservation
              </h4>
              <p style={{ fontSize: '13px', color: 'rgba(250, 248, 245, 0.65)', lineHeight: 1.5, marginBottom: '20px' }}>
                Standard caloric deficit drops muscle by 35–40%. Rebuild Up preserves skeletal muscle mass to prevent metabolic slowdown.
              </p>

              {/* Progress Bars */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'rgba(250, 248, 245, 0.75)' }}>
                    <span>Lean Muscle Retained</span>
                    <span style={{ fontWeight: 700, color: '#29AC7A' }}>89.2%</span>
                  </div>
                  <div className="stat-progress-bar">
                    <div className="stat-progress-fill" style={{ width: '89.2%' }} />
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'rgba(250, 248, 245, 0.75)' }}>
                    <span>Visceral Fat Reduction</span>
                    <span style={{ fontWeight: 700, color: '#5BE4AB' }}>-15.8% avg.</span>
                  </div>
                  <div className="stat-progress-bar">
                    <div className="stat-progress-fill" style={{ width: '74%', background: 'linear-gradient(90deg, #1B8C61, #29AC7A)' }} />
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'rgba(250, 248, 245, 0.75)' }}>
                    <span>Daily Protein Target (28g + 3.2g Leucine)</span>
                    <span style={{ fontWeight: 700, color: '#C6A767' }}>100% Hit</span>
                  </div>
                  <div className="stat-progress-bar">
                    <div className="stat-progress-fill" style={{ width: '100%', background: 'linear-gradient(90deg, #A88947, #D8BD83)' }} />
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Subcard: Local Care Team Locator */}
            <div className="bento-subcard">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(198, 167, 103, 0.15)', color: '#C6A767', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <BowlIcon size={18} />
                </div>
                <span style={{ fontSize: '13px', fontWeight: 700, color: '#FAF8F5' }}>
                  Live Geolocation Care Team
                </span>
              </div>

              <h4 style={{ fontSize: '18px', color: '#FAF8F5', marginBottom: '8px', fontWeight: 700 }}>
                Matched Doctor & Nurse to Your Door
              </h4>
              <p style={{ fontSize: '13px', color: 'rgba(250, 248, 245, 0.65)', lineHeight: 1.5, marginBottom: '16px' }}>
                Enter your delivery pincode to check instant clinical availability and cold-chain route radius.
              </p>

              <div style={{ display: 'flex', gap: '10px', marginBottom: '12px' }}>
                <input
                  type="text"
                  value={testPincode}
                  onChange={(e) => handlePincodeChange(e.target.value)}
                  placeholder="Enter 6-digit Pincode"
                  style={{
                    flex: 1,
                    background: 'rgba(255, 255, 255, 0.06)',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    borderRadius: '12px',
                    padding: '10px 14px',
                    color: '#FAF8F5',
                    fontSize: '14px',
                    outline: 'none',
                  }}
                />
                <Link
                  href={`/checkout?pincode=${testPincode}`}
                  className="btn-pill-cream"
                  style={{ padding: '10px 18px', fontSize: '13px' }}
                >
                  Verify →
                </Link>
              </div>

              <div style={{ fontSize: '12px', color: '#29AC7A', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span>✓</span>
                <span>{matchedCity}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
