import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const API_BASE = process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:4000/api/v1';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    let response;
    try {
      response = await fetch(`${API_BASE}/auth/otp/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
    } catch (netErr) {
      response = await fetch(`http://127.0.0.1:4000/api/v1/auth/otp/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
    }

    const data = await response.json();
    if (!response.ok) {
      return NextResponse.json({ error: data.message || 'OTP verification failed' }, { status: response.status });
    }

    const res = NextResponse.json(data);
    if (data.accessToken) {
      res.cookies.set('rebuildup_auth_token', data.accessToken, {
        path: '/',
        httpOnly: false,
        maxAge: data.expiresIn || 604800,
        sameSite: 'lax',
      });
    }

    return res;
  } catch (error: any) {
    console.error('auth/otp/verify error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
