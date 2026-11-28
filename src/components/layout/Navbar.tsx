'use client';

import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
} from 'framer-motion';
import { Menu, MessageCircle, ShoppingBag, X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useBag } from '@/components/bag/BagProvider';
import { EASE_ORGANIC } from '@/components/motion/MotionPrimitives';
import { site } from '@/data/site';

const NAV_LINKS = [
  { label: 'Flavours', href: '/#flavours' },
  { label: 'Benefits', href: '/#benefits' },
  { label: 'Process', href: '/#process' },
  { label: 'Our Story', href: '/#story' },
  { label: 'Order', href: '/#order' },
] as const;

export function Navbar() {
  const router = useRouter();
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { totalItems, openBag, bagIconRef, bagPulseKey } = useBag();

  useMotionValueEvent(scrollY, 'change', (latest) => {
    const isNowScrolled = latest > 16;
    if (isNowScrolled !== scrolled) {
      setScrolled(isNowScrolled);
    }
  });

  function handleWhatsAppClick() {
    const cleanNumber = site.whatsappNumber.replace(/[^\d]/g, '');
    if (!cleanNumber) {
      setMobileOpen(false);
      router.push('/#order');
      return;
    }
    const msg = encodeURIComponent(
      `Hello ${site.brand} – ${site.tagline}!\n\nI have a question about your Gud products.\n\nPlease help me with product details and ordering information.`
    );
    window.open(
      `https://wa.me/${cleanNumber}?text=${msg}`,
      '_blank',
      'noopener,noreferrer'
    );
  }

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-300 ${
        scrolled
          ? 'border-b border-[#70452b]/15 bg-[#f6f2e7]/95 shadow-sm md:bg-[#f6f2e7]/90 md:backdrop-blur-md'
          : 'border-b border-green-900/10 bg-[#f6f2e7]/95'
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2 sm:px-6 sm:py-2.5">
        {/* Compact Brand Logo */}
        <Link
          href="/"
          onClick={() => setMobileOpen(false)}
          className="group inline-flex min-w-0 items-center gap-2 text-[#28352a]"
        >
          <span className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full border border-[#70452b]/20 bg-[#f6f2e7] shadow-xs sm:h-9 sm:w-9">
            <Image
              src={site.logo}
              alt={`${site.brand} logo`}
              fill
              sizes="36px"
              className="object-cover"
            />
          </span>
          <span className="truncate font-display text-base font-bold tracking-tight sm:text-lg">
            {site.brand}{' '}
            <span className="hidden font-sans text-xs font-normal text-[#5a6658] sm:inline sm:text-sm">
              – {site.tagline}
            </span>
          </span>
        </Link>

        {/* Right Controls: Desktop Nav + WhatsApp + Bag + Hamburger */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-0.5 md:flex"
          >
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="group relative inline-block rounded-full px-3 py-1.5 text-sm font-medium text-[#28352a]/85 transition-colors hover:text-[#70452b]"
              >
                {link.label}
                <span
                  aria-hidden="true"
                  className="absolute inset-x-3 bottom-1 h-0.5 origin-left scale-x-0 rounded-full bg-[#70452b]/70 transition-transform duration-300 ease-out group-hover:scale-x-100"
                />
              </Link>
            ))}
          </nav>

          {/* Compact WhatsApp Icon */}
          <button
            type="button"
            onClick={handleWhatsAppClick}
            aria-label="Ask or order on WhatsApp"
            title="Ask or order on WhatsApp"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#2f6f44]/25 bg-[#e8efe2] text-[#2f6f44] transition-colors active:bg-[#dce9d5] md:hover:bg-[#2f6f44] md:hover:text-white"
          >
            <MessageCircle className="h-4 w-4" />
          </button>

          {/* Animated Shopping Bag Button */}
          <motion.button
            ref={bagIconRef}
            key={`bag-btn-${bagPulseKey}`}
            type="button"
            onClick={() => {
              setMobileOpen(false);
              openBag();
            }}
            animate={
              bagPulseKey > 0
                ? { scale: [1, 1.24, 0.94, 1.05, 1], rotate: [0, -7, 7, 0] }
                : undefined
            }
            transition={{ duration: 0.48, ease: EASE_ORGANIC }}
            whileTap={{ scale: 0.94 }}
            aria-label={`Open shopping bag (${totalItems} kg)`}
            className="relative inline-flex h-10 min-w-[44px] items-center justify-center gap-1.5 rounded-full border border-[#70452b]/20 bg-white/90 px-2.5 text-[#28352a] shadow-xs transition-colors active:bg-[#dce9d5] md:hover:border-[#70452b]/40 md:hover:bg-white"
          >
            {bagPulseKey > 0 && (
              <motion.span
                aria-hidden="true"
                initial={{ scale: 0.9, opacity: 0.8 }}
                animate={{ scale: 1.7, opacity: 0 }}
                transition={{ duration: 0.5, ease: EASE_ORGANIC }}
                className="pointer-events-none absolute inset-0 rounded-full border-2 border-[#70452b]/60"
              />
            )}
            <ShoppingBag className="h-4 w-4 text-[#70452b]" />
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={totalItems}
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.6, opacity: 0 }}
                transition={{ duration: 0.2, ease: EASE_ORGANIC }}
                className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${
                  totalItems > 0
                    ? 'bg-[#70452b] text-[#f6f2e7]'
                    : 'bg-[#dce9d5] text-[#28352a]'
                }`}
              >
                {totalItems}
              </motion.span>
            </AnimatePresence>
          </motion.button>

          {/* Compact Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#70452b]/15 bg-white/85 text-[#28352a] transition-colors active:bg-[#dce9d5]/60 md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Smooth Mobile Navigation Drawer */}
      <AnimatePresence initial={false}>
        {mobileOpen && (
          <motion.nav
            aria-label="Mobile navigation"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: EASE_ORGANIC }}
            className="overflow-hidden border-t border-[#70452b]/10 bg-[#f6f2e7] md:hidden"
          >
            <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-2.5 sm:px-6">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-[42px] items-center rounded-xl px-3.5 py-2 text-sm font-medium text-[#28352a] transition-colors active:bg-[#dce9d5]/80 hover:bg-[#dce9d5]/50 hover:text-[#70452b]"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
