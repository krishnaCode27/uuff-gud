'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Flame, Grid2x2, Heart, ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useBag } from '@/components/bag/BagProvider';
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon';
import { site } from '@/data/site';

type SectionTab = 'flavours' | 'benefits' | 'process';

/**
 * Animated thumb-zone floating dock for smartphone shoppers on the homepage.
 * Tracks active scroll section with a gliding layoutId pill, bouncing icons,
 * and an animated Bag counter badge.
 */
export function MobileBottomBar() {
  const pathname = usePathname();
  const { totalItems, openBag, isBagOpen, bagPulseKey, mobileBagIconRef } =
    useBag();
  const [activeTab, setActiveTab] = useState<SectionTab>('flavours');

  useEffect(() => {
    if (pathname !== '/') return;

    const sectionIds: SectionTab[] = ['flavours', 'benefits', 'process'];
    const observers: IntersectionObserver[] = [];

    for (const id of sectionIds) {
      const el = document.getElementById(id);
      if (!el) continue;
      const obs = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              setActiveTab(id);
            }
          }
        },
        { rootMargin: '-35% 0px -45% 0px', threshold: 0.01 }
      );
      obs.observe(el);
      observers.push(obs);
    }

    return () => {
      for (const obs of observers) obs.disconnect();
    };
  }, [pathname]);

  if (pathname !== '/' || isBagOpen) return null;

  const cleanNumber = site.whatsappNumber.replace(/[^\d]/g, '');
  const whatsappUrl = `https://wa.me/${cleanNumber}?text=${encodeURIComponent(
    `Hello ${site.brand} – ${site.tagline}!\n\nI would like to order your traditional Gud.`
  )}`;

  const navTabs: {
    id: SectionTab;
    href: string;
    label: string;
    Icon: typeof Grid2x2;
  }[] = [
    { id: 'flavours', href: '/#flavours', label: 'Shop', Icon: Grid2x2 },
    { id: 'benefits', href: '/#benefits', label: 'Benefits', Icon: Heart },
    { id: 'process', href: '/#process', label: 'Process', Icon: Flame },
  ];

  return (
    <motion.nav
      aria-label="Mobile quick navigation"
      initial={{ y: 80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 24, delay: 0.2 }}
      className="fixed inset-x-3 bottom-3 z-30 rounded-2xl border border-[#1f3a2b]/15 bg-[#f6f8f1]/95 px-2 py-1.5 shadow-[0_14px_34px_-6px_rgba(31,58,43,0.3)] backdrop-blur-md md:hidden"
    >
      <div className="grid grid-cols-5 items-center gap-1">
        {navTabs.map(({ id, href, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <Link
              key={id}
              href={href}
              onClick={() => setActiveTab(id)}
              className="relative flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-semibold"
            >
              {isActive && (
                <motion.span
                  layoutId="mobile-dock-pill"
                  transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                  className="absolute inset-0 rounded-xl bg-[#dce9d5]"
                />
              )}
              <motion.span
                animate={
                  isActive ? { scale: 1.15, y: -1 } : { scale: 1, y: 0 }
                }
                whileTap={{ scale: 0.86 }}
                transition={{ duration: 0.2 }}
                className="relative z-10"
              >
                <Icon
                  className={`h-4 w-4 ${
                    isActive ? 'text-[#1f3a2b]' : 'text-[#4d5f53]'
                  }`}
                />
              </motion.span>
              <span
                className={`relative z-10 ${
                  isActive ? 'text-[#1f3a2b]' : 'text-[#4d5f53]'
                }`}
              >
                {label}
              </span>
            </Link>
          );
        })}

        {/* Animated Bag Button */}
        <motion.button
          ref={mobileBagIconRef}
          type="button"
          onClick={openBag}
          whileTap={{ scale: 0.88 }}
          animate={
            bagPulseKey > 0
              ? { scale: [1, 1.18, 0.94, 1], rotate: [0, -6, 6, 0] }
              : undefined
          }
          transition={{ duration: 0.42 }}
          className="relative flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-semibold text-[#1f3a2b] active:bg-[#dce9d5]/60"
        >
          <span className="relative">
            <ShoppingBag className="h-4 w-4 text-[#4a2c14]" />
            <AnimatePresence mode="popLayout" initial={false}>
              {totalItems > 0 && (
                <motion.span
                  key={totalItems}
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.4, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 20 }}
                  className="absolute -right-2.5 -top-1.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#c8832a] px-1 text-[10px] font-bold text-[#1b1208] shadow-xs"
                >
                  {totalItems}
                </motion.span>
              )}
            </AnimatePresence>
          </span>
          <span>Bag</span>
        </motion.button>

        {/* Animated WhatsApp CTA Pill */}
        <motion.a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          whileTap={{ scale: 0.9 }}
          className="relative flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-xl bg-[#1f3a2b] text-[10px] font-semibold text-[#f6f8f1] shadow-sm"
        >
          <span className="relative">
            <WhatsAppIcon animated className="h-5 w-5" />
            <motion.span
              aria-hidden="true"
              animate={{ scale: [1, 1.8, 1], opacity: [0.85, 0, 0.85] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-[#c8832a]"
            />
          </span>
          <span>Order</span>
        </motion.a>
      </div>
    </motion.nav>
  );
}
