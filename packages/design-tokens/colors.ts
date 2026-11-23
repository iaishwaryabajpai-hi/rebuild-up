/**
 * Rebuild Up™ Design System — Color Tokens (Web Export)
 * Identical to patient-mobile/src/theme/colors.ts
 * Single source of truth for ALL portals.
 */

export const Colors = {
  // ── Primary (Forest Green) ─────────────────────────────────────────────
  primary: '#27521E',
  onPrimary: '#FFFFFF',
  primaryContainer: '#3F6B34',
  onPrimaryContainer: '#B7EAA5',
  primaryFixed: '#BDF0AB',
  primaryFixedDim: '#A2D491',
  onPrimaryFixed: '#012200',
  onPrimaryFixedVariant: '#25501C',

  // ── Secondary (Lime Green) ─────────────────────────────────────────────
  secondary: '#326B00',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#AEF27C',
  onSecondaryContainer: '#357002',
  secondaryFixed: '#B1F57F',
  secondaryFixedDim: '#96D866',
  onSecondaryFixed: '#0B2000',
  onSecondaryFixedVariant: '#245100',

  // ── Tertiary (Sage/Muted Green) ────────────────────────────────────────
  tertiary: '#3D4C42',
  onTertiary: '#FFFFFF',
  tertiaryContainer: '#546459',
  onTertiaryContainer: '#CFE0D2',
  tertiaryFixed: '#D5E7D9',
  tertiaryFixedDim: '#BACBBD',
  onTertiaryFixed: '#101F16',
  onTertiaryFixedVariant: '#3B4A40',

  // ── Error (Clinical Alerts) ────────────────────────────────────────────
  error: '#BA1A1A',
  onError: '#FFFFFF',
  errorContainer: '#FFDAD6',
  onErrorContainer: '#93000A',

  // ── Surfaces ───────────────────────────────────────────────────────────
  surface: '#F9F9F6',
  surfaceDim: '#DADAD7',
  surfaceBright: '#F9F9F6',
  surfaceContainerLowest: '#FFFFFF',
  surfaceContainerLow: '#F4F4F1',
  surfaceContainer: '#EEEEEB',
  surfaceContainerHigh: '#E8E8E5',
  surfaceContainerHighest: '#E2E3E0',
  onSurface: '#1A1C1B',
  onSurfaceVariant: '#42493E',
  surfaceTint: '#3D6932',
  surfaceVariant: '#E2E3E0',

  // ── Inverse ────────────────────────────────────────────────────────────
  inverseSurface: '#2F312F',
  inverseOnSurface: '#F1F1EE',
  inversePrimary: '#A2D491',

  // ── Outline ────────────────────────────────────────────────────────────
  outline: '#72796D',
  outlineVariant: '#C2C9BB',

  // ── Background ─────────────────────────────────────────────────────────
  background: '#F9F9F6',
  onBackground: '#1A1C1B',

  // ── Domain-Specific Semantic Colors ────────────────────────────────────
  marigold: '#C98A2E',
  sky: '#4C9FE0',
  violet: '#6C63C9',
  sage: '#4F7A5C',
  brick: '#B3231C',
  ink: '#10243E',
  slate: '#3D4B5C',
  clinicalTeal: '#0E7C7B',
  mist: '#EEF3F5',
  warmPaper: '#FAF8F4',
  hairline: '#C7D0D6',
} as const;

export type ColorToken = keyof typeof Colors;
