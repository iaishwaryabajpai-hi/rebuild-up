
'use client';

import React from 'react';
import { motion, useReducedMotion, Variants } from 'framer-motion';

const CUBIC_EASE = [0.22, 1, 0.36, 1] as const;

interface SplitLinesProps {
  lines: (string | React.ReactNode)[];
  className?: string;
  lineClassName?: string;
  delay?: number;
  staggerDelay?: number;
  as?: 'h1' | 'h2' | 'h3' | 'div';
}

export function SplitLines({
  lines,
  className = '',
  lineClassName = '',
  delay = 0,
  staggerDelay = 0.12,
  as: Component = 'h1',
}: SplitLinesProps) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return (
      <Component className={className}>
        {lines.map((line, idx) => (
          <span key={idx} className={`block ${lineClassName}`}>
            {line}
          </span>
        ))}
      </Component>
    );
  }

  const container: Variants = {
    hidden: {},
    visible: {
      transition: {
        delayChildren: delay,
        staggerChildren: staggerDelay,
      },
    },
  };

  const lineAnim: Variants = {
    hidden: { y: '115%', opacity: 0 },
    visible: {
      y: '0%',
      opacity: 1,
      transition: {
        duration: 0.85,
        ease: CUBIC_EASE,
      },
    },
  };

  return (
    <Component className={className}>
      <motion.span
        variants={container}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        className="block"
      >
        {lines.map((line, idx) => (
          <span key={idx} className="block overflow-hidden pb-2 -mb-2">
            <motion.span variants={lineAnim} className={`block ${lineClassName}`}>
              {line}
            </motion.span>
          </span>
        ))}
      </motion.span>
    </Component>
  );
}
