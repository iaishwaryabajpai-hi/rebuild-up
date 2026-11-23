'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useClinicianAuth } from '../context/ClinicianAuthContext';

const GOOGLE_CLIENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
  '397236612778-c0b5tnjv98frbo1tfuuha5vkme3cmq4s.apps.googleusercontent.com';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: any) => void;
          renderButton: (parent: HTMLElement, options: any) => void;
          prompt: (momentListener?: (moment: any) => void) => void;
          cancel: () => void;
        };
      };
    };
  }
}

export const ClinicianLogin: React.FC = () => {
  const { login, loginWithGoogle, isLoading, error, clearError } = useClinicianAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [selectedRole, setSelectedRole] = useState<'CLINICIAN' | 'COACH'>('CLINICIAN');
  const [customGoogleEmail, setCustomGoogleEmail] = useState<string>('');
  const [googleDetected, setGoogleDetected] = useState<boolean>(false);
  const [googleStatusText, setGoogleStatusText] = useState<string>('Initializing Google Account Detection…');
  const googleBtnRef = useRef<HTMLDivElement>(null);

  // Decode Google JWT Credential
  const parseGoogleJwt = (token: string) => {
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      return JSON.parse(jsonPayload);
    } catch {
      return null;
    }
  };

  const handleCredentialResponse = useCallback(
    async (response: any) => {
      if (!response?.credential) return;
      setLocalError(null);
      clearError();

      const payload = parseGoogleJwt(response.credential);
      if (payload?.email) {
        setGoogleStatusText(`Authenticated as ${payload.email}`);
        await loginWithGoogle({
          email: payload.email,
          firstName: payload.given_name || 'Clinician',
          lastName: payload.family_name || '',
          role: selectedRole,
        });
      } else {
        setLocalError('Google credential received but email could not be verified.');
      }
    },
    [loginWithGoogle, selectedRole, clearError]
  );

  // Initialize Google Identity Services SDK
  useEffect(() => {
    let isMounted = true;

    const initGIS = () => {
      if (!window.google?.accounts?.id || !isMounted) return;

      try {
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: handleCredentialResponse,
          auto_select: false,
          cancel_on_tap_outside: true,
        });

        // Render standard Google Sign In button in DOM
        if (googleBtnRef.current) {
          googleBtnRef.current.innerHTML = '';
          window.google.accounts.id.renderButton(googleBtnRef.current, {
            type: 'standard',
            theme: 'outline',
            size: 'large',
            text: 'signin_with',
            shape: 'rectangular',
            logo_alignment: 'left',
            width: 360,
          });
        }

        // Trigger Google One Tap Detection
        window.google.accounts.id.prompt((notification: any) => {
          if (!isMounted) return;
          if (notification.isNotDisplayed()) {
            setGoogleStatusText('Google Identity ready · Use button below to sign in');
            setGoogleDetected(false);
          } else if (notification.isSkippedMoment()) {
            setGoogleStatusText('One Tap dismissed · Click button below to sign in');
            setGoogleDetected(false);
          } else if (notification.isDisplayed()) {
            setGoogleStatusText('🟢 Google Account Detected on Browser · One Tap Active');
            setGoogleDetected(true);
          }
        });
      } catch (err) {
        console.warn('Google Identity initialization notice:', err);
        if (isMounted) setGoogleStatusText('Google sign-in ready for institutional accounts');
      }
    };

    // Load Google script if not already present
    if (window.google?.accounts?.id) {
      initGIS();
    } else {
      const existingScript = document.getElementById('google-gsi-script');
      if (!existingScript) {
        const script = document.createElement('script');
        script.id = 'google-gsi-script';
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.defer = true;
        script.onload = () => {
          if (isMounted) initGIS();
        };
        document.head.appendChild(script);
      } else {
        existingScript.addEventListener('load', initGIS);
      }
    }

    return () => {
      isMounted = false;
    };
  }, [handleCredentialResponse]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearError();

    if (!email.trim() || !password) {
      setLocalError('Please enter both your clinical email address and password.');
      return;
    }

    await login(email, password);
  };

  const handleCustomGoogleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customGoogleEmail.trim() || !customGoogleEmail.includes('@')) {
      setLocalError('Please enter a valid Google Workspace or Gmail address.');
      return;
    }
    setLocalError(null);
    clearError();

    const parts = customGoogleEmail.trim().split('@')[0].split('.');
    const fName = parts[0] ? parts[0].charAt(0).toUpperCase() + parts[0].slice(1) : 'Clinician';
    const lName = parts[1] ? parts[1].charAt(0).toUpperCase() + parts[1].slice(1) : '';

    await loginWithGoogle({
      email: customGoogleEmail.trim().toLowerCase(),
      firstName: fName,
      lastName: lName,
      role: selectedRole,
    });
  };

  const displayError = localError || error;

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 16px',
        backgroundColor: '#F9F9F6',
        fontFamily: 'var(--font-hanken, "Hanken Grotesk", sans-serif)',
      }}
    >
      <div
        style={{
          maxWidth: '460px',
          width: '100%',
          backgroundColor: '#FFFFFF',
          borderRadius: '14px',
          border: '1px solid #DCE3DB',
          boxShadow: '0 8px 24px rgba(39, 82, 30, 0.06)',
          padding: '36px 32px',
        }}
      >
        {/* Header Branding */}
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div
            style={{
              width: '52px',
              height: '52px',
              borderRadius: '14px',
              backgroundColor: '#EFF5EE',
              border: '1px solid #D0E0CE',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '14px',
            }}
          >
            <svg width="34" height="34" viewBox="0 0 54 54" fill="none">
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
          <h1
            style={{
              fontFamily: 'var(--font-domine, "Domine", serif)',
              fontSize: '24px',
              fontWeight: 700,
              color: '#27521E',
              margin: '0 0 6px 0',
              letterSpacing: '-0.3px',
            }}
          >
            Rebuild Up Practitioner™
          </h1>
          <p style={{ margin: 0, fontSize: '13.5px', color: '#576555' }}>
            Evidence-Based Care Management · Clinician Portal
          </p>
        </div>

        {displayError && (
          <div
            style={{
              marginBottom: '20px',
              padding: '12px 16px',
              backgroundColor: 'rgba(179, 35, 28, 0.08)',
              border: '1px solid rgba(179, 35, 28, 0.3)',
              borderRadius: '8px',
              color: '#B3231C',
              fontSize: '13px',
              lineHeight: '1.4',
            }}
          >
            {displayError}
          </div>
        )}

        {/* 1-Tap Clinician Prototype Access */}
        <div
          style={{
            backgroundColor: '#EFF5EE',
            border: '1.5px solid #27521E',
            borderRadius: '12px',
            padding: '16px',
            marginBottom: '20px',
          }}
        >
          <div
            style={{
              fontSize: '11px',
              fontWeight: 700,
              color: '#27521E',
              textTransform: 'uppercase',
              letterSpacing: '0.8px',
              marginBottom: '10px',
            }}
          >
            ⚡ 1-Tap Clinician Prototype Sign-In
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <button
              type="button"
              onClick={() => {
                setEmail('dr.priya@apexcare.com');
                setPassword('Password123!');
                login('dr.priya@apexcare.com', 'Password123!');
              }}
              disabled={isLoading}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 14px',
                backgroundColor: '#27521E',
                color: '#FFFFFF',
                borderRadius: '8px',
                border: 'none',
                fontWeight: 600,
                fontSize: '13px',
                cursor: 'pointer',
              }}
            >
              <span>🩺 Dr. Priya Sharma, MD (Lead Endocrinologist)</span>
              <span>→</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail('coach.rohan@apexcare.com');
                setPassword('Password123!');
                login('coach.rohan@apexcare.com', 'Password123!');
              }}
              disabled={isLoading}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '9px 14px',
                backgroundColor: '#FFFFFF',
                color: '#27521E',
                borderRadius: '8px',
                border: '1px solid #C0D6BC',
                fontWeight: 600,
                fontSize: '12.5px',
                cursor: 'pointer',
              }}
            >
              <span>🥗 Coach Rohan (Metabolic Care & Nutrition)</span>
              <span>→</span>
            </button>
          </div>
        </div>

        {/* Clinical Role Selector for Google Sign-In */}
        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#3D4B5C', marginBottom: '6px' }}>
            Sign in as Clinical Role:
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <button
              type="button"
              onClick={() => setSelectedRole('CLINICIAN')}
              style={{
                padding: '8px 12px',
                borderRadius: '8px',
                border: selectedRole === 'CLINICIAN' ? '2px solid #27521E' : '1px solid #DCE3DB',
                backgroundColor: selectedRole === 'CLINICIAN' ? '#EFF5EE' : '#FFFFFF',
                color: selectedRole === 'CLINICIAN' ? '#27521E' : '#3D4B5C',
                fontWeight: 600,
                fontSize: '12.5px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
              }}
            >
              <span>🩺</span>
              <span>Attending MD</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedRole('COACH')}
              style={{
                padding: '8px 12px',
                borderRadius: '8px',
                border: selectedRole === 'COACH' ? '2px solid #27521E' : '1px solid #DCE3DB',
                backgroundColor: selectedRole === 'COACH' ? '#EFF5EE' : '#FFFFFF',
                color: selectedRole === 'COACH' ? '#27521E' : '#3D4B5C',
                fontWeight: 600,
                fontSize: '12.5px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
              }}
            >
              <span>🥗</span>
              <span>Care Coach</span>
            </button>
          </div>
        </div>

        {/* ===================================================================
            SECTION 1: REAL GOOGLE SIGN-IN & DETECTION SECTION
           =================================================================== */}
        <div
          style={{
            backgroundColor: '#F9FAF9',
            border: '1px solid #DCE3DB',
            borderRadius: '12px',
            padding: '18px 16px',
            marginBottom: '20px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <svg width="18" height="18" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.65v3.03h3.88c2.27-2.09 3.66-5.17 3.66-9.12z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.03c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.27v3.13C3.26 21.35 7.37 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.29c-.25-.72-.38-1.49-.38-2.29s.13-1.57.38-2.29V6.57H1.27C.46 8.19 0 10.04 0 12s.46 3.81 1.27 5.43l4.01-3.14z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.37 0 3.26 2.65 1.27 6.57l4.01 3.14c.95-2.83 3.6-4.96 6.72-4.96z"
                />
              </svg>
              <span style={{ fontSize: '13px', fontWeight: 700, color: '#10243E' }}>
                Google Workspace &amp; Identity
              </span>
            </div>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 600,
                color: googleDetected ? '#15803D' : '#3F6B34',
                backgroundColor: googleDetected ? '#DCFCE7' : '#EFF5EE',
                padding: '2px 8px',
                borderRadius: '10px',
              }}
            >
              {googleDetected ? '● Detected' : '● Ready'}
            </span>
          </div>

          <div style={{ fontSize: '11.5px', color: '#576555', marginBottom: '12px', lineHeight: '1.4' }}>
            {googleStatusText}
          </div>

          {/* Real Google GSI Native Render Container */}
          <div
            ref={googleBtnRef}
            id="google-real-btn-container"
            style={{
              display: 'flex',
              justifyContent: 'center',
              minHeight: '44px',
              marginBottom: '12px',
            }}
          />

          {/* Direct Google Account Email Sign-In */}
          <form onSubmit={handleCustomGoogleSubmit} style={{ display: 'flex', gap: '8px' }}>
            <input
              type="email"
              placeholder="e.g. physician@gmail.com"
              value={customGoogleEmail}
              onChange={(e) => setCustomGoogleEmail(e.target.value)}
              disabled={isLoading}
              style={{
                flex: 1,
                padding: '8px 12px',
                backgroundColor: '#FFFFFF',
                border: '1px solid #DCE3DB',
                borderRadius: '8px',
                color: '#10243E',
                fontSize: '12.5px',
                outline: 'none',
              }}
            />
            <button
              type="submit"
              disabled={isLoading || !customGoogleEmail.includes('@')}
              style={{
                backgroundColor: '#27521E',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '8px',
                padding: '8px 14px',
                fontSize: '12px',
                fontWeight: 600,
                cursor: customGoogleEmail.includes('@') && !isLoading ? 'pointer' : 'not-allowed',
                opacity: customGoogleEmail.includes('@') && !isLoading ? 1 : 0.6,
                whiteSpace: 'nowrap',
              }}
            >
              Sign In
            </button>
          </form>
        </div>

        {/* Divider */}
        <div
          style={{
            margin: '20px 0 18px 0',
            borderTop: '1px solid #DCE3DB',
            position: 'relative',
            textAlign: 'center',
          }}
        >
          <span
            style={{
              position: 'relative',
              top: '-10px',
              backgroundColor: '#FFFFFF',
              padding: '0 10px',
              fontSize: '11px',
              fontWeight: 600,
              color: '#6B7A6A',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
            }}
          >
            Or Email &amp; Password
          </span>
        </div>

        {/* Standard Credentials Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label
              htmlFor="email"
              style={{
                display: 'block',
                fontSize: '12.5px',
                fontWeight: 600,
                color: '#10243E',
                marginBottom: '4px',
              }}
            >
              Institutional Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="e.g. clinician@rebuildup.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading}
              style={{
                width: '100%',
                padding: '10px 14px',
                backgroundColor: '#F9F9F6',
                border: '1px solid #DCE3DB',
                borderRadius: '8px',
                color: '#10243E',
                fontSize: '13.5px',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <div>
            <label
              htmlFor="password"
              style={{
                display: 'block',
                fontSize: '12.5px',
                fontWeight: 600,
                color: '#10243E',
                marginBottom: '4px',
              }}
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoading}
              style={{
                width: '100%',
                padding: '10px 14px',
                backgroundColor: '#F9F9F6',
                border: '1px solid #DCE3DB',
                borderRadius: '8px',
                color: '#10243E',
                fontSize: '13.5px',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            style={{
              width: '100%',
              marginTop: '4px',
              height: '42px',
              backgroundColor: '#27521E',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: 600,
              cursor: isLoading ? 'not-allowed' : 'pointer',
              opacity: isLoading ? 0.7 : 1,
              transition: 'background-color 0.15s ease',
            }}
          >
            {isLoading ? 'Authenticating…' : 'Sign in to Practitioner'}
          </button>
        </form>

        {/* Security Footer */}
        <div style={{ marginTop: '24px', textAlign: 'center', borderTop: '1px solid #EEF2ED', paddingTop: '16px' }}>
          <p style={{ margin: 0, fontSize: '11.5px', color: '#6B7A6A' }}>
            Protected by Rebuild Up™ Unified Auth · TLS 1.3 End-to-End Encrypted
          </p>
        </div>
      </div>
    </div>
  );
};
