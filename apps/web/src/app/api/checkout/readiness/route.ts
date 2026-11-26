import { NextResponse } from 'next/server';

const API_BASE = process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:4000/api/v1';

export async function GET(request: Request) {
  try {
    const response = await fetch(`${API_BASE}/checkout/readiness`, {
      headers: { Authorization: request.headers.get('Authorization') || '' },
      cache: 'no-store',
    });
    if (!response.ok) {
      return NextResponse.json({ error: 'Checkout is unavailable.' }, { status: response.status });
    }
    return NextResponse.json(await response.json());
  } catch {
    return NextResponse.json({ error: 'Checkout is unavailable.' }, { status: 503 });
  }
}
