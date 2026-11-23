'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Home,
  Activity,
  Package,
  Sparkles,
  MapPin,
  ArrowRight,
} from 'lucide-react';

interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: React.ReactNode;
}

const navItems: NavItem[] = [
  { id: 'home', label: 'Home', href: '/', icon: <Home size={18} /> },
  { id: 'program', label: 'Program', href: '/program', icon: <Activity size={18} /> },
  { id: 'products', label: 'Products', href: '/products', icon: <Package size={18} /> },
  { id: 'unboxing', label: 'The Kit', href: '/unboxing', icon: <Sparkles size={18} /> },
  { id: 'science', label: 'Science', href: '/science', icon: <Activity size={18} /> },
];

export function FloatingDock({
  currentSection,
}: {
  currentSection?: string;
}) {
  const pathname = usePathname();
  const [isVisible, setIsVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<string>('home');

  useEffect(() => {
    // Detect active tab from pathname or current section prop
    if (currentSection) {
      setActiveTab(currentSection);
    } else if (pathname === '/products') {
      setActiveTab('products');
    } else if (pathname === '/program') {
      setActiveTab('program');
    } else if (pathname === '/unboxing') {
      setActiveTab('unboxing');
    } else if (pathname === '/science') {
      setActiveTab('science');
    } else {
      setActiveTab('home');
    }
  }, [pathname, currentSection]);

  useEffect(() => {
    const handleScroll = () => {
      // Hidden while scrollY < 350px, fades in afterwards
      if (window.scrollY >= 350) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <nav
      aria-label="Floating Navigation Dock"
      className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-50 transition-all duration-300 ${
        isVisible
          ? 'opacity-100 translate-y-0 pointer-events-auto'
          : 'opacity-0 translate-y-6 pointer-events-none'
      }`}
    >
      {/* Desktop Floating Pill Dock */}
      <div className="hidden sm:flex items-center gap-1 p-1.5 rounded-pill bg-[var(--surface-1)] backdrop-blur-xl border border-white/[0.12] shadow-[0_16px_40px_rgba(0,0,0,0.6)]">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <Link
              key={item.id}
              href={item.href}
              onClick={() => setActiveTab(item.id)}
              className={`relative px-4 py-2 text-xs font-semibold rounded-pill transition-colors duration-200 select-none focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2 ${
                isActive ? 'text-[var(--text-primary)] font-bold' : 'text-white/70 hover:text-white'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              {isActive && (
                <motion.div
                  layoutId="activeDockTab"
                  className="absolute inset-0 bg-white/12 rounded-pill -z-10 shadow-sm border border-white/[0.08]"
                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                />
              )}
              {item.label}
            </Link>
          );
        })}

        {/* Signature Cream Pill "Start" Button (Exact Hero Theme Match) */}
        <Link
          href="/checkout"
          className="ml-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FAF8F5] text-[#041F14] text-xs font-semibold transition-all duration-200 hover:bg-white hover:scale-[1.03] active:scale-[0.98] shadow-[0_4px_16px_rgba(0,0,0,0.35)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
        >
          <span>Start Program</span>
          <ArrowRight size={13} className="transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>

      {/* Mobile 5-Icon Bar with 48px Touch Targets */}
      <div className="flex sm:hidden items-center justify-around w-[92vw] max-w-[380px] h-16 px-2 rounded-pill bg-[var(--surface-1)] backdrop-blur-xl border border-white/[0.14] shadow-[0_16px_40px_rgba(0,0,0,0.7)]">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <Link
              key={item.id}
              href={item.href}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center min-w-[48px] min-h-[48px] px-2 py-1 rounded-pill transition-colors select-none ${
                isActive ? 'text-[var(--accent)] font-bold' : 'text-white/60 hover:text-white'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              <div className="relative">
                {item.icon}
                {isActive && (
                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-[var(--accent)] rounded-full" />
                )}
              </div>
              <span className="text-[10px] tracking-tight mt-1">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
