// ============================================================================
// Rebuild Up — Cloudflare Worker D1 API Client
// Calls the edge worker with the Supabase JWT access token to sync profiles
// ============================================================================

import { supabase } from './supabase';

const API_URL = process.env.EXPO_PUBLIC_FOOD_WORKER_URL || 'http://localhost:8787';

export interface UserProfileResponse {
  success: boolean;
  user: {
    id: string;
    email?: string;
    phone?: string;
    role?: string;
  };
  profile: {
    id: string;
    email?: string;
    phone?: string;
    full_name?: string;
    date_of_birth?: string;
    gender?: string;
    role?: string;
    diet_type?: string;
    onboarding_stage?: string;
    created_at?: string;
    updated_at?: string;
  };
}

export async function getMyProfile(): Promise<UserProfileResponse> {
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session?.access_token) {
    throw new Error('Please log in first to access your clinical profile.');
  }

  const response = await fetch(`${API_URL}/api/me`, {
    headers: {
      Authorization: `Bearer ${data.session.access_token}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Unable to load profile (status ${response.status})`);
  }

  return response.json();
}

export async function updateMyProfile(updates: {
  full_name?: string;
  date_of_birth?: string;
  gender?: string;
  diet_type?: string;
}): Promise<{ success: boolean; profile: any }> {
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session?.access_token) {
    throw new Error('Please log in first');
  }

  const response = await fetch(`${API_URL}/api/auth/profile`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${data.session.access_token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(updates),
  });

  if (!response.ok) {
    throw new Error(`Failed to update profile (status ${response.status})`);
  }

  return response.json();
}
