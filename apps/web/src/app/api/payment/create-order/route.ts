import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { amount, planName, customerName, customerEmail, customerPhone } = body;

    const keyId = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    const receipt = `rcpt_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 6)}`;
    const amountInPaise = Math.round((Number(amount) || 11499) * 100);

    // If live/test Razorpay API credentials exist, invoke official Razorpay Orders API
    if (keyId && keySecret && !keyId.includes('test_placeholder')) {
      const basicAuth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const response = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Basic ${basicAuth}`,
        },
        body: JSON.stringify({
          amount: amountInPaise,
          currency: 'INR',
          receipt,
          notes: {
            plan: planName || 'Rebuild Up Core Protocol',
            customer: customerName || 'Patient',
            phone: customerPhone || '',
            email: customerEmail || '',
          },
        }),
      });

      const orderData = await response.json();
      if (!response.ok) {
        return NextResponse.json({ error: orderData.error?.description || 'Razorpay order creation failed' }, { status: response.status });
      }

      return NextResponse.json({
        id: orderData.id,
        amount: orderData.amount,
        currency: orderData.currency,
        keyId,
        isLive: true,
      });
    }

    // Standard fallback / dev mode: generate realistic Razorpay order payload
    const testOrderId = `order_${Date.now().toString(36)}${Math.random().toString(36).substring(2, 8)}`;
    return NextResponse.json({
      id: testOrderId,
      amount: amountInPaise,
      currency: 'INR',
      keyId: keyId || 'rzp_test_1DP5mmOlF5G5ag',
      isLive: false,
      receipt,
      notes: {
        plan: planName || 'Complete Starter Care Program',
        customer: customerName || 'Patient',
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
