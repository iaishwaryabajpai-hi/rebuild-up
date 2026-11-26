'use client';

import type { PointerEvent, ReactNode } from 'react';
import { useReducedMotion, motion } from 'framer-motion';
import styles from './patient-bento.module.css';

export function FeatCard({ title, description, children, wide, href }: { title: string; description: string; children: ReactNode; wide?: boolean; href: string }) {
  const reduced = useReducedMotion();
  function tilt(event: PointerEvent<HTMLAnchorElement>) {
    if (reduced || event.pointerType !== 'mouse') return;
    const card = event.currentTarget;
    const bounds = card.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    card.style.setProperty('--pitch', `${-5 * y}deg`);
    card.style.setProperty('--yaw', `${5 * x}deg`);
  }
  return <motion.a onPointerMove={tilt} href={href} className={wide ? styles.wide : styles.card} initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }}>
    <h2>{title}</h2><p>{description}</p><div className={styles.visual}>{children}</div>
  </motion.a>;
}
export function AgentBentoGrid({children}: {children: ReactNode}) {
  return <div className={styles.grid}>{children}</div>;
}
