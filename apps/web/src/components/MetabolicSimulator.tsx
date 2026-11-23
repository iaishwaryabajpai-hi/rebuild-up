'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ScrollReveal } from './useScrollAnimation';

export function MetabolicSimulator() {
  const [currentWeight, setCurrentWeight] = useState(94);
  const [targetWeight, setTargetWeight] = useState(78);
  const [heightCm, setHeightCm] = useState(175);

  const heightM = heightCm / 100;
  const currentBmi = (currentWeight / (heightM * heightM)).toFixed(1);
  const targetBmi = (targetWeight / (heightM * heightM)).toFixed(1);
  const weightToLose = Math.max(0, currentWeight - targetWeight);
  const estimatedWeeks = Math.max(4, Math.round(weightToLose / 1.1));

  // Calculations:
  // Rebuild Up preserves ~91% lean mass with protein + leucine + nurse guidance
  const muscleLossRebuildUp = (weightToLose * 0.09).toFixed(1);
  // Standard calorie restriction loses ~38% lean mass
  const muscleLossStandard = (weightToLose * 0.38).toFixed(1);
  const fatLossTotal = (weightToLose * 0.91).toFixed(1);

  return (
    <section className="dark-section" id="simulator" style={{ background: '#050D08', borderTop: '1px solid rgba(255, 255, 255, 0.06)' }}>
      <div className="container" style={{ position: 'relative', zIndex: 2 }}>
        <ScrollReveal>
          <div style={{ textAlign: 'center', maxWidth: '780px', margin: '0 auto 56px' }}>
            <div className="bento-badge">Cinematic Metabolic Engine</div>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(34px, 4.5vw, 56px)', color: '#FAF8F5', lineHeight: 1.15, marginBottom: '16px' }}>
              Simulate Your Metabolic Trajectory
            </h2>
            <p style={{ fontSize: '16px', color: 'rgba(250, 248, 245, 0.7)', lineHeight: 1.6 }}>
              Adjust your biometrics to see how doctor-governed GLP-1 therapy paired with 28g high-leucine clinical nutrition defends your lean skeletal muscle.
            </p>
          </div>
        </ScrollReveal>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '48px', alignItems: 'center' }} className="side-showcase-grid">
          
          {/* Controls Column */}
          <ScrollReveal delay={100}>
            <div style={{ background: 'rgba(14, 25, 18, 0.75)', border: '1px solid rgba(41, 172, 122, 0.25)', borderRadius: '24px', padding: '36px', boxShadow: '0 20px 50px rgba(0,0,0,0.5)' }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: '#29AC7A', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: '20px' }}>
                Interactive Patient Biometrics
              </div>

              {/* Slider 1: Current Weight */}
              <div style={{ marginBottom: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '8px' }}>
                  <label style={{ fontSize: '13.5px', color: '#FAF8F5', fontWeight: 600 }}>Current Weight</label>
                  <span style={{ fontSize: '20px', fontFamily: 'var(--font-serif)', color: '#29AC7A', fontWeight: 700 }}>
                    {currentWeight} <span style={{ fontSize: '13px', color: 'rgba(250,248,245,0.6)' }}>kg</span>
                  </span>
                </div>
                <input
                  type="range"
                  min="60"
                  max="160"
                  value={currentWeight}
                  onChange={(e) => setCurrentWeight(Number(e.target.value))}
                  style={{ width: '100%', accentColor: '#29AC7A', cursor: 'pointer' }}
                />
              </div>

              {/* Slider 2: Target Weight */}
              <div style={{ marginBottom: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '8px' }}>
                  <label style={{ fontSize: '13.5px', color: '#FAF8F5', fontWeight: 600 }}>Goal Target Weight</label>
                  <span style={{ fontSize: '20px', fontFamily: 'var(--font-serif)', color: '#C6A767', fontWeight: 700 }}>
                    {targetWeight} <span style={{ fontSize: '13px', color: 'rgba(250,248,245,0.6)' }}>kg</span>
                  </span>
                </div>
                <input
                  type="range"
                  min="50"
                  max={Math.max(55, currentWeight - 2)}
                  value={targetWeight}
                  onChange={(e) => setTargetWeight(Number(e.target.value))}
                  style={{ width: '100%', accentColor: '#C6A767', cursor: 'pointer' }}
                />
              </div>

              {/* Slider 3: Height */}
              <div style={{ marginBottom: '28px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '8px' }}>
                  <label style={{ fontSize: '13.5px', color: '#FAF8F5', fontWeight: 600 }}>Height</label>
                  <span style={{ fontSize: '18px', fontFamily: 'var(--font-serif)', color: '#FAF8F5', fontWeight: 700 }}>
                    {heightCm} <span style={{ fontSize: '13px', color: 'rgba(250,248,245,0.6)' }}>cm</span>
                  </span>
                </div>
                <input
                  type="range"
                  min="145"
                  max="205"
                  value={heightCm}
                  onChange={(e) => setHeightCm(Number(e.target.value))}
                  style={{ width: '100%', accentColor: '#FAF8F5', cursor: 'pointer' }}
                />
              </div>

              {/* Current BMI Card */}
              <div style={{ background: 'rgba(0,0,0,0.35)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', padding: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: '11px', color: 'rgba(250,248,245,0.6)', textTransform: 'uppercase' }}>Current BMI</div>
                  <div style={{ fontSize: '22px', fontWeight: 700, color: '#FAF8F5' }}>{currentBmi} <span style={{ fontSize: '12px', fontWeight: 400 }}>kg/m²</span></div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '11px', color: 'rgba(250,248,245,0.6)', textTransform: 'uppercase' }}>Target BMI</div>
                  <div style={{ fontSize: '22px', fontWeight: 700, color: '#29AC7A' }}>{targetBmi} <span style={{ fontSize: '12px', fontWeight: 400 }}>kg/m²</span></div>
                </div>
              </div>
            </div>
          </ScrollReveal>

          {/* Dynamic Projection Graph & Clinical Metric Card */}
          <ScrollReveal delay={200}>
            <div style={{ background: 'linear-gradient(165deg, rgba(20, 42, 30, 0.85), rgba(7, 18, 12, 0.95))', border: '1px solid rgba(41, 172, 122, 0.4)', borderRadius: '28px', padding: '40px', boxShadow: '0 24px 60px rgba(0, 0, 0, 0.6)' }}>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px', marginBottom: '24px' }}>
                <div>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#29AC7A', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                    CLINICAL PROJECTION
                  </div>
                  <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '28px', color: '#FAF8F5', marginTop: '4px' }}>
                    -{weightToLose} kg in ~{estimatedWeeks} Weeks
                  </h3>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <span style={{ fontSize: '11.5px', background: 'rgba(41, 172, 122, 0.2)', color: '#29AC7A', padding: '6px 14px', borderRadius: '16px', fontWeight: 700, border: '1px solid rgba(41, 172, 122, 0.4)' }}>
                    Preserving ~{fatLossTotal} kg Pure Fat Loss
                  </span>
                </div>
              </div>

              {/* Dynamic SVG Comparison Graph */}
              <div style={{ background: 'rgba(0,0,0,0.45)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '18px', padding: '24px', marginBottom: '28px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <span style={{ fontSize: '12px', color: '#29AC7A', fontWeight: 700 }}>
                    ● Rebuild Up Muscle Defense (91% Retained)
                  </span>
                  <span style={{ fontSize: '12px', color: '#F87171', fontWeight: 600 }}>
                    --- Unguided Crash Diets (38% Muscle Lost)
                  </span>
                </div>

                {/* SVG Curves */}
                <svg width="100%" height="110" viewBox="0 0 400 110" fill="none">
                  {/* Grid lines */}
                  <line x1="0" y1="20" x2="400" y2="20" stroke="rgba(255,255,255,0.06)" />
                  <line x1="0" y1="60" x2="400" y2="60" stroke="rgba(255,255,255,0.06)" />
                  <line x1="0" y1="100" x2="400" y2="100" stroke="rgba(255,255,255,0.06)" />

                  {/* Rebuild Up Lean Mass Curve (Holds high at top) */}
                  <path
                    d={`M 20 25 Q 200 ${25 + Number(muscleLossRebuildUp) * 1.8}, 380 ${25 + Number(muscleLossRebuildUp) * 2.2}`}
                    stroke="#29AC7A"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />

                  {/* Unguided Crash Diet Lean Mass Curve (Drops down drastically) */}
                  <path
                    d={`M 20 25 Q 200 ${25 + Number(muscleLossStandard) * 2.5}, 380 ${25 + Number(muscleLossStandard) * 3.8}`}
                    stroke="#F87171"
                    strokeWidth="2.5"
                    strokeDasharray="5 5"
                    strokeLinecap="round"
                  />

                  {/* Fat Loss Curve (Descending smoothly) */}
                  <path
                    d="M 20 30 Q 200 70, 380 98"
                    stroke="#C6A767"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </svg>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'rgba(250,248,245,0.5)', marginTop: '8px' }}>
                  <span>Week 0 (Baseline)</span>
                  <span>Week {Math.round(estimatedWeeks / 2)} (Peak Fat Oxidation)</span>
                  <span>Week {estimatedWeeks} (Exit Ramp & Maintenance)</span>
                </div>
              </div>

              {/* Side by side comparison stats */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '28px' }}>
                <div style={{ background: 'rgba(41, 172, 122, 0.1)', border: '1px solid rgba(41, 172, 122, 0.3)', borderRadius: '14px', padding: '16px' }}>
                  <div style={{ fontSize: '11px', color: '#29AC7A', fontWeight: 700, textTransform: 'uppercase' }}>
                    Rebuild Up Protocol
                  </div>
                  <div style={{ fontSize: '20px', fontWeight: 700, color: '#FAF8F5', marginTop: '4px' }}>
                    Only {muscleLossRebuildUp} kg Muscle Lost
                  </div>
                  <div style={{ fontSize: '12px', color: 'rgba(250,248,245,0.65)', marginTop: '2px' }}>
                    91% Lean Mass Protected by 3.2g Leucine
                  </div>
                </div>

                <div style={{ background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.25)', borderRadius: '14px', padding: '16px' }}>
                  <div style={{ fontSize: '11px', color: '#F87171', fontWeight: 700, textTransform: 'uppercase' }}>
                    Standard GLP-1 Alone
                  </div>
                  <div style={{ fontSize: '20px', fontWeight: 700, color: '#FAF8F5', marginTop: '4px' }}>
                    {muscleLossStandard} kg Muscle Lost
                  </div>
                  <div style={{ fontSize: '12px', color: 'rgba(250,248,245,0.65)', marginTop: '2px' }}>
                    Sarcopenia & 350 kcal/day drop in BMR
                  </div>
                </div>
              </div>

              <Link
                href={`/checkout?weight=${currentWeight}&target=${targetWeight}&height=${heightCm}`}
                className="btn-plan-select highlight"
                style={{ width: '100%', textAlign: 'center', padding: '16px', fontSize: '15px', fontWeight: 700 }}
              >
                Lock In This Clinical Trajectory →
              </Link>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
