import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const API_BASE = process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:4000/api/v1';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId') || '';
    const query = userId ? `?userId=${encodeURIComponent(userId)}` : '';

    let response;
    try {
      response = await fetch(`${API_BASE}/auth/portal-data${query}`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });
    } catch (netErr) {
      response = await fetch(`http://127.0.0.1:4000/api/v1/auth/portal-data${query}`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const data = await response.json();
    if (!response.ok) {
      return NextResponse.json({ error: data.message || 'Failed to fetch portal data' }, { status: response.status });
    }

    return NextResponse.json(data);
  } catch (error: any) {
    console.error('auth/portal-data error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
