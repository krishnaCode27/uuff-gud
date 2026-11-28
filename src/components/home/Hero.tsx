'use client';

import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import Image from 'next/image';
import { useRef } from 'react';
import { site } from '@/data/site';

const ease = [0.22, 1, 0.36, 1] as const;

export function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });
  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '8%']);

  const cleanNumber = site.whatsappNumber.replace(/[^\d]/g, '');
  const whatsappUrl = `https://wa.me/${cleanNumber}?text=${encodeURIComponent(
    `Hello ${site.brand} – ${site.tagline}!\n\nI would like to order your traditional Gud.`
  )}`;

  return (
    <section
      ref={sectionRef}
      aria-label={`${site.brand} – ${site.tagline}`}
      className="relative flex min-h-[58vw] items-end overflow-hidden bg-[#f6f8f1] sm:min-h-[70svh] md:min-h-[88svh]"
    >
      {/* Clean, bright full-bleed hero image without dark title overlay */}
      <motion.div
        style={reduce ? undefined : { y: bgY }}
        initial={reduce ? false : { scale: 1.05, opacity: 0.85 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 1.3, ease }}
        className="pointer-events-none absolute inset-0 z-0"
      >
        <Image
          src="/images/hero/hero-banner.jpg"
          alt={`${site.brand} – ${site.tagline} Pure Jaggery`}
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
      </motion.div>

      {/* Subtle bottom-only vignette so CTA buttons stay crisp without dimming the artwork */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-36 bg-gradient-to-t from-[#1f3a2b]/60 via-[#1f3a2b]/20 to-transparent"
      />

      {/* Compact CTA buttons anchored cleanly at the bottom */}
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.35, ease }}
        className="relative z-10 mx-auto flex w-full max-w-6xl flex-wrap items-center justify-center gap-3 px-4 pb-5 pt-16 sm:justify-start sm:gap-4 sm:px-6 sm:pb-8"
      >
        <a
          href="#flavours"
          className="btn bg-[#1f3a2b] text-[#f6f8f1] shadow-lg hover:bg-[#4a2c14]"
        >
          Shop flavours
        </a>
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-amber shadow-lg"
        >
          Order on WhatsApp
        </a>
      </motion.div>
    </section>
  );
}
