'use client';

import { useEffect } from 'react';

// Lenis smooth scroll initializer.
// Add <SmoothScroll /> once at the top of your layout or root page.
// Lenis is loaded from the package; if not installed, it degrades gracefully.

export function SmoothScroll() {
  useEffect(() => {
    let lenis: any = null;
    let raf: number;

    async function init() {
      try {
        const { default: Lenis } = await import('lenis');
        lenis = new Lenis({
          duration: 1.1,
          easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
          wheelMultiplier: 0.85,
          touchMultiplier: 1.4,
          infinite: false,
        });

        function loop(time: number) {
          lenis.raf(time);
          raf = requestAnimationFrame(loop);
        }
        raf = requestAnimationFrame(loop);
      } catch {
        // Lenis not installed — native scroll is fine
        console.info('Lenis not found, using native scroll');
      }
    }

    init();

    return () => {
      cancelAnimationFrame(raf);
      lenis?.destroy();
    };
  }, []);

  return null;
}
