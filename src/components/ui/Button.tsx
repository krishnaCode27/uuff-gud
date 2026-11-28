'use client';

import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { EASE_ORGANIC } from '@/components/motion/MotionPrimitives';

interface ButtonProps {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  type?: 'button' | 'submit' | 'reset';
  variant?: 'primary' | 'secondary' | 'outline';
  pulse?: boolean;
  className?: string;
  ariaLabel?: string;
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:
    'bg-[#24492e] text-[#f6f2e7] shadow-sm active:bg-[#1a3722] md:hover:bg-[#1a3722] md:hover:shadow-md',
  secondary:
    'bg-[#70452b] text-[#f6f2e7] shadow-sm active:bg-[#5c3721] md:hover:bg-[#5c3721] md:hover:shadow-md',
  outline:
    'border border-[#70452b]/30 bg-[#fffdf8] text-[#28352a] active:bg-white md:hover:border-[#70452b]/60 md:hover:bg-white',
};

/**
 * Reusable organic-motion button with 44px+ touch targets and subtle desktop elevation.
 */
export function Button({
  children,
  href,
  onClick,
  type = 'button',
  variant = 'primary',
  pulse = false,
  className = '',
  ariaLabel,
}: ButtonProps) {
  const baseClass = `relative inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold tracking-wide transition-all duration-300 md:hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#70452b] ${VARIANT_CLASSES[variant]} ${className}`;

  const content = (
    <>
      {pulse && (
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full border border-[#70452b]/40"
          animate={{ scale: [1, 1.06, 1], opacity: [0.5, 0, 0.5] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}
      <span className="relative z-10 inline-flex items-center gap-2">
        {children}
      </span>
    </>
  );

  if (href) {
    return (
      <motion.a
        href={href}
        aria-label={ariaLabel}
        whileTap={{ scale: 0.98 }}
        transition={{ duration: 0.2, ease: EASE_ORGANIC }}
        className={baseClass}
      >
        {content}
      </motion.a>
    );
  }

  return (
    <motion.button
      type={type}
      onClick={onClick}
      aria-label={ariaLabel}
      whileTap={{ scale: 0.98 }}
      transition={{ duration: 0.2, ease: EASE_ORGANIC }}
      className={baseClass}
    >
      {content}
    </motion.button>
  );
}
