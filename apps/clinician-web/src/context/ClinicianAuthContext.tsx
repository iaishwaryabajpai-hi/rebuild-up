'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export type ClinicianView = 'roster' | 'alerts' | 'reports' | 'messages' | 'templates';

export interface ClinicianUser {
  id: string;
  email: string;
  role: 'CLINICIAN' | 'COACH' | 'MEDICAL_ADMIN' | 'ORG_ADMIN' | 'SUPER_ADMIN';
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
  login: (email: string, password: string) => Promise<boolean>;
  loginWithGoogle: (data: { email: string; firstName?: string; lastName?: string; role?: 'CLINICIAN' | 'COACH' }) => Promise<boolean>;
  logout: () => void;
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

  const logout = () => {
    setToken(null);
    setUser(null);
    setError(null);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('clinician_token');
      localStorage.removeItem('clinician_refresh_token');
      localStorage.removeItem('clinician_user');
    }
  };

  const refreshAccessToken = async (): Promise<string | null> => {
    try {
      const storedRefreshToken = typeof window !== 'undefined' ? localStorage.getItem('clinician_refresh_token') : null;
      if (!storedRefreshToken) return null;

      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: storedRefreshToken }),
      });

      if (!res.ok) {
        logout();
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

  const authFetch = async (url: string, options: RequestInit = {}): Promise<Response> => {
    let currentToken = token || (typeof window !== 'undefined' ? localStorage.getItem('clinician_token') : null);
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
        logout();
      }
    }
    return res;
  };

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        if (params.get('demo') === 'doctor') {
          login('dr.priya@apexcare.com', 'Password123!');
          return;
        }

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

  const login = async (email: string, password: string): Promise<boolean> => {
    setError(null);
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Invalid credentials. Please verify email and password.');
      }

      // Enforce clinical staff role
      const clinicalRoles = ['CLINICIAN', 'COACH', 'MEDICAL_ADMIN', 'ORG_ADMIN', 'SUPER_ADMIN'];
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

  const loginWithGoogle = async (data: {
    email: string;
    firstName?: string;
    lastName?: string;
    role?: 'CLINICIAN' | 'COACH';
  }): Promise<boolean> => {
    setError(null);
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: data.email.trim(),
          firstName: data.firstName,
          lastName: data.lastName,
          role: data.role || 'CLINICIAN',
        }),
      });

      const responseData = await res.json();

      if (!res.ok) {
        throw new Error(responseData.message || 'Google clinical authentication failed.');
      }

      const clinicalRoles = ['CLINICIAN', 'COACH', 'MEDICAL_ADMIN', 'ORG_ADMIN', 'SUPER_ADMIN'];
      if (!clinicalRoles.includes(responseData.user.role)) {
        throw new Error(
          'Access Denied: Google account is not mapped to an authorized clinical staff member.'
        );
      }

      setToken(responseData.accessToken);
      setUser(responseData.user);

      if (typeof window !== 'undefined') {
        localStorage.setItem('clinician_token', responseData.accessToken);
        if (responseData.refreshToken) {
          localStorage.setItem('clinician_refresh_token', responseData.refreshToken);
        }
        localStorage.setItem('clinician_user', JSON.stringify(responseData.user));
      }

      return true;
    } catch (err: any) {
      setError(err.message || 'Failed to authenticate clinical user with Google.');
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
        loginWithGoogle,
        logout,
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
