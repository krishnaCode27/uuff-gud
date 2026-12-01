'use client';

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { useEffect, useState, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';
import { ShopifyIcon } from '@/components/ui/ShopifyIcon';
import { validateShopifyProductUrl } from '@/config/shopify';

interface ShopifyOrderButtonProps {
  url: string | null;
  productName?: string;
  compact?: boolean;
  className?: string;
  label?: string;
}

export function ShopifyOrderButton({
  url,
  productName,
  compact = false,
  className = '',
  label = 'Order via Shopify',
}: ShopifyOrderButtonProps) {
  const prefersReducedMotion = useReducedMotion();
  const [redirecting, setRedirecting] = useState(false);

  const safeUrl = url ? validateShopifyProductUrl(url) : null;

  // Clear overlay if user navigates back from Shopify via browser bfcache
  useEffect(() => {
    function handlePageShow() {
      setRedirecting(false);
    }
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, []);

  function handleClick(e: MouseEvent<HTMLAnchorElement>) {
    if (!safeUrl) {
      e.preventDefault();
      return;
    }
    // Allow modifier-key new-tab clicks to behave natively
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      return;
    }
    e.preventDefault();
    if (redirecting) return;

    setRedirecting(true);
    const delay = prefersReducedMotion ? 120 : 780;
    window.setTimeout(() => {
      window.location.assign(safeUrl);
    }, delay);
  }

  if (!safeUrl) {
    return (
      <button
        type="button"
        disabled
        aria-disabled="true"
        title="Shopify product link unavailable"
        className={`inline-flex cursor-not-allowed items-center justify-center gap-2 rounded-full bg-[#1f3a2b]/35 font-semibold text-[#f6f8f1]/80 ${
          compact
            ? 'min-h-[38px] w-full px-3 py-2 text-[11px] sm:text-xs'
            : 'min-h-[46px] w-full px-5 py-3 text-sm'
        } ${className}`}
      >
        <ShopifyIcon className={compact ? 'h-4 w-4 opacity-70' : 'h-5 w-5 opacity-70'} />
        <span>{label}</span>
      </button>
    );
  }

  return (
    <>
      <motion.a
        href={safeUrl}
        onClick={handleClick}
        whileHover={prefersReducedMotion ? undefined : { y: -1.5, scale: 1.01 }}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
        className={`group relative inline-flex items-center justify-center overflow-hidden rounded-full bg-gradient-to-r from-[#173524] via-[#1f4d34] to-[#173524] font-bold text-[#f6f8f1] shadow-[0_8px_20px_-6px_rgba(23,53,36,0.55)] ring-2 ring-[#95BF47]/70 transition-all hover:shadow-[0_10px_24px_-6px_rgba(149,191,71,0.55)] hover:ring-[#95BF47] ${
          compact
            ? 'min-h-[38px] w-full gap-1.5 px-2.5 py-2 text-[11px] sm:min-h-[42px] sm:px-3.5 sm:text-xs'
            : 'min-h-[48px] w-full gap-2 px-5 py-3 text-sm'
        } ${className}`}
      >
        {/* Subtle animated shine sweep */}
        {!prefersReducedMotion && (
          <motion.span
            aria-hidden="true"
            animate={{ x: ['-130%', '220%'] }}
            transition={{
              duration: 2.8,
              repeat: Infinity,
              repeatDelay: 3.2,
              ease: 'easeInOut',
            }}
            className="pointer-events-none absolute inset-y-0 left-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/20 to-transparent"
          />
        )}

        <ShopifyIcon
          className={compact ? 'relative z-10 h-6 w-6' : 'relative z-10 h-7 w-7'}
        />
        <span className="relative z-10 truncate">{label}</span>
        <span
          className={`relative z-10 shrink-0 rounded-full bg-[#95BF47] font-extrabold uppercase tracking-wide text-[#0f2417] shadow-2xs ${
            compact
              ? 'px-1.5 py-0.5 text-[8px] sm:text-[9px]'
              : 'px-2 py-0.5 text-[10px]'
          }`}
        >
          Recommended
        </span>
        {!compact && (
          <ArrowRight className="relative z-10 h-4 w-4 shrink-0 text-[#d8f3a5] transition-transform duration-200 group-hover:translate-x-0.5" />
        )}
      </motion.a>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {redirecting && (
              <motion.div
                key="shopify-redirect-loader"
                role="status"
                aria-live="polite"
                aria-label="Redirecting to official Shopify store"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
                className="fixed inset-0 z-[140] flex flex-col items-center justify-center bg-[#14291d]/95 px-6 text-[#f6f8f1] backdrop-blur-md"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(149,191,71,0.22)_0%,rgba(20,41,29,0)_64%)]"
                />

                <div className="relative flex flex-col items-center text-center">
                  {/* Rotating Shopify-green & amber ring */}
                  <div className="relative flex h-28 w-28 items-center justify-center">
                    <motion.span
                      aria-hidden="true"
                      animate={{ scale: [1, 1.15, 1], opacity: [0.45, 0.1, 0.45] }}
                      transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                      className="absolute inset-0 rounded-full border-2 border-[#95BF47]/50"
                    />
                    <motion.span
                      aria-hidden="true"
                      animate={{ rotate: 360 }}
                      transition={{ duration: 0.95, repeat: Infinity, ease: 'linear' }}
                      className="absolute inset-1 rounded-full border-[3.5px] border-transparent border-t-[#95BF47] border-r-[#f7c873]"
                    />
                    <motion.div
                      initial={{ scale: 0.85, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.25 }}
                      className="flex h-24 w-24 items-center justify-center rounded-full bg-white p-4 shadow-2xl"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/icons/shopify.png"
                        alt="Shopify"
                        className="h-full w-full object-contain"
                      />
                    </motion.div>
                  </div>

                  <p className="mt-5 font-display text-xl font-semibold text-white sm:text-2xl">
                    Opening Official Shopify Store…
                  </p>
                  {productName && (
                    <p className="mt-1.5 max-w-xs truncate text-xs font-medium text-[#d8f3a5] sm:text-sm">
                      {productName}
                    </p>
                  )}

                  {/* Progress Bar */}
                  <div className="mt-5 h-1.5 w-48 overflow-hidden rounded-full bg-white/15 sm:w-56">
                    <motion.div
                      initial={{ x: '-100%' }}
                      animate={{ x: '0%' }}
                      transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full w-full rounded-full bg-gradient-to-r from-[#95BF47] via-[#d8f3a5] to-[#f7c873]"
                    />
                  </div>

                  <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#dce9d5]/85">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#95BF47]" />
                    Secure Shopify Checkout · Trideva Naturals
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
