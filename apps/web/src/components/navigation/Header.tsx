'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';

export interface HeaderProps {
  activeRoute?: string;
}

export function Header({ activeRoute }: HeaderProps = {}) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    // Check if user is logged in
    try {
      const stored = localStorage.getItem('rebuildup_user');
      if (stored) {
        setCurrentUser(JSON.parse(stored));
      }
    } catch (e) {
      // ignore
    }

    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 left-0 right-0 h-20 z-50 transition-all duration-300 ${
        isScrolled
          ? 'bg-[#040805]/90 backdrop-blur-md border-b border-white/[0.08] shadow-[0_8px_32px_rgba(0,0,0,0.5)]'
          : 'bg-transparent border-b border-transparent'
      }`}
      role="banner"
    >
      <div className="max-w-[1240px] xl:max-w-[1320px] h-full mx-auto px-6 sm:px-10 lg:px-12 flex items-center justify-between">
        {/* Brand Lockup: Uploaded Official Sculptural Emblem + Wordmark */}
        <Link
          href="/"
          className="inline-flex items-center gap-3.5 text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 rounded-sm"
          aria-label="REBUILD UP Home"
        >
          <div className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl overflow-hidden border border-white/20 shadow-[0_2px_12px_rgba(0,0,0,0.5)] flex-shrink-0 bg-[#032D1C]">
            <Image
              src="/images/rebuild-up-logo.png"
              alt="REBUILD UP Emblem"
              fill
              sizes="40px"
              className="object-cover"
              priority
            />
          </div>
          <span className="font-sans font-bold text-[17px] sm:text-[18px] tracking-[0.18em] text-white uppercase select-none">
            REBUILD UP®
          </span>
        </Link>

        {/* Right Navigation: Login / Sign Up Actions */}
        <div className="flex items-center gap-3 sm:gap-4">
          {currentUser ? (
            <>
              <Link
                href="/orders"
                className="text-xs sm:text-sm font-medium tracking-wide text-[#FAF8F5]/80 hover:text-white transition-colors px-3 py-2 rounded-full hover:bg-white/[0.06]"
              >
                Orders
              </Link>
              <Link
                href="/care"
                className="inline-flex items-center gap-2 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full text-xs font-semibold bg-[#29AC7A]/15 border border-[#29AC7A]/35 text-[#9EC490] hover:bg-[#29AC7A]/25 transition-all"
              >
                <span className="w-2 h-2 rounded-full bg-[#29AC7A] animate-pulse" />
                <span>{currentUser.profile?.firstName || 'My Care'}</span>
              </Link>
            </>
          ) : (
            <Link
              href="/login"
              className="text-xs sm:text-sm font-medium tracking-wide text-[#FAF8F5]/80 hover:text-white transition-colors px-3 py-2 rounded-full hover:bg-white/[0.06]"
            >
              Log In
            </Link>
          )}

          <Link
            href="/checkout"
            className="inline-flex items-center gap-1.5 sm:gap-2 px-4 py-2 sm:px-5 sm:py-2.5 rounded-full text-xs sm:text-sm font-semibold tracking-wide bg-[#FAF8F5] text-[#041F14] hover:bg-white shadow-[0_4px_16px_rgba(0,0,0,0.25)] transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <span>Start Program</span>
            <span className="text-xs">→</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
