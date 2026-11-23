'use client';

import React from 'react';
import Link from 'next/link';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'accent' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  href?: string;
  arrow?: boolean;
  icon?: React.ReactNode;
  children: React.ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  href,
  arrow = false,
  icon,
  className = '',
  children,
  ...props
}: ButtonProps) {
  const baseStyles =
    'group inline-flex items-center justify-center font-sans rounded-pill font-semibold transition-all duration-200 cursor-pointer select-none active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2';

  const sizeStyles = {
    sm: 'text-xs px-4 py-2 gap-1.5',
    md: 'text-sm px-6 py-3.5 gap-2',
    lg: 'text-base px-8 py-4 gap-2.5',
  }[size];

  const variantStyles = {
    primary:
      'bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-[#FFFFFF] hover:-translate-y-[1px] shadow-[0_4px_20px_rgba(0,0,0,0.3)]',
    accent:
      'bg-[var(--accent)] text-[#FAF8F5] hover:bg-[#34BE88] hover:-translate-y-[1px] shadow-[0_4px_20px_rgba(41,172,122,0.35)]',
    ghost:
      'bg-transparent text-[var(--text-primary)] border border-white/25 hover:border-white hover:bg-white/5 hover:-translate-y-[1px]',
  }[variant];

  const content = (
    <>
      {icon && <span className="flex-shrink-0">{icon}</span>}
      <span>{children}</span>
      {arrow && (
        <span className="inline-block transition-transform duration-200 group-hover:translate-x-1">
          →
        </span>
      )}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className={`${baseStyles} ${sizeStyles} ${variantStyles} ${className}`}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      className={`${baseStyles} ${sizeStyles} ${variantStyles} ${className}`}
      {...props}
    >
      {content}
    </button>
  );
}
