import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const API_BASE = process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:4000/api/v1';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const doctorId = searchParams.get('doctorId') || '';
    let response;
    try {
      response = await fetch(`${API_BASE}/checkout/doctor-slots?doctorId=${doctorId}`, {
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
      });
    } catch (netErr) {
      response = await fetch(`http://127.0.0.1:4000/api/v1/checkout/doctor-slots?doctorId=${doctorId}`, {
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
      });
    }

    const data = await response.json();
    if (!response.ok) {
      return NextResponse.json({ error: data.message || 'Failed to fetch slots' }, { status: response.status });
    }

    return NextResponse.json(data);
  } catch (error: any) {
    console.error('doctor-slots route error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
