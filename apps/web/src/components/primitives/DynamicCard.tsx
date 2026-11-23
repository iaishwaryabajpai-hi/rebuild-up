'use client';

import React, { useRef, useState, useEffect } from 'react';
import { motion, useSpring, useTransform, useScroll, useReducedMotion } from 'framer-motion';

export interface DynamicCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  enableTilt?: boolean;
  enableFloat?: boolean;
  floatDelay?: number;
  floatDistance?: number;
  floatDuration?: number;
  parallaxSpeed?: number; // Differential scroll parallax: -0.05 to +0.05
  highlighted?: boolean;
  glowColor?: string;
  onClick?: () => void;
}

/**
 * DynamicCard: High-performance 3D interactive block with:
 * 1. 3D cursor tilt with spring physics (rotateX, rotateY)
 * 2. Radial spotlight following the cursor
 * 3. Organic idle floating animation (optional)
 * 4. Scroll-linked differential parallax depth
 */
export function DynamicCard({
  children,
  className = '',
  enableTilt = true,
  enableFloat = false,
  floatDelay = 0,
  floatDistance = 6,
  floatDuration = 5,
  parallaxSpeed = 0,
  highlighted = false,
  glowColor = 'rgba(41, 172, 122, 0.16)',
  onClick,
  style,
  ...props
}: DynamicCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();

  // Mouse spotlight coords (px within card)
  const [spotlightPos, setSpotlightPos] = useState({ x: -1000, y: -1000 });
  const [isHovered, setIsHovered] = useState(false);

  // Smooth springs for tilt
  const springConfig = { damping: 20, stiffness: 180, mass: 0.6 };
  const tiltX = useSpring(0, springConfig); // rotateX
  const tiltY = useSpring(0, springConfig); // rotateY

  // Scroll parallax
  const { scrollYProgress } = useScroll({
    target: cardRef,
    offset: ['start end', 'end start'],
  });
  const scrollYTransform = useTransform(
    scrollYProgress,
    [0, 1],
    [parallaxSpeed * 60, -parallaxSpeed * 60]
  );
  const smoothParallaxY = useSpring(scrollYTransform, { damping: 25, stiffness: 120 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (shouldReduceMotion || !enableTilt) return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setSpotlightPos({ x, y });

    // Normalized to -0.5 .. +0.5
    const normX = x / rect.width - 0.5;
    const normY = y / rect.height - 0.5;

    // Apply tilt angles: max ±6 deg
    tiltX.set(-normY * 10);
    tiltY.set(normX * 10);
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    tiltX.set(0);
    tiltY.set(0);
    setSpotlightPos({ x: -1000, y: -1000 });
  };

  const baseBorder = highlighted
    ? 'border-[var(--accent)]/50 shadow-[0_20px_60px_rgba(41,172,122,0.22)]'
    : 'border-white/[0.08] hover:border-white/20 shadow-[0_12px_40px_rgba(0,0,0,0.5)]';

  const baseBg = highlighted
    ? 'bg-gradient-to-b from-[#0A4A31]/90 to-[#063A26]/80'
    : 'bg-gradient-to-b from-white/[0.05] to-white/[0.02] backdrop-blur-xl';

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      style={{
        rotateX: shouldReduceMotion ? 0 : tiltX,
        rotateY: shouldReduceMotion ? 0 : tiltY,
        y: shouldReduceMotion ? 0 : smoothParallaxY,
        transformStyle: 'preserve-3d',
        ...style,
      }}
      animate={
        enableFloat && !shouldReduceMotion && !isHovered
          ? {
              y: [0, -floatDistance, 0],
              transition: {
                duration: floatDuration,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: floatDelay,
              },
            }
          : undefined
      }
      className={`group relative rounded-card border ${baseBorder} ${baseBg} transition-colors duration-300 overflow-hidden ${className}`}
      {...(props as any)}
    >
      {/* 1. Dynamic Cursor Spotlight Glow */}
      {!shouldReduceMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-px rounded-card transition-opacity duration-300"
          style={{
            opacity: isHovered ? 1 : 0,
            background: `radial-gradient(420px circle at ${spotlightPos.x}px ${spotlightPos.y}px, ${glowColor}, transparent 70%)`,
          }}
        />
      )}

      {/* 2. Top-edge subtle hairline reflection */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-50 group-hover:opacity-100 transition-opacity duration-300"
      />

      {/* 3. Card Content (elevated in 3D) */}
      <div className="relative z-10 w-full h-full" style={{ transform: 'translateZ(12px)' }}>
        {children}
      </div>
    </motion.div>
  );
}
