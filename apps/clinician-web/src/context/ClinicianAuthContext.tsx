'use client';

import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export type ClinicianView = 'roster' | 'alerts' | 'reports' | 'messages' | 'templates';

export interface ClinicianUser {
  id: string;
  email: string;
  role: 'NURSE' | 'PHARMACIST' | 'CLINICIAN' | 'COACH' | 'MEDICAL_ADMIN' | 'ORG_ADMIN' | 'SUPER_ADMIN';
  profile?: {
    firstName: string;
    lastName: string;
  };
}

interface ClinicianAuthContextType {
  user: ClinicianUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  activeView: ClinicianView;
  setActiveView: (view: ClinicianView) => void;
  login: (email: string, password: string, authenticatorCode?: string) => Promise<boolean | 'authenticator'>;
  logout: () => void;
  updateContact: (profile: NonNullable<ClinicianUser['profile']>) => void;
  clearError: () => void;
  authFetch: (url: string, options?: RequestInit) => Promise<Response>;
  refreshAccessToken: () => Promise<string | null>;
}

const ClinicianAuthContext = createContext<ClinicianAuthContextType | undefined>(undefined);

export const ClinicianAuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<ClinicianUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<ClinicianView>('roster');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const clearSession = (notice: string | null = null) => {
    setActiveView('roster');
    setToken(null);
    setUser(null);
    setError(notice);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('clinician_token');
      localStorage.removeItem('clinician_refresh_token');
      localStorage.removeItem('clinician_user');
    }
  };

  const logout = async () => {
    try {
      await authFetch(API_BASE + '/auth/logout', { method: 'POST' });
    } catch {
      // Clear this browser even if the server is temporarily unreachable.
    } finally {
      clearSession();
    }
  };

  const refreshInFlight = useRef<Promise<string | null> | null>(null);

  const rotateAccessToken = async (): Promise<string | null> => {
    try {
      const storedRefreshToken = typeof window !== 'undefined' ? localStorage.getItem('clinician_refresh_token') : null;
      if (!storedRefreshToken) return null;

      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: storedRefreshToken }),
      });

      if (!res.ok) {
        const updated = localStorage.getItem('clinician_refresh_token');
        if (updated && updated !== storedRefreshToken) return localStorage.getItem('clinician_token');
        clearSession('Your session ended. Sign in again to continue.');
        return null;
      }

      const data = await res.json();
      if (data.accessToken) {
        setToken(data.accessToken);
        if (typeof window !== 'undefined') {
          localStorage.setItem('clinician_token', data.accessToken);
          if (data.refreshToken) {
            localStorage.setItem('clinician_refresh_token', data.refreshToken);
          }
        }
        return data.accessToken;
      }
      return null;
    } catch {
      return null;
    }
  };

  const refreshAccessToken = (): Promise<string | null> => {
    if (refreshInFlight.current) return refreshInFlight.current;
    const previous = localStorage.getItem('clinician_refresh_token');
    const refresh = async () => {
      const current = localStorage.getItem('clinician_refresh_token');
      if (!current) return null;
      if (current !== previous) return localStorage.getItem('clinician_token');
      return rotateAccessToken();
    };
    const rotation = navigator.locks ? navigator.locks.request('clinician-token-refresh', refresh) : refresh();
    const inFlight = Promise.resolve(rotation).finally(() => { refreshInFlight.current = null; });
    refreshInFlight.current = inFlight;
    return inFlight;
  };

  const authFetch = async (url: string, options: RequestInit = {}): Promise<Response> => {
    const currentToken = typeof window !== 'undefined' ? localStorage.getItem('clinician_token') : token;
    const headers = new Headers(options.headers || {});
    if (currentToken) {
      headers.set('Authorization', `Bearer ${currentToken}`);
    }

    let res = await fetch(url, { ...options, headers });
    if (res.status === 401) {
      // Attempt silent refresh
      const refreshedToken = await refreshAccessToken();
      if (refreshedToken) {
        headers.set('Authorization', `Bearer ${refreshedToken}`);
        res = await fetch(url, { ...options, headers });
      } else {
        clearSession('Your session ended. Sign in again to continue.');
      }
    }
    return res;
  };

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        const storedToken = localStorage.getItem('clinician_token');
        const storedUser = localStorage.getItem('clinician_user');
        if (storedToken && storedUser) {
          setToken(storedToken);
          setUser(JSON.parse(storedUser));
        }
      }
    } catch (e) {
      console.warn('Failed to restore clinician session:', e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = async (email: string, password: string, authenticatorCode?: string): Promise<boolean | 'authenticator'> => {
    setError(null);
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password, authenticatorCode }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Invalid credentials. Please verify email and password.');
      }

      if (data.authenticatorRequired) return 'authenticator';

      // Enforce clinical staff role
      const clinicalRoles = ['NURSE','PHARMACIST','CLINICIAN', 'COACH', 'MEDICAL_ADMIN', 'ORG_ADMIN', 'SUPER_ADMIN'];
      if (!clinicalRoles.includes(data.user.role)) {
        throw new Error(
          'Access Denied: This portal is strictly restricted to Doctors, Clinicians, and Nutritionists. Patients must sign in at the Patient Portal (http://localhost:8081).'
        );
      }

      setToken(data.accessToken);
      setUser(data.user);

      if (typeof window !== 'undefined') {
        localStorage.setItem('clinician_token', data.accessToken);
        if (data.refreshToken) {
          localStorage.setItem('clinician_refresh_token', data.refreshToken);
        }
        localStorage.setItem('clinician_user', JSON.stringify(data.user));
      }

      return true;
    } catch (err: any) {
      setError(err.message || 'Failed to authenticate clinical user.');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const clearError = () => setError(null);

  return (
    <ClinicianAuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user && !!token,
        isLoading,
        error,
        activeView,
        setActiveView,
        login,
        logout,
        updateContact: profile => {
          if (!user) return;
          const next = {...user, profile};
          setUser(next);
          localStorage.setItem('clinician_user', JSON.stringify(next));
        },
        clearError,
        authFetch,
        refreshAccessToken,
      }}
    >
      {children}
    </ClinicianAuthContext.Provider>
  );
};

export const useClinicianAuth = (): ClinicianAuthContextType => {
  const context = useContext(ClinicianAuthContext);
  if (!context) {
    throw new Error('useClinicianAuth must be used within a ClinicianAuthProvider');
  }
  return context;
};
