'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { Award } from 'lucide-react';

interface BestsellerBadgeProps {
  variant?: 'ribbon' | 'pill';
  className?: string;
}

/**
 * Flipkart-inspired teal-emerald Bestseller badge.
 * - `ribbon`: Top-left corner ribbon on product cards with subtle shine sweep.
 * - `pill`: Inline badge for product detail pages.
 */
export function BestsellerBadge({
  variant = 'ribbon',
  className = '',
}: BestsellerBadgeProps) {
  const prefersReducedMotion = useReducedMotion();

  if (variant === 'pill') {
    return (
      <span
        className={`relative inline-flex items-center gap-1.5 overflow-hidden rounded-[4px] bg-gradient-to-r from-[#008c8c] to-[#00a098] px-2.5 py-1 text-[11px] font-bold tracking-wide text-white shadow-xs ${className}`}
      >
        <Award className="h-3.5 w-3.5 shrink-0" />
        <span>Bestseller</span>
      </span>
    );
  }

  return (
    <div
      className={`pointer-events-none absolute left-0 top-2.5 z-10 flex items-center ${className}`}
    >
      <div
        className="relative flex items-center gap-1 overflow-hidden bg-gradient-to-r from-[#007f7f] via-[#00968f] to-[#00a89e] py-1 pl-2.5 pr-3.5 text-[10px] font-bold tracking-wide text-white shadow-md sm:py-1 sm:pl-3 sm:pr-4 sm:text-[11px]"
        style={{
          clipPath: 'polygon(0 0, 100% 0, 90% 50%, 100% 100%, 0 100%)',
        }}
      >
        <Award className="h-3 w-3 shrink-0 text-[#d8fffb]" />
        <span>Bestseller</span>

        {!prefersReducedMotion && (
          <motion.span
            aria-hidden="true"
            animate={{ x: ['-120%', '220%'] }}
            transition={{
              duration: 2.6,
              repeat: Infinity,
              repeatDelay: 2.8,
              ease: 'easeInOut',
            }}
            className="absolute inset-y-0 left-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/35 to-transparent"
          />
        )}
      </div>
    </div>
  );
}
