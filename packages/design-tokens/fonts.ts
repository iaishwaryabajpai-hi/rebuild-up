/**
 * Rebuild Up™ Design System — Typography Tokens (Web Export)
 * Mapped from patient-mobile/src/theme/fonts.ts for web CSS usage.
 */

export const Fonts = {
  display: "'Domine', Georgia, serif",
  ui: "'Hanken Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  mono: "'JetBrains Mono', 'SF Mono', 'Fira Code', monospace",
} as const;

export const TypeScale = {
  headlineXl: { fontFamily: Fonts.display, fontWeight: 700, fontSize: '32px', lineHeight: '38px', letterSpacing: '-0.48px' },
  headlineLg: { fontFamily: Fonts.display, fontWeight: 600, fontSize: '26px', lineHeight: '32px', letterSpacing: '-0.26px' },
  headlineMd: { fontFamily: Fonts.display, fontWeight: 600, fontSize: '24px', lineHeight: '30px', letterSpacing: '-0.24px' },
  headlineSm: { fontFamily: Fonts.display, fontWeight: 600, fontSize: '20px', lineHeight: '26px' },

  titleLg: { fontFamily: Fonts.ui, fontWeight: 600, fontSize: '18px', lineHeight: '24px', letterSpacing: '-0.09px' },
  titleMd: { fontFamily: Fonts.ui, fontWeight: 600, fontSize: '16px', lineHeight: '22px' },
  titleSm: { fontFamily: Fonts.ui, fontWeight: 600, fontSize: '14px', lineHeight: '20px', letterSpacing: '0.14px' },

  bodyLg: { fontFamily: Fonts.ui, fontWeight: 400, fontSize: '16px', lineHeight: '24px' },
  bodyMd: { fontFamily: Fonts.ui, fontWeight: 400, fontSize: '14px', lineHeight: '20px' },
  bodySm: { fontFamily: Fonts.ui, fontWeight: 400, fontSize: '12px', lineHeight: '16px', letterSpacing: '0.12px' },

  labelLg: { fontFamily: Fonts.ui, fontWeight: 600, fontSize: '13px', lineHeight: '16px', letterSpacing: '0.52px' },
  labelMd: { fontFamily: Fonts.ui, fontWeight: 600, fontSize: '11px', lineHeight: '14px', letterSpacing: '0.55px' },
  labelSm: { fontFamily: Fonts.ui, fontWeight: 700, fontSize: '10px', lineHeight: '12px', letterSpacing: '0.8px' },
} as const;

export type TypeScaleToken = keyof typeof TypeScale;
