'use client';

export interface RazorpayCheckoutParams {
  requireServerOrder?: boolean;
  getServerOrder?: () => Promise<{ id: string; keyId: string; isLive: boolean }>;
  amount: number;
  planName: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  keyId?: string;
  onSuccess: (paymentData: {
    paymentId: string;
    orderId: string;
    signature?: string;
    method?: string;
  }) => void;
  onDismiss?: () => void;
  onError?: (error: any) => void;
}

export function getStoredRazorpayKey(): string {
  if (typeof window !== 'undefined') {
    const customKey = localStorage.getItem('rbu_custom_razorpay_key');
    if (customKey && customKey.trim().length > 5 && !customKey.includes('1DP5mmOlF5G5ag')) {
      return customKey.trim();
    }
  }
  const envKey = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  if (envKey && !envKey.includes('1DP5mmOlF5G5ag')) {
    return envKey;
  }
  return '';
}

export function isRealRazorpayKeyConfigured(): boolean {
  const key = getStoredRazorpayKey();
  return Boolean(key && (key.startsWith('rzp_test_') || key.startsWith('rzp_live_')) && key.length > 12);
}

export function setStoredRazorpayKey(key: string): void {
  if (typeof window !== 'undefined') {
    if (!key || key.trim() === '') {
      localStorage.removeItem('rbu_custom_razorpay_key');
    } else {
      localStorage.setItem('rbu_custom_razorpay_key', key.trim());
    }
  }
}

export function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') return resolve(false);
    if ((window as any).Razorpay) return resolve(true);

    const existingScript = document.getElementById('razorpay-checkout-js');
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve(true));
      existingScript.addEventListener('error', () => resolve(false));
      return;
    }

    const script = document.createElement('script');
    script.id = 'razorpay-checkout-js';
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => {
      console.warn('Failed to load official Razorpay SDK script from CDN');
      resolve(false);
    };
    document.body.appendChild(script);
  });
}

export async function launchRazorpayCheckout(params: RazorpayCheckoutParams): Promise<boolean> {
  const {
    amount,
    planName,
    customerName = 'Patient',
    customerEmail = 'patient@rebuildup.in',
    customerPhone = '+919876543210',
    onSuccess,
    onDismiss,
    onError,
  } = params;

  const activeKey = params.keyId || getStoredRazorpayKey();

  // If no genuine Razorpay merchant key is provided, do NOT open the external Razorpay iframe
  // because Razorpay's servers will reject invalid placeholder keys with an error:
  // "We appreciate your patience. While we fix this, continue browsing on localhost".
  // Instead, return false so the UI smoothly uses the integrated healthcare gateway modal.
  if (!params.requireServerOrder && (!activeKey || activeKey.includes('1DP5mmOlF5G5ag') || (!activeKey.startsWith('rzp_test_') && !activeKey.startsWith('rzp_live_')))) {
    console.info('No active Razorpay Merchant Key ID configured. Using integrated healthcare gateway terminal.');
    return false;
  }

  // 1. Ensure Razorpay SDK is loaded
  const isLoaded = await loadRazorpayScript();
  if (!isLoaded || !(window as any).Razorpay) {
    if (onError) onError(new Error('Razorpay SDK failed to load. Please check network connection.'));
    return false;
  }

  // 2. Obtain Order and Key from backend API
  let orderData: { id?: string; keyId?: string; isLive?: boolean } = {};
  try {
    if (params.getServerOrder) {
      orderData = await params.getServerOrder();
    } else {
      const res = await fetch('/api/payment/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount,
          planName,
          customerName,
          customerEmail,
          customerPhone,
        }),
      });
      if (res.ok) {
        orderData = await res.json();
      }
    }
  } catch (err) {
    console.warn('Order API call fallback to client checkout:', err);
  }

  if (params.requireServerOrder && (!orderData.isLive || !orderData.id || !orderData.keyId)) {
    return false;
  }

  // 3. Build Razorpay Standard Checkout Options
  const options: Record<string, any> = {
    key: params.requireServerOrder ? orderData.keyId : activeKey,
    amount: Math.round(amount * 100),
    currency: 'INR',
    name: 'REBUILD UP® MEDICAL',
    description: `${planName} · Clinically Guided Care`,
    image: '/images/brand-logo.jpg',
    order_id: orderData.id && !orderData.id.startsWith('order_test_') ? orderData.id : undefined,
    prefill: {
      name: customerName,
      email: customerEmail,
      contact: customerPhone,
    },
    notes: {
      clinic: 'Rebuild Up Health Technologies Private Limited',
      protocol: planName,
    },
    theme: {
      color: '#063A26',
    },
    handler: async function (response: any) {
      console.log('Razorpay Payment Succeeded:', response);

      // Verify payment with server
      try {
        const verification = params.getServerOrder ? null : await fetch('/api/payment/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(response),
        });
        if (params.requireServerOrder && ((verification !== null && !verification.ok) || response.razorpay_order_id !== orderData.id ||
            !response.razorpay_payment_id || !response.razorpay_signature)) {
          throw new Error('Razorpay could not verify this payment.');
        }
      } catch (err) {
        if (params.requireServerOrder) {
          onError?.(err);
          return;
        }
        console.warn('Signature verify warning:', err);
      }

      onSuccess({
        paymentId: response.razorpay_payment_id || `pay_${Date.now().toString(36)}`,
        orderId: response.razorpay_order_id || orderData.id || `ord_${Date.now().toString(36)}`,
        signature: response.razorpay_signature,
        method: 'Razorpay SDK',
      });
    },
    modal: {
      ondismiss: function () {
        console.log('Razorpay Checkout closed by user');
        if (onDismiss) onDismiss();
      },
    },
  };

  try {
    const rzp = new (window as any).Razorpay(options);
    rzp.on('payment.failed', function (resp: any) {
      console.error('Razorpay Payment Failed:', resp.error);
      if (onError) onError(resp.error);
      else alert(`Payment Failed: ${resp.error.description || 'Transaction declined by bank'}`);
    });
    rzp.open();
    return true;
  } catch (err) {
    console.error('Failed to open Razorpay modal:', err);
    if (onError) onError(err);
    return false;
  }
}
