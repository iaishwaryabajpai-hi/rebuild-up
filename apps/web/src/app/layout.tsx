import './globals.css';
import type { Metadata } from 'next';
import fs from 'fs';
import path from 'path';
import { DarkFooter } from '../components/DarkFooter';
import { FloatingDock } from '../components/FloatingDock';

export const metadata: Metadata = {
  title: 'REBUILD UP® — Medical-Grade Sustainable Weight Loss | Clinician-Led GLP-1 Care',
  description:
    'A complete, at-home ecosystem to lose fat, keep muscle, and stay consistent. Doctor-prescribed GLP-1 therapy, 30-day tailored clinical nutrition, and registered nurse home onboarding.',
  keywords: [
    'Rebuild Up',
    'GLP-1 therapy',
    'Metabolic health',
    'Sustainable weight loss',
    'Clinical nutrition',
    'Protein',
    'Registered nurse home visits',
    'Doctor supervised weight loss',
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Read globals.css to embed critical styling directly in <head>
  // This guarantees 100% styling even if static chunks are cached or misrouted.
  let inlineCss = '';
  try {
    const candidatePaths = [
      path.join(process.cwd(), 'src/app/globals.css'),
      path.join(process.cwd(), 'apps/web/src/app/globals.css'),
      path.join(process.cwd(), 'rebuild-up/apps/web/src/app/globals.css'),
      path.resolve(__dirname, 'globals.css'),
      path.resolve(__dirname, '../../src/app/globals.css'),
      '/Users/aishwarya/Downloads/Rebuild Up/rebuild-up/apps/web/src/app/globals.css',
    ];
    for (const p of candidatePaths) {
      if (fs.existsSync(p)) {
        inlineCss = fs.readFileSync(p, 'utf8');
        break;
      }
    }
  } catch (err) {
    // fallback
  }

  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/images/brand-logo.jpg" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400;1,500;1,600;1,700&family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <script id="razorpay-checkout-js" src="https://checkout.razorpay.com/v1/checkout.js" async></script>
        {inlineCss && (
          <style
            id="rebuildup-critical-css"
            dangerouslySetInnerHTML={{ __html: inlineCss }}
          />
        )}
      </head>
      <body>
        <main>{children}</main>
        <DarkFooter />
        <FloatingDock />
      </body>
    </html>
  );
}