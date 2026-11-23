import './globals.css';
import type { Metadata } from 'next';
import { ClinicianAuthProvider } from '../context/ClinicianAuthContext';
import { ClinicianShell } from '../components/ClinicianShell';

export const metadata: Metadata = {
  title: 'Rebuild Up Practitioner™ | Clinician Workspace',
  description: 'Evidence-based metabolic disease care management and doctor visit console',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <div id="rebuildup-cross-nav">
          <a href="http://localhost:3002" className="ru-nav-brand">
            <svg width="24" height="24" viewBox="0 0 54 54" fill="none" style={{ verticalAlign: 'middle' }}>
              <g transform="translate(2, 2)">
                <path d="M24 38L32 46L26 48L18 42Z" fill="#3F6B34" opacity={0.85} />
                <path d="M12 34L20 40L14 42L8 37Z" fill="#5B6960" opacity={0.75} />
                <path d="M30 26L42 38L34 42L24 32Z" fill="#3F6B34" />
                <path d="M16 22L28 32L22 36L12 28Z" fill="#3F6B34" opacity={0.9} />
                <path d="M26 12L34 26L28 30L22 18Z" fill="#27521E" />
                <path d="M32 4L38 18L32 20L28 10Z" fill="#326B00" />
                <path d="M38 10L46 22L40 25L34 16Z" fill="#3F6B34" />
                <path d="M34 26L44 32L38 36L30 30Z" fill="#326B00" opacity={0.95} />
                <path d="M42 34L48 40L44 42L36 38Z" fill="#3F6B34" opacity={0.8} />
              </g>
            </svg>
            <span>Rebuild Up™</span>
            <span className="ru-nav-mark">SUITE</span>
          </a>
          <div className="ru-nav-links">
            <a href="http://localhost:3030" className="ru-nav-link" target="_blank" title="Care Operations Hub">⚡ Ops (:3030)</a>
            <a href="http://localhost:3100" className="ru-nav-link" target="_blank" title="FHIR Clinical EHR">🏥 Clinical (:3100)</a>
            <a href="http://localhost:3001" className="ru-nav-link" target="_blank" title="Executive Command Console">🛡️ Command (:3001)</a>
            <a href="http://localhost:3002" className="ru-nav-link active" title="Clinician Workspace">🩺 Practitioner (:3002)</a>
            <a href="http://localhost:8081" className="ru-nav-link" target="_blank" title="Patient Mobile Portal">📱 Care (:8081)</a>
            <a href="http://localhost:3200" className="ru-nav-link" target="_blank" title="Patient Digital Intake">📋 Intake (:3200)</a>
            <a href="http://localhost:3300" className="ru-nav-link" target="_blank" title="EHR Aggregation & Records">📑 Records (:3300)</a>
            <a href="http://localhost:7233" className="ru-nav-link" target="_blank" title="Temporal Workflow Engine">⚙️ Engine (:7233)</a>
          </div>
          <div className="ru-nav-status">
            <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#B7EAA5', display: 'inline-block' }}></span>
            <span>Practitioner Mesh Online</span>
          </div>
        </div>
        <ClinicianAuthProvider>
          <ClinicianShell>{children}</ClinicianShell>
        </ClinicianAuthProvider>
      </body>
    </html>
  );
}
