'use client';

import React from 'react';

export interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  interactive?: boolean;
  highlighted?: boolean;
}

export function GlassCard({
  children,
  interactive = false,
  highlighted = false,
  className = '',
  ...props
}: GlassCardProps) {
  const baseStyles =
    'rounded-card backdrop-blur-xl transition-all duration-300 relative overflow-hidden';

  const variantStyles = highlighted
    ? 'bg-[var(--surface-2)] border border-[var(--accent)]/40 shadow-[0_20px_60px_rgba(10,74,49,0.4)]'
    : 'bg-[var(--surface-1)] border border-white/[0.08] shadow-[0_12px_40px_rgba(0,0,0,0.4)]';

  const interactiveStyles = interactive
    ? 'hover:-translate-y-1 hover:border-[var(--accent)]/30 hover:shadow-[0_24px_60px_rgba(4,8,5,0.6)] cursor-pointer'
    : '';

  return (
    <div
      className={`${baseStyles} ${variantStyles} ${interactiveStyles} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
