'use client';

import React from 'react';

export function PressBar() {
  const outlets = [
    { name: 'THE LANCET', font: 'Georgia, serif', weight: 700, size: '20px' },
    { name: 'NEJM', font: 'Times New Roman, serif', weight: 700, size: '22px' },
    { name: 'Endocrine Society', font: 'sans-serif', weight: 600, size: '16px' },
    { name: 'Forbes Health', font: 'Georgia, serif', weight: 800, size: '20px' },
    { name: 'TechCrunch', font: 'sans-serif', weight: 800, size: '18px' },
    { name: 'Economic Times', font: 'Georgia, serif', weight: 700, size: '17px' },
  ];

  return (
    <section className="press-bar-section">
      <div className="container">
        <div className="press-bar-title">
          Clinically Governed · Backed by Evidence-Based Protocols
        </div>
        <div className="press-logos-row">
          {outlets.map((o, idx) => (
            <span
              key={idx}
              className="press-logo-text"
              style={{
                fontFamily: o.font,
                fontWeight: o.weight,
                fontSize: o.size,
              }}
            >
              {o.name}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
