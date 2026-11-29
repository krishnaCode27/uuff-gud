'use client';

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import Image from 'next/image';
import { useEffect, useState } from 'react';

const SESSION_KEY = 'uufff_intro_shown';

export function SiteLoader() {
  const prefersReducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion) return;

    try {
      if (sessionStorage.getItem(SESSION_KEY) === '1') {
        return;
      }
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      // Ignore storage errors in private browsing
    }

    let timer: number | undefined;
    const raf = window.requestAnimationFrame(() => {
      setVisible(true);
      timer = window.setTimeout(() => {
        setVisible(false);
      }, 950);
    });

    return () => {
      window.cancelAnimationFrame(raf);
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [prefersReducedMotion]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="uufff-site-loader"
          role="status"
          aria-live="polite"
          aria-label="Loading UUFFF – Dil Se Delicious"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.02 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[#1f3a2b] px-6 text-[#f6f8f1]"
        >
          {/* Warm ambient radial glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(226,154,59,0.22)_0%,rgba(31,58,43,0)_62%)]"
          />

          <div className="relative flex flex-col items-center">
            {/* Rotating golden-amber sugarcane ring around logo */}
            <div className="relative flex h-28 w-28 items-center justify-center sm:h-32 sm:w-32">
              <motion.span
                aria-hidden="true"
                animate={{ scale: [1, 1.14, 1], opacity: [0.35, 0.08, 0.35] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute inset-0 rounded-full border border-[#e29a3b]/50"
              />
              <motion.span
                aria-hidden="true"
                animate={{ rotate: 360 }}
                transition={{ duration: 1.15, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-1 rounded-full border-[3px] border-transparent border-t-[#e29a3b] border-r-[#f7c873]/70"
              />
              <motion.div
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="relative h-20 w-20 overflow-hidden rounded-full border-2 border-[#f7c873]/70 bg-[#f6f2e7] shadow-2xl sm:h-24 sm:w-24"
              >
                <Image
                  src="/images/logo/uufff-logo.jpg"
                  alt="UUFFF Logo"
                  fill
                  priority
                  sizes="96px"
                  className="object-cover"
                />
              </motion.div>
            </div>

            {/* Brand typography */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.12 }}
              className="mt-5 text-center"
            >
              <p className="font-display text-2xl font-medium tracking-wide text-[#f6f8f1] sm:text-3xl">
                UUFFF
              </p>
              <p className="mt-1 text-xs font-semibold uppercase tracking-[0.26em] text-[#f7c873]">
                Dil Se Delicious
              </p>
            </motion.div>

            {/* Animated jaggery-amber progress bar */}
            <div className="mt-5 h-1.5 w-44 overflow-hidden rounded-full bg-white/15 sm:w-52">
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: '0%' }}
                transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                className="h-full w-full rounded-full bg-gradient-to-r from-[#c8832a] via-[#f7c873] to-[#e29a3b]"
              />
            </div>

            <p className="mt-2.5 text-[11px] font-medium text-[#dce9d5]/75">
              Crafting Pure Open-Pan Gud…
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
