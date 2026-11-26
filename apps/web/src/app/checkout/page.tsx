'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import CarePage from '../care/page';
import ProductCheckout from './ProductCheckout';

function Checkout() {
  const params = useSearchParams();
  return params.get('plan') === 'pouch' ? <ProductCheckout /> : <CarePage />;
}

export default function CheckoutPage() {
  return <Suspense fallback={<p>Loading checkout…</p>}><Checkout /></Suspense>;
}
