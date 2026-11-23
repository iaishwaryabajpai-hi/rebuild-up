'use client';

import React from 'react';

export interface EyebrowProps {
  children: React.ReactNode;
  className?: string;
  withLine?: boolean;
}

export function Eyebrow({
  children,
  className = '',
  withLine = true,
}: EyebrowProps) {
  return (
    <div className={`flex items-center gap-3.5 ${className}`}>
      <span className="font-sans text-[11px] sm:text-xs font-semibold tracking-[0.22em] text-[#E2DFD8] uppercase">
        {children}
      </span>
      {withLine && (
        <span
          className="h-[1px] w-10 sm:w-12 bg-white/35 flex-shrink-0"
          aria-hidden="true"
        />
      )}
    </div>
  );
}
