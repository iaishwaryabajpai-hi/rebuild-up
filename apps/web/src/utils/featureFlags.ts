/**
 * REBUILD UP® Feature Flags & Analytics Utilities
 * Manages A/B test variants and exposure tracking compliant with PRD v4.0.
 */

export type HeroVariant = 'A' | 'B';

const VARIANT_STORAGE_KEY = 'rebuildup_hero_variant';
const EXPOSURE_STORAGE_KEY = 'rebuildup_hero_exposure_logged';

/**
 * Determine the active hero variant:
 * 1. URL search param `?v=a` or `?v=b` (highest priority)
 * 2. Local storage persistent preference
 * 3. Default fallback ('A')
 */
export function getActiveHeroVariant(defaultVariant: HeroVariant = 'A'): HeroVariant {
  if (typeof window === 'undefined') {
    return defaultVariant;
  }

  try {
    const params = new URLSearchParams(window.location.search);
    const paramVariant = params.get('v')?.toUpperCase();
    if (paramVariant === 'A' || paramVariant === 'B') {
      localStorage.setItem(VARIANT_STORAGE_KEY, paramVariant);
      return paramVariant;
    }

    const stored = localStorage.getItem(VARIANT_STORAGE_KEY)?.toUpperCase();
    if (stored === 'A' || stored === 'B') {
      return stored as HeroVariant;
    }
  } catch {
    // Graceful fallback if storage/URL access fails
  }

  return defaultVariant;
}

/**
 * Explicitly set the hero variant
 */
export function setHeroVariant(variant: HeroVariant): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(VARIANT_STORAGE_KEY, variant);
  } catch {
    // Ignore storage errors in private browsing
  }
}

/**
 * Log hero section exposure for A/B testing
 * Ensures each variant exposure is recorded without blocking or throwing
 */
export function logHeroExposure(variant: HeroVariant): void {
  if (typeof window === 'undefined') return;

  try {
    const sessionKey = `${EXPOSURE_STORAGE_KEY}_${variant}`;
    const alreadyLogged = sessionStorage.getItem(sessionKey);

    if (!alreadyLogged) {
      sessionStorage.setItem(sessionKey, 'true');

      // Dispatch custom analytics event
      if (typeof window.dispatchEvent === 'function') {
        window.dispatchEvent(
          new CustomEvent('rebuildup:analytics', {
            detail: {
              event: 'hero_exposure',
              variant,
              timestamp: new Date().toISOString(),
            },
          })
        );
      }

      // Log in development console
      if (process.env.NODE_ENV !== 'production') {
        console.info(`[Analytics] Hero Exposure Logged: Variant ${variant}`);
      }
    }
  } catch {
    // Silent fail
  }
}
