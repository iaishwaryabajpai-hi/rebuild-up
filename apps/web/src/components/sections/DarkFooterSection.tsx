'use client';

import React from 'react';
import Link from 'next/link';
import { BrandGlyph } from '../BrandIcons';

export function DarkFooterSection() {
  return (
    <footer
      className="relative bg-gradient-to-b from-transparent via-[#03150D]/90 to-[#020D08] text-white/70 border-t border-white/[0.08] pt-16 pb-28 px-6 sm:px-10 lg:px-12 font-sans"
      role="contentinfo"
    >
      <div className="max-w-[1200px] mx-auto">
        
        {/* Top Grid: Brand & Nav Links */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/10">
          
          {/* Brand Info (4 cols) */}
          <div className="md:col-span-4">
            <Link
              href="/"
              className="inline-flex items-center gap-3 text-white mb-4 focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
              aria-label="REBUILD UP Home"
            >
              <BrandGlyph size={24} color="#FFFFFF" />
              <span className="font-sans font-bold text-lg tracking-[0.16em] uppercase">
                REBUILD UP®
              </span>
            </Link>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed max-w-sm mb-4">
              Doctor-led GLP-1 access, InBody 260S tracking, and a muscle-preservation system built for the women PCOS left undiagnosed and time-poor professionals.
            </p>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-[11px] text-[var(--accent-soft)]">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] animate-pulse" />
              <span>Delhi-NCR Central Hub · Systems Active</span>
            </div>
          </div>

          {/* Navigation Columns (8 cols) */}
          <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-6 text-xs">
            
            {/* Col 1: Care Programs */}
            <div>
              <h4 className="font-semibold text-white uppercase tracking-wider text-[11px] mb-3">
                Care Programs
              </h4>
              <ul className="space-y-2 text-[var(--text-secondary)]">
                <li><Link href="/checkout?plan=core" className="hover:text-white transition-colors">Core Protocol (₹11,499)</Link></li>
                <li><Link href="/checkout?plan=premium" className="hover:text-white transition-colors">Premium Protocol (₹15,999)</Link></li>
                <li><Link href="/checkout?plan=max" className="hover:text-white transition-colors">Max Protocol (Mounjaro)</Link></li>
                <li><Link href="/program#tracking" className="hover:text-white transition-colors">InBody 260S Tracking</Link></li>
              </ul>
            </div>

            {/* Col 2: Science & Evidence */}
            <div>
              <h4 className="font-semibold text-white uppercase tracking-wider text-[11px] mb-3">
                Clinical Evidence
              </h4>
              <ul className="space-y-2 text-[var(--text-secondary)]">
                <li><Link href="/science" className="hover:text-white transition-colors">Mechanism of Action</Link></li>
                <li><Link href="/science#trials" className="hover:text-white transition-colors">STEP-1 Trial Data</Link></li>
                <li><Link href="/science#muscle" className="hover:text-white transition-colors">Lean Mass Defense</Link></li>
                <li><Link href="/science#cold-chain" className="hover:text-white transition-colors">Cold-Chain Standard</Link></li>
              </ul>
            </div>

            {/* Col 3: Medical Governance */}
            <div>
              <h4 className="font-semibold text-white uppercase tracking-wider text-[11px] mb-3">
                Governance
              </h4>
              <ul className="space-y-2 text-[var(--text-secondary)]">
                <li><Link href="/governance/telemed" className="hover:text-white transition-colors">NMC Telemed 2020</Link></li>
                <li><Link href="/governance/doctors" className="hover:text-white transition-colors">Doctor Verification</Link></li>
                <li><Link href="/governance/pharmacy" className="hover:text-white transition-colors">Licensed Pharmacies</Link></li>
                <li><Link href="/governance/refund" className="hover:text-white transition-colors">100% Refund Policy</Link></li>
              </ul>
            </div>

            {/* Col 4: Patient Support */}
            <div>
              <h4 className="font-semibold text-white uppercase tracking-wider text-[11px] mb-3">
                Patient Support
              </h4>
              <ul className="space-y-2 text-[var(--text-secondary)]">
                <li><Link href="/login" className="hover:text-[#9EC490] transition-colors text-white font-medium">Member & Google Login ↗</Link></li>
                <li><Link href="/checkout" className="hover:text-white transition-colors">Medical Intake</Link></li>
                <li><Link href="/faq" className="hover:text-white transition-colors">Clinical FAQ</Link></li>
                <li><Link href="/contact" className="hover:text-white transition-colors">Care Concierge</Link></li>
                <li><Link href="/privacy" className="hover:text-white transition-colors">Patient Privacy</Link></li>
              </ul>
            </div>

          </div>

        </div>

        {/* Middle: Mandatory Statutory & Regulatory Notice (PRD v4.0 Non-Negotiable) */}
        <div className="py-8 border-b border-white/10 text-[11px] text-white/50 leading-relaxed space-y-3">
          <p>
            <strong className="text-white/80">SCHEDULE H STATUTORY WARNING: </strong>
            GLP-1 receptor agonist medications (Semaglutide / Tirzepatide) are prescription drugs regulated under Schedule H of the Indian Drugs and Cosmetics Rules, 1945. They are dispensed exclusively by licensed retail pharmacies against a valid, digitally signed electronic prescription issued by an NMC/State Medical Council-registered medical practitioner following clinical evaluation. Payment authorization is captured only upon physician approval. If clinically unsuitable, 100% of the authorization hold is released immediately.
          </p>
          <p>
            <strong className="text-white/80">TELEMEDICINE & DIETARY COMPLIANCE: </strong>
            Telemedicine consultations strictly follow the National Medical Commission (NMC) Telemedicine Practice Guidelines (2020). The Complete Nutrition food product is manufactured in an FSSAI-licensed facility. Dietary supplements are intended for nutritional support and lean body mass defense and do not claim to diagnose, treat, cure, or prevent any medical condition.
          </p>
        </div>

        {/* Bottom Bar: Copyright & Corporate Registry */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/40">
          <div>
            © {new Date().getFullYear()} REBUILD UP HEALTH TECHNOLOGIES PVT. LTD. All rights reserved.
          </div>
          <div className="flex flex-wrap items-center gap-4 text-[11px]">
            <Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link>
            <span>·</span>
            <Link href="/terms" className="hover:text-white transition-colors">Terms of Care</Link>
            <span>·</span>
            <Link href="/consent" className="hover:text-white transition-colors">Informed Consent</Link>
            <span>·</span>
            <Link href="/grievance" className="hover:text-white transition-colors">Grievance Officer</Link>
          </div>
        </div>

      </div>
    </footer>
  );
}
