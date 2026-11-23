'use client';

import React, { useRef, useEffect, useState } from 'react';
import { motion, useScroll, useTransform, useSpring, useReducedMotion } from 'framer-motion';

// ─── Cinematic Section Reveal ───────────────────────────────────────────────
// Wraps any section with a scroll-triggered reveal (fade + lift).
// Use `variant` to control animation style.

type RevealVariant = 'fadeUp' | 'fadeIn' | 'slideLeft' | 'slideRight' | 'scale';

interface ScrollRevealProps {
  children: React.ReactNode;
  variant?: RevealVariant;
  delay?: number;
  duration?: number;
  threshold?: number;
  className?: string;
  once?: boolean;
}

const REVEAL_VARIANTS = {
  fadeUp: {
    hidden: { opacity: 0, y: 48 },
    visible: { opacity: 1, y: 0 },
  },
  fadeIn: {
    hidden: { opacity: 0 },
    visible: { opacity: 1 },
  },
  slideLeft: {
    hidden: { opacity: 0, x: -48 },
    visible: { opacity: 1, x: 0 },
  },
  slideRight: {
    hidden: { opacity: 0, x: 48 },
    visible: { opacity: 1, x: 0 },
  },
  scale: {
    hidden: { opacity: 0, scale: 0.94 },
    visible: { opacity: 1, scale: 1 },
  },
};

export function ScrollReveal({
  children,
  variant = 'fadeUp',
  delay = 0,
  duration = 0.7,
  threshold = 0.12,
  className,
  once = true,
}: ScrollRevealProps) {
  const shouldReduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (shouldReduce) { setIsVisible(true); return; }
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          if (once) observer.unobserve(el);
        } else if (!once) {
          setIsVisible(false);
        }
      },
      { threshold }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold, once, shouldReduce]);

  return (
    <motion.div
      ref={ref}
      className={className}
      initial="hidden"
      animate={isVisible ? 'visible' : 'hidden'}
      variants={REVEAL_VARIANTS[variant]}
      transition={{
        duration,
        delay,
        ease: [0.21, 0.47, 0.32, 0.98],
      }}
    >
      {children}
    </motion.div>
  );
}

// ─── Stagger Children Container ───────────────────────────────────────────────
// When in view, staggers the animation of immediate children.

interface StaggerContainerProps {
  children: React.ReactNode;
  staggerDelay?: number;
  initialDelay?: number;
  className?: string;
  threshold?: number;
}

export function StaggerContainer({
  children,
  staggerDelay = 0.1,
  initialDelay = 0,
  className,
  threshold = 0.1,
}: StaggerContainerProps) {
  const shouldReduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (shouldReduce) { setIsVisible(true); return; }
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.unobserve(el);
        }
      },
      { threshold }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold, shouldReduce]);

  return (
    <motion.div
      ref={ref}
      className={className}
      initial="hidden"
      animate={isVisible ? 'visible' : 'hidden'}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: staggerDelay,
            delayChildren: initialDelay,
          },
        },
      }}
    >
      {children}
    </motion.div>
  );
}

// Child item for use inside StaggerContainer
export function StaggerItem({
  children,
  className,
  variant = 'fadeUp',
}: {
  children: React.ReactNode;
  className?: string;
  variant?: RevealVariant;
}) {
  return (
    <motion.div
      className={className}
      variants={{
        hidden: REVEAL_VARIANTS[variant].hidden,
        visible: {
          ...REVEAL_VARIANTS[variant].visible,
          transition: { duration: 0.6, ease: [0.21, 0.47, 0.32, 0.98] },
        },
      }}
    >
      {children}
    </motion.div>
  );
}

// ─── Parallax Float ────────────────────────────────────────────────────────────
// Wraps a child with a vertical scroll parallax offset.

interface ParallaxFloatProps {
  children: React.ReactNode;
  speed?: number; // 0.1 = slow, 0.5 = fast
  className?: string;
}

export function ParallaxFloat({ children, speed = 0.2, className }: ParallaxFloatProps) {
  const shouldReduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [`${speed * 80}px`, `-${speed * 80}px`]);
  const smoothY = useSpring(y, { stiffness: 100, damping: 30, mass: 0.8 });

  if (shouldReduce) {
    return <div ref={ref} className={className}>{children}</div>;
  }

  return (
    <motion.div ref={ref} style={{ y: smoothY }} className={className}>
      {children}
    </motion.div>
  );
}

// ─── Cinematic Section Wrapper ─────────────────────────────────────────────────
// Drop-in wrapper for page sections — handles the horizon glow, divider, and reveal.

interface CinematicSectionProps {
  children: React.ReactNode;
  id?: string;
  className?: string;
  withGlow?: boolean;
  glowColor?: string;
  revealVariant?: RevealVariant;
  revealDelay?: number;
}

export function CinematicSection({
  children,
  id,
  className = '',
  withGlow = false,
  glowColor = 'rgba(41,172,122,0.18)',
  revealVariant = 'fadeUp',
  revealDelay = 0,
}: CinematicSectionProps) {
  return (
    <section id={id} className={`relative overflow-hidden ${className}`}>
      {withGlow && (
        <div
          aria-hidden
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            background: `radial-gradient(ellipse 80% 50% at 50% 100%, ${glowColor}, transparent 70%)`,
          }}
        />
      )}
      <ScrollReveal variant={revealVariant} delay={revealDelay}>
        {children}
      </ScrollReveal>
    </section>
  );
}

// ─── Scroll-Linked Progress Highlight ─────────────────────────────────────────
// A thin accent line that grows from left as the user scrolls the section into view.

export function ScrollProgressLine({ color = '#29AC7A' }: { color?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const scaleX = useSpring(useTransform(scrollYProgress, [0.1, 0.5], [0, 1]), {
    stiffness: 60,
    damping: 20,
  });

  return (
    <div ref={ref} style={{ position: 'relative', height: '2px', background: 'rgba(255,255,255,0.06)', borderRadius: '2px', overflow: 'hidden' }}>
      <motion.div
        style={{
          position: 'absolute',
          inset: 0,
          background: color,
          transformOrigin: 'left',
          scaleX,
        }}
      />
    </div>
  );
}

// ─── Text Word-by-Word Reveal ──────────────────────────────────────────────────
// Splits a headline string and animates each word in staggered.

interface WordRevealProps {
  text: string;
  className?: string;
  stagger?: number;
  delay?: number;
  threshold?: number;
}

export function WordReveal({ text, className, stagger = 0.06, delay = 0, threshold = 0.2 }: WordRevealProps) {
  const shouldReduce = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (shouldReduce) { setIsVisible(true); return; }
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) { setIsVisible(true); observer.unobserve(el); }
      },
      { threshold }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold, shouldReduce]);

  const words = text.split(' ');

  return (
    <span ref={ref} className={className} aria-label={text} style={{ display: 'inline' }}>
      {words.map((word, i) => (
        <span key={i} style={{ display: 'inline-block', overflow: 'hidden', verticalAlign: 'bottom', marginRight: '0.28em' }}>
          <motion.span
            style={{ display: 'inline-block' }}
            initial={{ y: '100%', opacity: 0 }}
            animate={isVisible ? { y: '0%', opacity: 1 } : { y: '100%', opacity: 0 }}
            transition={{
              duration: 0.55,
              delay: delay + i * stagger,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            {word}
          </motion.span>
        </span>
      ))}
    </span>
  );
}
