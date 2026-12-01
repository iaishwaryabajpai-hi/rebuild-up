'use client';
import React, { useState } from 'react';
import { useClinicianAuth } from '../context/ClinicianAuthContext';
export const ClinicianLogin: React.FC = () => {
  const { login, isLoading, error, clearError } = useClinicianAuth();
  const [email, setEmail] = useState('');
  const [requiresCode, setRequiresCode] = useState(false);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearError();

    if (!email.trim() || !password) {
      setLocalError('Please enter both your clinical email address and password.');
      return;
    }

    const result = await login(email, password, requiresCode ? code.trim() : undefined);
    if (result === 'authenticator') setRequiresCode(true);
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

        {/* Standard Credentials Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {!requiresCode && <><div>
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

          </>}
          {requiresCode && <>
            <label>Authenticator or recovery code
              <input type="text" value={code} required autoFocus autoComplete="one-time-code"
                maxLength={20} pattern="[0-9]{6}|[0-9a-fA-F]{20}" disabled={isLoading}
                onChange={event => setCode(event.target.value)} />
            </label>
            <button type="button" disabled={isLoading} onClick={() => { setRequiresCode(false); setCode(''); setPassword(''); clearError(); }}>Back to password</button>
          </>}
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
            {isLoading ? 'Authenticating…' : requiresCode ? 'Verify and sign in' : 'Sign in to Practitioner'}
          </button>
        </form>

        {/* Security Footer */}
        <div style={{ marginTop: '24px', textAlign: 'center', borderTop: '1px solid #EEF2ED', paddingTop: '16px' }}>
          <p style={{ margin: 0, fontSize: '11.5px', color: '#6B7A6A' }}>
            Sign in with your individual staff account.
          </p>
        </div>
      </div>
    </div>
  );
};
