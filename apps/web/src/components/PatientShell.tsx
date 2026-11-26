'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { DarkFooter } from './DarkFooter';
import { FloatingDock } from './FloatingDock';

export function PatientShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [ready, setReady] = useState('');
  useEffect(() => {
    let active = true;
    const token = localStorage.getItem('rebuildup_auth_token');
    if (path === '/care' || path === '/login' || path === '/orders' || !token) {
      setReady(path);
      return;
    }
    fetch('/api/care-requests/me', { cache: 'no-store', headers: { Authorization: 'Bearer ' + token } })
      .then(async response => {
        if (!active) return;
        if (response.status === 401) {
          localStorage.removeItem('rebuildup_auth_token');
          localStorage.removeItem('rebuildup_user');
          setReady(path);
          return;
        }
        if (!response.ok) {
          setReady(path);
          return;
        }
        const data = await response.json();
        if (!active) return;
        if (data.request?.submittedAt && (path === '/checkout' || path === '/products')) {
          location.replace('/care');
        } else {
          setReady(path);
        }
      }).catch(() => { if (active) setReady(path); });
    return () => { active = false; };
  }, [path]);
  if (ready !== path && (path === '/care' || path === '/checkout')) return <p role="status">Loading…</p>;
  return <>{children}{path !== '/care' && <><DarkFooter /><FloatingDock /></>}</>;
}
