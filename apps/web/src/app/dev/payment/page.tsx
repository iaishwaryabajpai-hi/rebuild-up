'use client';

import React, { useState } from 'react';
import { RazorpayModal } from '../../../components/RazorpayModal';

export default function DevPaymentPage() {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <div className="min-h-screen bg-[#040805] text-white flex flex-col items-center justify-center p-8">
      <h1 className="text-xl font-bold mb-4 font-serif">Dev Payment Terminal Preview</h1>
      <button
        onClick={() => setIsOpen(true)}
        className="px-6 py-3 rounded-full bg-[var(--accent)] text-white font-bold"
      >
        Open Gateway Terminal
      </button>

      <RazorpayModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onSuccess={(data) => {
          alert(`Payment success! ID: ${data.paymentId}`);
          setIsOpen(false);
        }}
        amount={8499}
        planName="Complete Starter Care Program"
      />
    </div>
  );
}
