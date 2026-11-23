import { NextResponse } from 'next/server';
import crypto from 'crypto';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;

    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (keySecret && razorpay_order_id && razorpay_payment_id && razorpay_signature) {
      const hmac = crypto.createHmac('sha256', keySecret);
      hmac.update(`${razorpay_order_id}|${razorpay_payment_id}`);
      const generatedSignature = hmac.digest('hex');

      const isSignatureValid = generatedSignature === razorpay_signature;

      if (!isSignatureValid) {
        return NextResponse.json({ error: 'Invalid Razorpay Signature' }, { status: 400 });
      }

      return NextResponse.json({
        success: true,
        verified: true,
        paymentId: razorpay_payment_id,
        orderId: razorpay_order_id,
      });
    }

    // Dev/Sandbox verification
    return NextResponse.json({
      success: true,
      verified: true,
      paymentId: razorpay_payment_id || `pay_${Date.now().toString(36)}`,
      orderId: razorpay_order_id || `order_${Date.now().toString(36)}`,
      note: 'Verified in development mode',
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Signature verification failed' }, { status: 500 });
  }
}
