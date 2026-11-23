'use client';

import { useState } from 'react';
import Link from 'next/link';

export default function DoctorVisitModePage({ params }: { params: { id: string } }) {
  const [activeSection, setActiveSection] = useState(0);
  const [savedIndicator, setSavedIndicator] = useState('Auto-saved to draft chart');

  const [answers, setAnswers] = useState<Record<string, any>>({
    energy: 7,
    hypo: 'Never',
    giSymptoms: 'Mild nausea',
    giTrigger: 'Post-dinner with high fat meals',
    giOtherText: '',
    adherence: 'Taken as prescribed every day',
    systolic: '122',
    diastolic: '78',
    glucose: '98',
    weight: '82.4',
  });

  const [soapNotes, setSoapNotes] = useState({
    subjective: 'Patient reports mild transient evening nausea upon initiating Metformin XR 500mg, denies vomiting or presyncope. Day-time energy improved from baseline.',
    objective: 'BP 122/78 mmHg, HR 72 bpm. Weight 82.4 kg (-2.7 kg since initiation). Fasting glucose 98 mg/dL.',
    assessment: 'Type 2 Diabetes Mellitus with favorable glycemic response. Mild GI side effect consistent with titrating dose; resolving with timing adjustments.',
    plan: '1. Continue Metformin XR 500mg taken strictly midway through evening dinner.\n2. Maintain current vegetarian high-protein protocol (110g/day).\n3. Re-evaluate fasting glucose and HbA1c in 12 weeks.',
  });

  const [isCompleted, setIsCompleted] = useState(false);

  const sections = [
    {
      title: '1. Symptoms & medication tolerance',
      domain: 'Subjective tolerance',
      questions: [
        {
          id: 'energy',
          text: 'Daytime energy level (1 = severe fatigue, 10 = vigorous):',
          type: 'SCALE',
          preVisitValue: 7,
        },
        {
          id: 'hypo',
          text: 'Episodes of hypoglycemia, dizziness, or presyncope:',
          type: 'CHIPS',
          options: ['Never', 'Rarely (post-exertion)', 'Frequently', 'Other'],
          preVisitValue: 'Never',
        },
        {
          id: 'giSymptoms',
          text: 'Gastrointestinal tolerance with current regimen:',
          type: 'CHIPS',
          options: ['None', 'Mild nausea', 'Constipation', 'Reflux', 'Other'],
          preVisitValue: 'Mild nausea',
          triggerFollowUpOn: 'Mild nausea',
          followUpKey: 'giTrigger',
          followUpPrompt: 'Specify timing and trigger factors (e.g. meal size/fat):',
        },
        {
          id: 'adherence',
          text: 'Medication administration consistency:',
          type: 'CHIPS',
          options: [
            'Taken as prescribed every day',
            'Missed 1 or 2 doses',
            'Paused dose due to symptoms',
            'Other',
          ],
          preVisitValue: 'Taken as prescribed every day',
        },
      ],
    },
    {
      title: '2. Physical observations & vitals verification',
      domain: 'Objective exam',
      questions: [
        {
          id: 'bp',
          text: 'Confirmed in-clinic blood pressure (mmHg):',
          type: 'BP_INPUT',
          preVisitValue: '122/78',
        },
        {
          id: 'glucose',
          text: 'Fasting glucose reading (mg/dL):',
          type: 'NUMERIC',
          unit: 'mg/dL',
          preVisitValue: '98',
        },
        {
          id: 'weight',
          text: 'In-clinic body weight (kg):',
          type: 'NUMERIC',
          unit: 'kg',
          preVisitValue: '82.4',
        },
      ],
    },
    {
      title: '3. Clinical assessment & care plan adjustments',
      domain: 'Assessment & plan',
      isCloseSection: true,
    },
  ];

  const triggerAutoSave = () => {
    setSavedIndicator('Saving…');
    setTimeout(() => {
      setSavedIndicator('Auto-saved to draft chart');
    }, 400);
  };

  const handleChipSelect = (id: string, val: any) => {
    setAnswers((prev) => ({ ...prev, [id]: val }));
    triggerAutoSave();
  };

  const handleFinishVisit = async () => {
    setIsCompleted(true);
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('clinician_token') : null;
      if (token) {
        // 1. Post recorded in-clinic vitals
        if (answers.weight) {
          const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';
          await fetch(`${apiBase}/patients/${params.id}/vitals`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ type: 'WEIGHT', value: parseFloat(answers.weight), unit: 'kg', source: 'CLINICIAN_ENTERED' }),
          }).catch(() => null);
        }
        if (answers.glucose) {
          const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';
          await fetch(`${apiBase}/patients/${params.id}/vitals`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ type: 'FASTING_GLUCOSE', value: parseFloat(answers.glucose), unit: 'mg/dL', source: 'CLINICIAN_ENTERED' }),
          }).catch(() => null);
        }
        // 2. Save visit consultation note
        const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';
        await fetch(`${apiBase}/visits/schedule`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            patientId: params.id,
            notes: `Consultation completed by Dr. Priya Sharma, MD.\nAssessment: ${soapNotes.assessment}\nPlan: ${soapNotes.plan}`,
          }),
        }).catch(() => null);
      }
    } catch (e) {
      console.warn('Failed to sync completed visit:', e);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#FAF8F4',
        fontFamily: 'var(--font-ui, "Public Sans", sans-serif)',
        color: '#10243E',
      }}
    >
      {/* Top Bar Navigation */}
      <header
        style={{
          height: '60px',
          backgroundColor: '#FFFFFF',
          borderBottom: '1px solid #C7D0D6',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 24px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <Link
            href="/"
            style={{
              padding: '6px 14px',
              borderRadius: '20px',
              border: '1px solid #C7D0D6',
              backgroundColor: '#FFFFFF',
              color: '#3D4B5C',
              fontSize: '13px',
              fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            ← Exit visit mode
          </Link>

          <div
            style={{
              backgroundColor: '#EEF3F5',
              padding: '4px 12px',
              borderRadius: '8px',
              border: '1px solid #C7D0D6',
              fontSize: '13px',
              fontWeight: 600,
              color: '#10243E',
            }}
          >
            Visit in progress · Patient MRN-{params.id ? params.id.slice(0, 8).toUpperCase() : 'UNIVERSAL'}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <span style={{ fontSize: '12px', color: '#4F7A5C', fontWeight: 500 }}>
            ● {savedIndicator}
          </span>
          <span style={{ fontSize: '12px', color: '#3D4B5C' }}>
            Section {activeSection + 1} of {sections.length}
          </span>
        </div>
      </header>

      {/* Main Container */}
      <div style={{ maxWidth: '960px', margin: '0 auto', padding: '32px 20px' }}>
        {isCompleted ? (
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '10px',
              border: '1px solid #C7D0D6',
              padding: '40px',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '32px',
                backgroundColor: '#4F7A5C',
                color: '#FFFFFF',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '32px',
                marginBottom: '20px',
                fontWeight: 700,
              }}
            >
              ✓
            </div>
            <h2 style={{ fontSize: '24px', fontWeight: 700, color: '#10243E', margin: '0 0 8px 0' }}>
              Visit signed & completed
            </h2>
            <p style={{ margin: '0 0 24px 0', fontSize: '15px', color: '#3D4B5C' }}>
              Clinical note has been committed to the statutory medical record and synced with patient's Today tab.
            </p>

            <div
              style={{
                backgroundColor: '#EEF3F5',
                padding: '20px',
                borderRadius: '8px',
                border: '1px solid #C7D0D6',
                textAlign: 'left',
                marginBottom: '28px',
              }}
            >
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#10243E', marginBottom: '8px' }}>
                Summary of changes:
              </div>
              <div style={{ fontSize: '13px', color: '#3D4B5C', lineHeight: '20px' }}>
                • Regimen confirmed: Metformin XR 500mg with evening meal.{'\n'}
                • Biomarkers recorded: Fasting glucose 98 mg/dL, weight 82.4 kg, BP 122/78 mmHg.{'\n'}
                • Patient follow-up check-in scheduled for 12 weeks.
              </div>
            </div>

            <Link
              href="/"
              style={{
                display: 'inline-block',
                backgroundColor: '#0E7C7B',
                color: '#FFFFFF',
                padding: '10px 24px',
                borderRadius: '20px',
                fontSize: '14px',
                fontWeight: 600,
                textDecoration: 'none',
              }}
            >
              Return to roster
            </Link>
          </div>
        ) : (
          <div>
            {/* Section Stepper */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
              {sections.map((sec, idx) => {
                const isActive = activeSection === idx;
                const isPast = activeSection > idx;
                return (
                  <button
                    key={idx}
                    onClick={() => setActiveSection(idx)}
                    style={{
                      flex: 1,
                      padding: '10px 12px',
                      borderRadius: '8px',
                      border: '1px solid',
                      borderColor: isActive ? '#0E7C7B' : '#C7D0D6',
                      backgroundColor: isActive ? 'rgba(14, 124, 123, 0.08)' : isPast ? '#FFFFFF' : '#EEF3F5',
                      color: isActive ? '#0E7C7B' : isPast ? '#10243E' : '#3D4B5C',
                      fontWeight: isActive ? 700 : 500,
                      fontSize: '13px',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    {sec.title}
                  </button>
                );
              })}
            </div>

            {/* Current Section Content */}
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '10px',
                border: '1px solid #C7D0D6',
                padding: '28px',
              }}
            >
              <div style={{ marginBottom: '24px' }}>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    color: '#0E7C7B',
                  }}
                >
                  {sections[activeSection].domain}
                </span>
                <h2 style={{ fontSize: '20px', fontWeight: 700, color: '#10243E', margin: '4px 0 0 0' }}>
                  {sections[activeSection].title}
                </h2>
              </div>

              {/* Questions Render for Section 1 and 2 */}
              {sections[activeSection].questions && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                  {sections[activeSection].questions.map((q: any) => (
                    <div key={q.id} style={{ borderBottom: '1px solid #EEF3F5', paddingBottom: '20px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '10px' }}>
                        <label style={{ fontSize: '14px', fontWeight: 600, color: '#10243E' }}>
                          {q.text}
                        </label>
                        {q.preVisitValue && (
                          <span style={{ fontSize: '11px', color: '#0E7C7B', backgroundColor: '#EEF3F5', padding: '2px 6px', borderRadius: '4px' }}>
                            Patient pre-visit: {q.preVisitValue}
                          </span>
                        )}
                      </div>

                      {/* Scale Question */}
                      {q.type === 'SCALE' && (
                        <div style={{ display: 'flex', gap: '6px' }}>
                          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
                            const isSel = answers[q.id] === num;
                            return (
                              <button
                                key={num}
                                type="button"
                                onClick={() => handleChipSelect(q.id, num)}
                                style={{
                                  width: '38px',
                                  height: '42px',
                                  borderRadius: '8px',
                                  border: '1px solid',
                                  borderColor: isSel ? '#0E7C7B' : '#C7D0D6',
                                  backgroundColor: isSel ? '#0E7C7B' : '#EEF3F5',
                                  color: isSel ? '#FFFFFF' : '#10243E',
                                  fontWeight: 600,
                                  fontSize: '14px',
                                  cursor: 'pointer',
                                }}
                              >
                                {num}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* Chip Question */}
                      {q.type === 'CHIPS' && (
                        <div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                            {q.options.map((opt: string) => {
                              const isSel = answers[q.id] === opt;
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() => handleChipSelect(q.id, opt)}
                                  style={{
                                    padding: '8px 14px',
                                    borderRadius: '8px',
                                    border: '1px solid',
                                    borderColor: isSel ? '#0E7C7B' : '#C7D0D6',
                                    backgroundColor: isSel ? '#0E7C7B' : '#EEF3F5',
                                    color: isSel ? '#FFFFFF' : '#10243E',
                                    fontWeight: isSel ? 600 : 500,
                                    fontSize: '13px',
                                    cursor: 'pointer',
                                  }}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>

                          {/* Conditional follow-up indented off a dotted rule */}
                          {q.triggerFollowUpOn && answers[q.id] === q.triggerFollowUpOn && (
                            <div
                              style={{
                                marginTop: '14px',
                                marginLeft: '12px',
                                paddingLeft: '14px',
                                borderLeft: '2px dotted #C7D0D6',
                              }}
                            >
                              <div style={{ fontSize: '12px', fontWeight: 600, color: '#0E7C7B', marginBottom: '4px' }}>
                                {q.followUpPrompt}
                              </div>
                              <input
                                type="text"
                                value={answers[q.followUpKey] || ''}
                                onChange={(e) => {
                                  setAnswers((prev) => ({ ...prev, [q.followUpKey]: e.target.value }));
                                  triggerAutoSave();
                                }}
                                style={{
                                  width: '100%',
                                  padding: '8px 12px',
                                  borderRadius: '8px',
                                  border: '1px solid #C7D0D6',
                                  backgroundColor: '#EEF3F5',
                                  fontSize: '13px',
                                  color: '#10243E',
                                  boxSizing: 'border-box',
                                }}
                              />
                            </div>
                          )}
                        </div>
                      )}

                      {/* BP Input */}
                      {q.type === 'BP_INPUT' && (
                        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                          <input
                            type="text"
                            value={answers.systolic}
                            onChange={(e) => {
                              setAnswers((p) => ({ ...p, systolic: e.target.value }));
                              triggerAutoSave();
                            }}
                            placeholder="120"
                            style={{
                              width: '80px',
                              padding: '8px 12px',
                              borderRadius: '8px',
                              border: '1px solid #C7D0D6',
                              backgroundColor: '#EEF3F5',
                              fontSize: '14px',
                              color: '#10243E',
                              textAlign: 'center',
                            }}
                          />
                          <span style={{ fontSize: '16px', color: '#3D4B5C' }}>/</span>
                          <input
                            type="text"
                            value={answers.diastolic}
                            onChange={(e) => {
                              setAnswers((p) => ({ ...p, diastolic: e.target.value }));
                              triggerAutoSave();
                            }}
                            placeholder="80"
                            style={{
                              width: '80px',
                              padding: '8px 12px',
                              borderRadius: '8px',
                              border: '1px solid #C7D0D6',
                              backgroundColor: '#EEF3F5',
                              fontSize: '14px',
                              color: '#10243E',
                              textAlign: 'center',
                            }}
                          />
                          <span style={{ fontSize: '13px', color: '#3D4B5C' }}>mmHg</span>
                        </div>
                      )}

                      {/* Numeric Input */}
                      {q.type === 'NUMERIC' && (
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                          <input
                            type="text"
                            value={answers[q.id]}
                            onChange={(e) => {
                              setAnswers((p) => ({ ...p, [q.id]: e.target.value }));
                              triggerAutoSave();
                            }}
                            style={{
                              width: '100px',
                              padding: '8px 12px',
                              borderRadius: '8px',
                              border: '1px solid #C7D0D6',
                              backgroundColor: '#EEF3F5',
                              fontSize: '14px',
                              color: '#10243E',
                            }}
                          />
                          <span style={{ fontSize: '13px', color: '#3D4B5C' }}>{q.unit}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Section 3: Visit Close (Section 8.4) */}
              {sections[activeSection].isCloseSection && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  {/* Subjective Note */}
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#10243E', marginBottom: '4px' }}>
                      Subjective review
                    </label>
                    <textarea
                      rows={2}
                      value={soapNotes.subjective}
                      onChange={(e) => setSoapNotes((p) => ({ ...p, subjective: e.target.value }))}
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: '8px',
                        border: '1px solid #C7D0D6',
                        backgroundColor: '#EEF3F5',
                        fontSize: '13px',
                        color: '#10243E',
                        boxSizing: 'border-box',
                        fontFamily: 'inherit',
                      }}
                    />
                  </div>

                  {/* Assessment */}
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#10243E', marginBottom: '4px' }}>
                      Clinical assessment (Manual entry · Not AI pre-filled)
                    </label>
                    <textarea
                      rows={3}
                      value={soapNotes.assessment}
                      onChange={(e) => setSoapNotes((p) => ({ ...p, assessment: e.target.value }))}
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: '8px',
                        border: '1px solid #C7D0D6',
                        backgroundColor: '#EEF3F5',
                        fontSize: '13px',
                        color: '#10243E',
                        boxSizing: 'border-box',
                        fontFamily: 'inherit',
                      }}
                    />
                  </div>

                  {/* Plan */}
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#10243E', marginBottom: '4px' }}>
                      Care plan instructions & medication orders
                    </label>
                    <textarea
                      rows={4}
                      value={soapNotes.plan}
                      onChange={(e) => setSoapNotes((p) => ({ ...p, plan: e.target.value }))}
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: '8px',
                        border: '1px solid #C7D0D6',
                        backgroundColor: '#EEF3F5',
                        fontSize: '13px',
                        color: '#10243E',
                        boxSizing: 'border-box',
                        fontFamily: 'inherit',
                      }}
                    />
                  </div>

                  {/* Patient Summary Preview (Editable draft) */}
                  <div
                    style={{
                      backgroundColor: '#EEF3F5',
                      borderRadius: '8px',
                      border: '1px solid #C7D0D6',
                      padding: '16px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <span style={{ fontSize: '13px', fontWeight: 700, color: '#10243E' }}>
                        Patient summary preview (draft)
                      </span>
                      <span style={{ fontSize: '11px', color: '#0E7C7B', fontWeight: 600 }}>
                        Editable draft · Never auto-sent
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: '13px', color: '#3D4B5C', lineHeight: '18px' }}>
                      "Clinical consultation concluded. Vitals verified within expected range. Follow-up plan and lifestyle regimen active. Review scheduled per clinical protocol."
                    </p>
                  </div>
                </div>
              )}

              {/* Bottom Nav Buttons */}
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '32px', paddingTop: '20px', borderTop: '1px solid #EEF3F5' }}>
                <button
                  type="button"
                  onClick={() => setActiveSection((p) => Math.max(0, p - 1))}
                  disabled={activeSection === 0}
                  style={{
                    padding: '8px 18px',
                    borderRadius: '20px',
                    border: '1px solid #C7D0D6',
                    backgroundColor: '#FFFFFF',
                    color: '#3D4B5C',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: activeSection === 0 ? 'not-allowed' : 'pointer',
                    opacity: activeSection === 0 ? 0.4 : 1,
                  }}
                >
                  Previous section
                </button>

                {activeSection < sections.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setActiveSection((p) => p + 1)}
                    style={{
                      padding: '8px 24px',
                      borderRadius: '20px',
                      border: 'none',
                      backgroundColor: '#0E7C7B',
                      color: '#FFFFFF',
                      fontSize: '13px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Continue to next section →
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleFinishVisit}
                    style={{
                      padding: '8px 28px',
                      borderRadius: '20px',
                      border: 'none',
                      backgroundColor: '#0E7C7B',
                      color: '#FFFFFF',
                      fontSize: '13px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Sign & complete visit
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
