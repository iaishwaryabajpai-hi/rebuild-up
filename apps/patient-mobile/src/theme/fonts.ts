import { Platform } from 'react-native';

/**
 * Rebuild Up Design System — Typography Tokens
 * Source: Stitch MCP Project #3952673279913247904
 *
 * Headlines: Domine (editorial serif)
 * Body/Labels/Titles: Hanken Grotesk (clean sans-serif)
 */
export const Fonts = {
  // ── Editorial Serif Headlines (Domine) ─────────────────────────────────
  headlineBold: Platform.select({
    web: "'Domine', Georgia, serif",
    ios: 'Domine_700Bold',
    android: 'Domine_700Bold',
    default: 'Domine_700Bold',
  }),
  headlineSemiBold: Platform.select({
    web: "'Domine', Georgia, serif",
    ios: 'Domine_600SemiBold',
    android: 'Domine_600SemiBold',
    default: 'Domine_600SemiBold',
  }),
  headlineMedium: Platform.select({
    web: "'Domine', Georgia, serif",
    ios: 'Domine_500Medium',
    android: 'Domine_500Medium',
    default: 'Domine_500Medium',
  }),
  headlineRegular: Platform.select({
    web: "'Domine', Georgia, serif",
    ios: 'Domine_400Regular',
    android: 'Domine_400Regular',
    default: 'Domine_400Regular',
  }),

  // ── Clean Sans-Serif Body (Hanken Grotesk) ─────────────────────────────
  bodyBold: Platform.select({
    web: "'Hanken Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    ios: 'HankenGrotesk_700Bold',
    android: 'HankenGrotesk_700Bold',
    default: 'HankenGrotesk_700Bold',
  }),
  bodySemiBold: Platform.select({
    web: "'Hanken Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    ios: 'HankenGrotesk_600SemiBold',
    android: 'HankenGrotesk_600SemiBold',
    default: 'HankenGrotesk_600SemiBold',
  }),
  bodyMedium: Platform.select({
    web: "'Hanken Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    ios: 'HankenGrotesk_500Medium',
    android: 'HankenGrotesk_500Medium',
    default: 'HankenGrotesk_500Medium',
  }),
  body: Platform.select({
    web: "'Hanken Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    ios: 'HankenGrotesk_400Regular',
    android: 'HankenGrotesk_400Regular',
    default: 'HankenGrotesk_400Regular',
  }),

  // ── Legacy aliases (for backward compat during migration) ──────────────
  /** @deprecated Use headlineBold */
  displayBold: Platform.select({
    web: "'Domine', Georgia, serif",
    ios: 'Domine_700Bold',
    android: 'Domine_700Bold',
    default: 'Domine_700Bold',
  }),
  /** @deprecated Use headlineSemiBold */
  displaySemiBold: Platform.select({
    web: "'Domine', Georgia, serif",
    ios: 'Domine_600SemiBold',
    android: 'Domine_600SemiBold',
    default: 'Domine_600SemiBold',
  }),
  /** @deprecated Use headlineMedium */
  displayMedium: Platform.select({
    web: "'Domine', Georgia, serif",
    ios: 'Domine_500Medium',
    android: 'Domine_500Medium',
    default: 'Domine_500Medium',
  }),
  /** @deprecated Use headlineRegular */
  displayRegular: Platform.select({
    web: "'Domine', Georgia, serif",
    ios: 'Domine_400Regular',
    android: 'Domine_400Regular',
    default: 'Domine_400Regular',
  }),
  /** @deprecated Use headlineRegular */
  displayItalic: Platform.select({
    web: "'Domine', Georgia, serif",
    ios: 'Domine_400Regular',
    android: 'Domine_400Regular',
    default: 'Domine_400Regular',
  }),
};

/**
 * Typography scale matching Stitch design tokens
 */
export const TypeScale = {
  headlineXl: { fontFamily: Fonts.headlineBold, fontSize: 44, lineHeight: 52, letterSpacing: -0.02 * 44 },
  headlineXlMobile: { fontFamily: Fonts.headlineBold, fontSize: 32, lineHeight: 38, letterSpacing: -0.015 * 32 },
  headlineLg: { fontFamily: Fonts.headlineSemiBold, fontSize: 32, lineHeight: 40, letterSpacing: -0.015 * 32 },
  headlineLgMobile: { fontFamily: Fonts.headlineSemiBold, fontSize: 26, lineHeight: 32, letterSpacing: -0.01 * 26 },
  headlineMd: { fontFamily: Fonts.headlineSemiBold, fontSize: 24, lineHeight: 30, letterSpacing: -0.01 * 24 },
  headlineSm: { fontFamily: Fonts.headlineSemiBold, fontSize: 20, lineHeight: 26 },

  titleLg: { fontFamily: Fonts.bodySemiBold, fontSize: 18, lineHeight: 24, letterSpacing: -0.005 * 18 },
  titleMd: { fontFamily: Fonts.bodySemiBold, fontSize: 16, lineHeight: 22 },
  titleSm: { fontFamily: Fonts.bodySemiBold, fontSize: 14, lineHeight: 20, letterSpacing: 0.01 * 14 },

  bodyLg: { fontFamily: Fonts.body, fontSize: 16, lineHeight: 24 },
  bodyMd: { fontFamily: Fonts.body, fontSize: 14, lineHeight: 20 },
  bodySm: { fontFamily: Fonts.body, fontSize: 12, lineHeight: 16, letterSpacing: 0.01 * 12 },

  labelLg: { fontFamily: Fonts.bodySemiBold, fontSize: 13, lineHeight: 16, letterSpacing: 0.04 * 13 },
  labelMd: { fontFamily: Fonts.bodySemiBold, fontSize: 11, lineHeight: 14, letterSpacing: 0.05 * 11 },
  labelSm: { fontFamily: Fonts.bodyBold, fontSize: 10, lineHeight: 12, letterSpacing: 0.08 * 10 },
} as const;
