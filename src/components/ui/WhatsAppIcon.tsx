'use client';

import { motion, useReducedMotion } from 'framer-motion';
import Image from 'next/image';

export function WhatsAppIcon({
  className = 'h-5 w-5',
  animated = false,
}: {
  className?: string;
  animated?: boolean;
}) {
  const reduce = useReducedMotion();

  if (animated && !reduce) {
    return (
      <motion.span
        animate={{ scale: [1, 1.08, 1] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
        className={`relative inline-flex shrink-0 overflow-hidden rounded-full bg-[#25D366] shadow-xs ${className}`}
      >
        <Image
          src="/images/icons/whatsapp.png"
          alt=""
          fill
          sizes="48px"
          className="object-cover"
        />
      </motion.span>
    );
  }

  return (
    <span
      className={`relative inline-flex shrink-0 overflow-hidden rounded-full bg-[#25D366] ${className}`}
    >
      <Image
        src="/images/icons/whatsapp.png"
        alt=""
        fill
        sizes="48px"
        className="object-cover"
      />
    </span>
  );
}
