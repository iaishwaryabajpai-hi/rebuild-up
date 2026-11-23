import { NextResponse } from 'next/server';

const API_BASE = process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:4000/api/v1';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    let response;
    try {
      response = await fetch(`${API_BASE}/checkout/place-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
    } catch (netErr) {
      // Fallback to 127.0.0.1 if localhost DNS resolution glitched
      response = await fetch(`http://127.0.0.1:4000/api/v1/checkout/place-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
    }

    const data = await response.json();
    if (!response.ok) {
      return NextResponse.json({ error: data.message || 'Order creation failed' }, { status: response.status });
    }

    return NextResponse.json(data);
  } catch (error: any) {
    console.error('place-order route error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
