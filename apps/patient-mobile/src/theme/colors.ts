/**
 * Rebuild Up Design System — Color Tokens
 * Source: Stitch MCP Project #3952673279913247904 (Gen-2 Forest Green variant)
 *
 * Organized by Material Design 3 semantic layers.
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

  // ══════════════════════════════════════════════════════════════════════
  // Domain-Specific Semantic Colors (from Design System MD)
  // ══════════════════════════════════════════════════════════════════════

  /** Nutrition / Caloric Intake / Energy Expenditure */
  marigold: '#C98A2E',

  /** Hydration / Fluid balances */
  sky: '#4C9FE0',

  /** Kinematics / Steps / Range of Motion / PT */
  violet: '#6C63C9',

  /** Recovery goals / Adherence / Positive trajectories */
  sage: '#4F7A5C',

  /** Critical alerts / Triage breaches / Emergency. Same as error. */
  brick: '#B3231C',

  /** Deep grounding ink for legacy views */
  ink: '#10243E',

  /** Secondary text, icons, headers (legacy) */
  slate: '#3D4B5C',

  /** Clinical Teal (legacy Gen-1 secondary) */
  clinicalTeal: '#0E7C7B',

  /** Substrate neutral for clinical data (legacy) */
  mist: '#EEF3F5',

  /** Warm Paper canvas (legacy Gen-1 surface) */
  warmPaper: '#FAF8F4',
} as const;

export type ColorToken = keyof typeof Colors;
