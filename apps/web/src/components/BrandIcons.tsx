import React from 'react';

type IconProps = {
  size?: number | string;
  color?: string;
  className?: string;
  style?: React.CSSProperties;
};

// Rebuild Up Sculptural Leaf Emblem
export function BrandGlyph({ size = 24, className = '', style, ...props }: IconProps) {
  const pixelSize = typeof size === 'number' ? size : parseInt(String(size), 10) || 24;
  return (
    <span
      className={`inline-flex items-center justify-center rounded-xl overflow-hidden flex-shrink-0 shadow-sm border border-white/15 bg-[#032D1C] ${className}`}
      style={{ width: pixelSize, height: pixelSize, ...style }}
    >
      <img
        src="/images/rebuild-up-logo.png"
        alt="REBUILD UP"
        className="w-full h-full object-cover"
        style={{ width: pixelSize, height: pixelSize }}
      />
    </span>
  );
}

// Line-art Syringe tilted at 45 degrees
export function SyringeIcon({ size = 22, color = 'currentColor', ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="m18 2 4 4" />
      <path d="m17 7 3-3" />
      <path d="M19 9 8.7 19.3c-1 1-2.5 1-3.4 0l-.6-.6c-1-1-1-2.5 0-3.4L15 5" />
      <path d="m9 11 4 4" />
      <path d="m5 19-3 3" />
      <path d="m14 4 6 6" />
    </svg>
  );
}

// Line-art Bowl with nutrition grains
export function BowlIcon({ size = 22, color = 'currentColor', ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M4 11h16a8 8 0 0 1-8 8 8 8 0 0 1-8-8z" />
      <path d="M9 19v2h6v-2" />
      <path d="M7 8c1.5-2 3-2 5 0 2-2 3.5-2 5 0" />
    </svg>
  );
}

// Line-art Dumbbell
export function DumbbellIcon({ size = 22, color = 'currentColor', ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M14.4 14.4 9.6 9.6" />
      <path d="M18.657 21.485a2 2 0 1 1-2.829-2.828l.707-.707a2 2 0 1 1 2.829 2.828z" />
      <path d="m21.5 18.7-2.8-2.8" />
      <path d="M8.172 11a2 2 0 1 1-2.829-2.828l.707-.708a2 2 0 1 1 2.829 2.829z" />
      <path d="m5.3 8.2-2.8-2.8" />
      <path d="m3.9 6.8 4.3-4.3a2 2 0 0 1 2.8 0l1.4 1.4a2 2 0 0 1 0 2.8l-4.3 4.3" />
      <path d="m11.6 14.5 4.3-4.3a2 2 0 0 1 2.8 0l1.4 1.4a2 2 0 0 1 0 2.8l-4.3 4.3" />
    </svg>
  );
}

// Line-art Infinity Loop
export function InfinityIcon({ size = 22, color = 'currentColor', ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M18.178 8c5.096 0 5.096 8 0 8-5.095 0-7.267-8-12.362-8-5.096 0-5.096 8 0 8 5.095 0 7.267-8 12.362-8z" />
    </svg>
  );
}

// Line-art Bar Chart
export function BarChartIcon({ size = 22, color = 'currentColor', ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M12 20V10" />
      <path d="M18 20V4" />
      <path d="M6 20v-4" />
    </svg>
  );
}

