'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { ShoppingBag, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { useBag } from '@/components/bag/BagProvider';
import { EASE_ORGANIC } from '@/components/motion/MotionPrimitives';
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon';
import { site } from '@/data/site';

const GENERAL_WHATSAPP_MESSAGE = [
  `Hello ${site.brand} – ${site.tagline}!`,
  '',
  'I have a question about your Gud products.',
  '',
  'Please help me with product details and ordering information.',
].join('\n');

export function FloatingWhatsApp() {
  const pathname = usePathname();
  const [showSetupHint, setShowSetupHint] = useState(false);
  const { isBagOpen, openBag, totalItems } = useBag();

  if (isBagOpen) return null;

  function handleClick() {
    const cleanNumber = site.whatsappNumber.replace(/[^\d]/g, '');
    if (!cleanNumber) {
      setShowSetupHint((prev) => !prev);
      return;
    }
    const url = `https://wa.me/${cleanNumber}?text=${encodeURIComponent(
      GENERAL_WHATSAPP_MESSAGE
    )}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  return (
    <div
      className={`fixed bottom-20 right-3 z-40 flex-col items-end gap-2.5 pb-[env(safe-area-inset-bottom)] sm:right-6 md:bottom-6 ${
        pathname === '/' ? 'hidden md:flex' : 'flex'
      }`}
    >
      <AnimatePresence>
        {showSetupHint && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.22, ease: EASE_ORGANIC }}
            className="w-68 rounded-2xl border border-[#70452b]/20 bg-[#f6f2e7] p-4 text-xs text-[#28352a] shadow-xl"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="font-semibold text-[#70452b]">
                WhatsApp Enquiry Setup
              </p>
              <button
                type="button"
                onClick={() => setShowSetupHint(false)}
                aria-label="Close"
                className="rounded-full p-1 text-[#28352a]/70 hover:bg-[#dce9d5]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="mt-1.5 leading-relaxed text-[#28352a]/80">
              Add your business WhatsApp number in{' '}
              <code className="rounded bg-white px-1 py-0.5">
                src/data/site.ts
              </code>{' '}
              to enable direct WhatsApp chat.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link
                href="/#order"
                onClick={() => setShowSetupHint(false)}
                className="inline-flex min-h-[34px] items-center rounded-full bg-[#70452b] px-3 py-1 text-[11px] font-semibold text-[#f6f2e7]"
              >
                Order Form
              </Link>
              {totalItems > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setShowSetupHint(false);
                    openBag();
                  }}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-[#dce9d5] px-3 py-1 text-[11px] font-semibold text-[#28352a]"
                >
                  <ShoppingBag className="h-3 w-3" />
                  View Bag ({totalItems})
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="group relative flex items-center">
        {/* Desktop hover tooltip */}
        <span
          role="tooltip"
          className="pointer-events-none mr-3 hidden whitespace-nowrap rounded-full border border-[#70452b]/15 bg-[#28352a] px-3.5 py-1.5 text-xs font-medium text-[#f6f2e7] opacity-0 shadow-md transition-opacity duration-200 md:block md:group-hover:opacity-100"
        >
          Order or ask us on WhatsApp
        </span>

        <motion.button
          type="button"
          onClick={handleClick}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.94 }}
          aria-label="Order or ask us on WhatsApp"
          className="relative flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] p-1 shadow-xl ring-2 ring-white/80 transition-transform duration-200 md:h-15 md:w-15"
        >
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full border-2 border-[#25D366]/70"
            animate={{ scale: [1, 1.32, 1], opacity: [0.7, 0, 0.7] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
          />
          <WhatsAppIcon animated className="relative z-10 h-full w-full" />
        </motion.button>
      </div>
    </div>
  );
}

