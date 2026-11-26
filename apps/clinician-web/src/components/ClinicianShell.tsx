'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useClinicianAuth } from '../context/ClinicianAuthContext';
import { NursingWorklist } from './NursingTasks';
import { PharmacyDesk } from './PharmacyDesk';
import { ClinicianLogin } from './ClinicianLogin';

export const ClinicianShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAuthenticated, isLoading, logout, activeView, setActiveView } = useClinicianAuth();

  // Not authenticated: render Clinician Login Page immediately
  if (!isAuthenticated || !user) {
    return <ClinicianLogin />;
  }

  if (user.role==='NURSE') return <NursingWorklist/>;
  if (user.role==='PHARMACIST') return <PharmacyDesk/>;

  if (pathname === "/workspace" || pathname.startsWith("/workspace/")) return <>{children}</>;

  // Authenticated: role-specific clinical portal
  const isDoctor = user.role === 'CLINICIAN' || user.role === 'MEDICAL_ADMIN';
  const staffName = user.profile?.firstName
    ? `${user.role === 'CLINICIAN' ? 'Dr. ' : ''}${user.profile.firstName} ${user.profile.lastName || ''}`.trim()
    : user.email;
  const staffRole = user.role.replaceAll('_', ' ').toLowerCase();

  if (user.role === 'CLINICIAN') return <div className="doctor-workspace">
    <header className="practice-bar"><Link href="/">Rebuild Up <strong>Practitioner</strong></Link>
      <nav aria-label="Doctor workspace"><Link href="/workspace">Workspace</Link><Link href="/workspace/patients">Patient roster</Link><Link href="/">Consultation queue</Link><Link href="/orders">Orders</Link><Link href="/profile">My profile</Link></nav>
      <span>{staffName}</span><button type="button" onClick={logout}>Sign out</button>
    </header>{children}
  </div>;

  return (
    <div
      style={{
        display: 'flex',
        minHeight: '100vh',
        backgroundColor: '#FAF8F4',
        fontFamily: 'var(--font-ui, "Public Sans", sans-serif)',
        color: '#10243E',
      }}
    >
      {/* Sidebar */}
      <aside
        style={{
          width: '240px',
          backgroundColor: '#FFFFFF',
          borderRight: '1px solid #C7D0D6',
          display: 'flex',
          flexDirection: 'column',
          flexShrink: 0,
        }}
      >
        {/* Brand Header */}
        <div
          style={{
            padding: '20px 18px',
            borderBottom: '1px solid #EEEEEB',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '8px',
              backgroundColor: '#F4F4F1',
              border: '1px solid #E2E3E0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <svg width="28" height="28" viewBox="0 0 54 54" fill="none">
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
          </div>
          <div>
            <div
              style={{
                fontFamily: 'var(--font-display, "Domine", serif)',
                fontSize: '16px',
                fontWeight: 700,
                color: '#27521E',
                letterSpacing: '-0.2px',
              }}
            >
              Rebuild Up Practitioner™
            </div>
            <div style={{ fontSize: '11px', color: '#42493E', marginTop: '1px' }}>
              {isDoctor ? 'Physician portal' : 'Coach portal'}
            </div>
          </div>
        </div>

        {/* Dynamic Navigation per spec Section 4 & Section 9 */}
        {/* Dynamic Navigation per spec Section 4 & Section 9 */}
        <nav style={{ flex: 1, padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {isDoctor ? (
            <>
              <button
                type="button"
                onClick={() => { setActiveView('roster'); router.push('/'); }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '10px 12px',
                  borderRadius: '6px',
                  backgroundColor: activeView === 'roster' ? 'rgba(14, 124, 123, 0.08)' : 'transparent',
                  color: activeView === 'roster' ? '#27521E' : '#3D4B5C',
                  fontWeight: activeView === 'roster' ? 600 : 500,
                  fontSize: '14px',
                  border: 'none',
                  borderLeft: activeView === 'roster' ? '3px solid #27521E' : '3px solid transparent',
                  cursor: 'pointer',
                  textAlign: 'left',
                  width: '100%',
                }}
              >
                Roster
              </button>

              <Link
                href="/care-requests"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '10px 12px',
                  borderRadius: '6px',
                  color: '#3D4B5C',
                  fontWeight: 500,
                  fontSize: '14px',
                  textDecoration: 'none',
                  borderLeft: '3px solid transparent',
                }}
              >
                Consultation queue
              </Link>

              <button
                type="button"
                onClick={() => { setActiveView('alerts'); router.push('/'); }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  borderRadius: '6px',
                  backgroundColor: activeView === 'alerts' ? 'rgba(14, 124, 123, 0.08)' : 'transparent',
                  color: activeView === 'alerts' ? '#27521E' : '#3D4B5C',
                  fontWeight: activeView === 'alerts' ? 600 : 500,
                  fontSize: '14px',
                  border: 'none',
                  borderLeft: activeView === 'alerts' ? '3px solid #27521E' : '3px solid transparent',
                  cursor: 'pointer',
                  width: '100%',
                }}
              >
                <span>Alerts</span>
                
              </button>

              <button
                type="button"
                onClick={() => { setActiveView('reports'); router.push('/'); }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '10px 12px',
                  borderRadius: '6px',
                  backgroundColor: activeView === 'reports' ? 'rgba(14, 124, 123, 0.08)' : 'transparent',
                  color: activeView === 'reports' ? '#27521E' : '#3D4B5C',
                  fontWeight: activeView === 'reports' ? 600 : 500,
                  fontSize: '14px',
                  border: 'none',
                  borderLeft: activeView === 'reports' ? '3px solid #27521E' : '3px solid transparent',
                  cursor: 'pointer',
                  textAlign: 'left',
                  width: '100%',
                }}
              >
                Reports & Labs
              </button>

              <button
                type="button"
                onClick={() => { setActiveView('messages'); router.push('/'); }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '10px 12px',
                  borderRadius: '6px',
                  backgroundColor: activeView === 'messages' ? 'rgba(14, 124, 123, 0.08)' : 'transparent',
                  color: activeView === 'messages' ? '#27521E' : '#3D4B5C',
                  fontWeight: activeView === 'messages' ? 600 : 500,
                  fontSize: '14px',
                  border: 'none',
                  borderLeft: activeView === 'messages' ? '3px solid #27521E' : '3px solid transparent',
                  cursor: 'pointer',
                  textAlign: 'left',
                  width: '100%',
                }}
              >
                Care Messages
              </button>

              <button
                type="button"
                onClick={() => { setActiveView('templates'); router.push('/'); }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '10px 12px',
                  borderRadius: '6px',
                  backgroundColor: activeView === 'templates' ? 'rgba(14, 124, 123, 0.08)' : 'transparent',
                  color: activeView === 'templates' ? '#27521E' : '#3D4B5C',
                  fontWeight: activeView === 'templates' ? 600 : 500,
                  fontSize: '14px',
                  border: 'none',
                  borderLeft: activeView === 'templates' ? '3px solid #27521E' : '3px solid transparent',
                  cursor: 'pointer',
                  textAlign: 'left',
                  width: '100%',
                }}
              >
                Clinical Templates
              </button>
            </>
          ) : (
            <>
              {/* Coach Sidebar — deliberately smaller, NO Templates, NO alerts, NO clinical rules */}
              <button
                type="button"
                onClick={() => { setActiveView('roster'); router.push('/'); }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '10px 12px',
                  borderRadius: '6px',
                  backgroundColor: activeView === 'roster' ? 'rgba(14, 124, 123, 0.08)' : 'transparent',
                  color: activeView === 'roster' ? '#27521E' : '#3D4B5C',
                  fontWeight: activeView === 'roster' ? 600 : 500,
                  fontSize: '14px',
                  border: 'none',
                  borderLeft: activeView === 'roster' ? '3px solid #27521E' : '3px solid transparent',
                  cursor: 'pointer',
                  textAlign: 'left',
                  width: '100%',
                }}
              >
                Follow-up queue
              </button>

              <button
                type="button"
                onClick={() => { setActiveView('messages'); router.push('/'); }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '10px 12px',
                  borderRadius: '6px',
                  backgroundColor: activeView === 'messages' ? 'rgba(14, 124, 123, 0.08)' : 'transparent',
                  color: activeView === 'messages' ? '#27521E' : '#3D4B5C',
                  fontWeight: activeView === 'messages' ? 600 : 500,
                  fontSize: '14px',
                  border: 'none',
                  borderLeft: activeView === 'messages' ? '3px solid #27521E' : '3px solid transparent',
                  cursor: 'pointer',
                  textAlign: 'left',
                  width: '100%',
                }}
              >
                Care Messages
              </button>
            </>
          )}
        </nav>

        {/* Clinician Profile Footer */}
        <div
          style={{
            padding: '16px',
            borderTop: '1px solid #EEF3F5',
            backgroundColor: '#FAFAF9',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#10243E' }}>
                {staffName}
              </div>
              <div style={{ fontSize: '11px', color: '#3D4B5C', marginTop: '1px' }}>
                {staffRole}
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              style={{
                background: 'none',
                border: 'none',
                color: '#3D4B5C',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                padding: '4px 6px',
              }}
            >
              Sign out
            </button>
          </div>
        </div>
        {isDoctor && <Link href="/care-requests" style={{ display: 'block', padding: '12px 18px' }}>Care requests</Link>}
        {isDoctor && <Link href="/orders" style={{ display: 'block', padding: '12px 18px' }}>Program orders</Link>}
      </aside>

      {/* Main Content Area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Top Header Bar */}
        <header
          style={{
            height: '60px',
            backgroundColor: '#FFFFFF',
            borderBottom: '1px solid #C7D0D6',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 24px',
            flexShrink: 0,
          }}
        >
          {/* Active Patient Session Chip */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                backgroundColor: '#EEF3F5',
                padding: '6px 12px',
                borderRadius: '8px',
                border: '1px solid #C7D0D6',
              }}
            >
              <span
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  backgroundColor: '#27521E',
                }}
              />
              <span style={{ fontSize: '13px', fontWeight: 600, color: '#10243E' }}>
                All Cohorts &middot; Universal Practice
              </span>
              <span style={{ fontSize: '12px', color: '#3D4B5C' }}>
                Ready for Enrolled Patients
              </span>
            </div>
          </div>

          {/* Right Header Badges */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div
              style={{
                fontSize: '12px',
                color: '#3D4B5C',
              }}
            >
              Session: Encrypted Tier-1
            </div>

            {isDoctor && (
              <Link
                href="/care-requests"
                style={{
                  backgroundColor: '#27521E',
                  color: '#FFFFFF',
                  padding: '8px 16px',
                  borderRadius: '20px',
                  fontSize: '13px',
                  fontWeight: 600,
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <span>Open care requests</span>
              </Link>
            )}
          </div>
        </header>

        {/* Child Page Container */}
        <main style={{ flex: 1, overflowY: 'auto', backgroundColor: '#FAF8F4' }}>
          {children}
        </main>
      </div>
    </div>
  );
};
