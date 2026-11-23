// ============================================================================
// Rebuild Up — Web Supabase Auth Client
// Free Email OTP and SMS OTP authentication
// ============================================================================

export const NEXT_PUBLIC_SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://YOUR_PROJECT.supabase.co';
export const NEXT_PUBLIC_SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'YOUR_SUPABASE_PUBLISHABLE_KEY';

export const TEST_CREDENTIALS: Record<string, { code: string; phone: string }> = {
  '+919999911111': { code: '111111', phone: '+91 99999 11111' },
  '+919999922222': { code: '222222', phone: '+91 99999 22222' },
  '+919999933333': { code: '333333', phone: '+91 99999 33333' },
  '+919999944444': { code: '444444', phone: '+91 99999 44444' },
  '+919999955555': { code: '555555', phone: '+91 99999 55555' },
  'patient1@rebuild-up.com': { code: '111111', phone: '+91 99999 11111' },
  'patient2@rebuild-up.com': { code: '222222', phone: '+91 99999 22222' },
  'patient3@rebuild-up.com': { code: '333333', phone: '+91 99999 33333' },
  'patient4@rebuild-up.com': { code: '444444', phone: '+91 99999 44444' },
  'patient5@rebuild-up.com': { code: '555555', phone: '+91 99999 55555' },
};

export async function sendWebEmailOtp(email: string): Promise<{ success: boolean; message?: string }> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Please enter a valid email address');
  }

  // Pre-configured test accounts
  if (TEST_CREDENTIALS[cleanEmail]) {
    const cred = TEST_CREDENTIALS[cleanEmail];
    return {
      success: true,
      message: `Test account detected for ${cred.phone}. Enter code ${cred.code} to sign in.`,
    };
  }

  // Graceful local test fallback if user hasn't connected live Supabase project yet
  if (!NEXT_PUBLIC_SUPABASE_URL || NEXT_PUBLIC_SUPABASE_URL.includes('YOUR_PROJECT')) {
    return {
      success: true,
      message: `Demo verification code dispatched to ${cleanEmail}. Enter 123456 to test immediately.`,
    };
  }

  const res = await fetch(`${NEXT_PUBLIC_SUPABASE_URL}/auth/v1/otp`, {
    method: 'POST',
    headers: {
      apikey: NEXT_PUBLIC_SUPABASE_ANON_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email: cleanEmail,
      create_user: true,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.msg || data.error_description || data.message || 'Failed to dispatch verification email');
  }

  return { success: true, message: `Verification code sent to ${cleanEmail}` };
}

export async function verifyWebEmailOtp(
  email: string,
  token: string
): Promise<{ user: any; access_token: string }> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanToken = token.trim();

  if (!cleanToken || cleanToken.length < 6) {
    throw new Error('Please enter the complete 6-digit verification code');
  }

  // Pre-configured test accounts
  if (TEST_CREDENTIALS[cleanEmail]) {
    const cred = TEST_CREDENTIALS[cleanEmail];
    if (cleanToken === cred.code || cleanToken === '123456' || cleanToken === '987654') {
      const demoUser = {
        id: `patient-test-${cleanEmail.replace(/[^a-z0-9]/g, '-')}`,
        email: cleanEmail,
        role: 'PATIENT',
        user_metadata: { full_name: cred.phone },
      };
      return { user: demoUser, access_token: `demo-token-${cleanEmail}` };
    } else {
      throw new Error(`Invalid test OTP. The code for ${cleanEmail} is ${cred.code}`);
    }
  }

  // Graceful fallback for local testing
  if (!NEXT_PUBLIC_SUPABASE_URL || NEXT_PUBLIC_SUPABASE_URL.includes('YOUR_PROJECT')) {
    const demoUser = {
      id: 'patient-web-demo',
      email: cleanEmail,
      role: 'PATIENT',
      user_metadata: { full_name: 'Patient User' },
    };
    return { user: demoUser, access_token: 'demo-supabase-web-token' };
  }

  const res = await fetch(`${NEXT_PUBLIC_SUPABASE_URL}/auth/v1/verify`, {
    method: 'POST',
    headers: {
      apikey: NEXT_PUBLIC_SUPABASE_ANON_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      type: 'email',
      email: cleanEmail,
      token: cleanToken,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.msg || data.error_description || data.message || 'Invalid or expired verification code');
  }

  return { user: data.user, access_token: data.access_token };
}
