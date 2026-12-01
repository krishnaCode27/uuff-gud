'use client';

import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowDown } from 'lucide-react';
import Image from 'next/image';
import { useRef } from 'react';
import { ShopifyOrderButton } from '@/components/ui/ShopifyOrderButton';
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon';
import { getShopifyStoreUrl } from '@/config/shopify';
import { site } from '@/data/site';

const ease = [0.22, 1, 0.36, 1] as const;

const MARQUEE_ITEMS = [
  '100% Pure Sugarcane',
  'Traditional Open-Pan Kadhai',
  'No Artificial Preservatives',
  `FSSAI Lic. ${site.fssai}`,
  'Crafted in Small Batches',
  '7 Authentic Indian Flavours',
] as const;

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
    <div className="bg-[#f6f8f1]">
      <section
        ref={sectionRef}
        aria-label={`${site.brand} – ${site.tagline}`}
        className="relative flex min-h-[60vw] items-end overflow-hidden bg-[#f6f8f1] sm:min-h-[72svh] md:min-h-[86svh]"
      >
        {/* Full-bleed bright hero artwork with smooth entrance + scroll parallax */}
        <motion.div
          style={reduce ? undefined : { y: bgY }}
          initial={reduce ? false : { scale: 1.06, opacity: 0.85 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.35, ease }}
          className="pointer-events-none absolute inset-0 z-0"
        >
          <Image
            src="/images/hero/hero-banner-mix.jpg"
            alt={`${site.brand} – ${site.tagline} Pure Jaggery`}
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
        </motion.div>

        {/* Subtle golden floating particles on desktop */}
        {!reduce && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[1] hidden overflow-hidden sm:block"
          >
            <motion.span
              animate={{ y: [0, -18, 0], opacity: [0.35, 0.75, 0.35] }}
              transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute left-[14%] top-[22%] h-2 w-2 rounded-full bg-[#c8832a]/60 blur-[0.5px]"
            />
            <motion.span
              animate={{ y: [0, -24, 0], opacity: [0.3, 0.7, 0.3] }}
              transition={{
                duration: 7,
                delay: 1.4,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className="absolute left-[48%] top-[16%] h-2.5 w-2.5 rounded-full bg-[#f6f8f1]/70 blur-[0.5px]"
            />
            <motion.span
              animate={{ y: [0, -16, 0], opacity: [0.35, 0.7, 0.35] }}
              transition={{
                duration: 6.2,
                delay: 2.5,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className="absolute right-[12%] top-[28%] h-2 w-2 rounded-full bg-[#c8832a]/65 blur-[0.5px]"
            />
          </div>
        )}

        {/* Light bottom-only vignette for crisp button readability */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-32 bg-gradient-to-t from-[#1f3a2b]/65 via-[#1f3a2b]/20 to-transparent sm:h-36"
        />

        {/* Animated CTA dock at the bottom */}
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.3, ease }}
          className="relative z-10 mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-4 pb-4 pt-14 sm:px-6 sm:pb-7"
        >
          <div className="flex w-full flex-wrap items-center justify-center gap-3 sm:w-auto sm:justify-start sm:gap-4">
            <motion.a
              href="#flavours"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.96 }}
              className="btn bg-[#1f3a2b] text-[#f6f8f1] shadow-lg hover:bg-[#4a2c14]"
            >
              Shop 7 flavours
              <motion.span
                animate={reduce ? undefined : { y: [0, 3, 0] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
              >
                <ArrowDown className="h-4 w-4" />
              </motion.span>
            </motion.a>
            <ShopifyOrderButton
              url={getShopifyStoreUrl()}
              allowStoreRoot
              productName="Trideva Naturals Official Shopify Store"
              className="w-full sm:w-auto"
            />
            <motion.a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.96 }}
              className="btn btn-amber shadow-lg"
            >
              <WhatsAppIcon className="h-4 w-4" />
              Order on WhatsApp
            </motion.a>
          </div>
        </motion.div>
      </section>

      {/* Smooth infinite heritage marquee ribbon */}
      <div className="overflow-hidden border-y border-[#1f3a2b]/12 bg-[#1f3a2b] py-2.5 text-[#dce9d5]">
        <div className="animate-uufff-marquee flex items-center gap-8 text-xs font-medium tracking-wide sm:text-sm">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <span key={`${item}-${idx}`} className="inline-flex shrink-0 items-center gap-3">
              <span className="h-1.5 w-1.5 rounded-full bg-[#c8832a]" />
              {item}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
