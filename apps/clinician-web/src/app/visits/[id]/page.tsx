'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useClinicianAuth } from '../../../context/ClinicianAuthContext';

const api = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export default function DoctorVisitModePage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const { authFetch, token } = useClinicianAuth();

  useEffect(() => {
    let active = true;
    const rawId = decodeURIComponent(params.id);
    if (!token) {
      router.replace('/workspace/patients/' + encodeURIComponent(rawId) + '/visit');
      return;
    }
    authFetch(api + '/visits')
      .then((res) => (res.ok ? res.json() : []))
      .then((visits: Array<{ id: string; patientId: string }>) => {
        if (!active) return;
        const match = Array.isArray(visits) ? visits.find((visit) => visit.id === rawId) : undefined;
        if (match?.patientId) {
          router.replace(
            '/workspace/patients/' + encodeURIComponent(match.patientId) + '/visit/' + encodeURIComponent(match.id),
          );
          return;
        }
        router.replace('/workspace/patients/' + encodeURIComponent(rawId) + '/visit');
      })
      .catch(() => {
        if (active) router.replace('/workspace/patients/' + encodeURIComponent(rawId) + '/visit');
      });
    return () => {
      active = false;
    };
  }, [authFetch, params.id, router, token]);

  return <p style={{ padding: 24 }}>Opening clinical consultation workspace…</p>;
}
