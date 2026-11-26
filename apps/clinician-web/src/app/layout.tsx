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
        <ClinicianAuthProvider>
          <ClinicianShell>{children}</ClinicianShell>
        </ClinicianAuthProvider>
      </body>
    </html>
  );
}
