'use client';

import React from 'react';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'gold' | 'emerald' | 'cream';
  children: React.ReactNode;
}

export function Badge({
  variant = 'gold',
  children,
  className = '',
  ...props
}: BadgeProps) {
  const base =
    'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wider uppercase select-none';

  const variants = {
    gold: 'bg-[var(--gold)]/15 text-[var(--gold)] border border-[var(--gold)]/30',
    emerald: 'bg-[var(--accent)]/15 text-[var(--accent)] border border-[var(--accent)]/30',
    cream: 'bg-white/10 text-[var(--text-primary)] border border-white/15',
  }[variant];

  return (
    <span className={`${base} ${variants} ${className}`} {...props}>
      {children}
    </span>
  );
}
