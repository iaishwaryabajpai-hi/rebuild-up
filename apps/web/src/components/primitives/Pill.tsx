'use client';

import React from 'react';

export interface PillProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'accent' | 'active' | 'gold';
  children: React.ReactNode;
}

export function Pill({
  variant = 'default',
  children,
  className = '',
  ...props
}: PillProps) {
  const base =
    'inline-flex items-center gap-1.5 px-3 py-1 rounded-pill text-xs font-semibold tracking-wide select-none transition-colors duration-200';

  const variants = {
    default: 'bg-white/10 text-white/80 border border-white/10',
    accent: 'bg-[var(--accent)]/15 text-[var(--accent)] border border-[var(--accent)]/30',
    active: 'bg-[var(--text-primary)] text-[var(--bg-base)] font-bold shadow-sm',
    gold: 'bg-[var(--gold)]/15 text-[var(--gold)] border border-[var(--gold)]/30',
  }[variant];

  return (
    <span className={`${base} ${variants} ${className}`} {...props}>
      {children}
    </span>
  );
}
