'use client';

import React, { useEffect, useState } from 'react';
import { motion, useSpring, useReducedMotion } from 'framer-motion';

/**
 * CinematicBackground:
 * Renders a unified, continuous luxury ambient backdrop across the entire page:
 * 1. Deep Obsidian #040805 foundation throughout
 * 2. Drifting emerald and champagne gold ambient light orbs with gentle breathing physics
 * 3. Soft cursor-following ambient glow
 * 4. Subtle filmic noise / starlight texture
 */
export function CinematicBackground() {
  const shouldReduceMotion = useReducedMotion();
  const [mousePos, setMousePos] = useState({ x: -500, y: -500 });
  const [isClient, setIsClient] = useState(false);

  // Smooth springs for cursor glow follower
  const springX = useSpring(-500, { damping: 40, stiffness: 120 });
  const springY = useSpring(-500, { damping: 40, stiffness: 120 });

  useEffect(() => {
    setIsClient(true);
    if (shouldReduceMotion) return;

    const handleMouseMove = (e: MouseEvent) => {
      springX.set(e.clientX);
      springY.set(e.clientY);
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [shouldReduceMotion, springX, springY]);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden bg-[#040805]"
    >
      {/* ── Base Dark Obsidian Gradient ── */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#040805] via-[#050D08] to-[#040805]" />

      {/* ── Ambient Floating Orb 1: Emerald Horizon (Top-Right) ── */}
      <motion.div
        animate={
          shouldReduceMotion
            ? undefined
            : {
                x: [0, 40, -20, 0],
                y: [0, -60, 30, 0],
                scale: [1, 1.15, 0.95, 1],
              }
        }
        transition={{
          duration: 18,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute top-[8%] -right-[10%] w-[700px] h-[700px] rounded-full opacity-20 blur-[130px]"
        style={{
          background: 'radial-gradient(circle, rgba(41,172,122,0.45) 0%, transparent 70%)',
        }}
      />

      {/* ── Ambient Floating Orb 2: Champagne Gold (Mid-Left) ── */}
      <motion.div
        animate={
          shouldReduceMotion
            ? undefined
            : {
                x: [0, -30, 50, 0],
                y: [0, 50, -40, 0],
                scale: [1, 0.9, 1.1, 1],
              }
        }
        transition={{
          duration: 22,
          repeat: Infinity,
          ease: 'easeInOut',
          delay: 2,
        }}
        className="absolute top-[42%] -left-[12%] w-[800px] h-[800px] rounded-full opacity-15 blur-[150px]"
        style={{
          background: 'radial-gradient(circle, rgba(198,167,103,0.35) 0%, transparent 70%)',
        }}
      />

      {/* ── Ambient Floating Orb 3: Deep Forest Emerald (Lower-Right) ── */}
      <motion.div
        animate={
          shouldReduceMotion
            ? undefined
            : {
                x: [0, 30, -40, 0],
                y: [0, -40, 30, 0],
                scale: [1, 1.1, 0.95, 1],
              }
        }
        transition={{
          duration: 25,
          repeat: Infinity,
          ease: 'easeInOut',
          delay: 4,
        }}
        className="absolute top-[75%] -right-[8%] w-[850px] h-[850px] rounded-full opacity-20 blur-[160px]"
        style={{
          background: 'radial-gradient(circle, rgba(41,172,122,0.38) 0%, transparent 70%)',
        }}
      />

      {/* ── Subtle Interactive Cursor Ambient Glow Follower ── */}
      {isClient && !shouldReduceMotion && (
        <motion.div
          style={{
            x: springX,
            y: springY,
            translateX: '-50%',
            translateY: '-50%',
          }}
          className="absolute w-[600px] h-[600px] rounded-full opacity-20 blur-[140px] pointer-events-none"
          aria-hidden="true"
        >
          <div
            className="w-full h-full rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(41,172,122,0.28) 0%, rgba(198,167,103,0.08) 40%, transparent 70%)',
            }}
          />
        </motion.div>
      )}

      {/* ── Micro Grid Hairlines for Architectural Depth ── */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `linear-gradient(rgba(255, 255, 255, 0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, 0.1) 1px, transparent 1px)`,
          backgroundSize: '120px 120px',
        }}
      />
    </div>
  );
}
