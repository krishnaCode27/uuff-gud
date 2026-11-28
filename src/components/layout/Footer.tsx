'use client';

import { motion } from 'framer-motion';
import { ArrowUp, Check, Share2, ShoppingBag } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import {
  EASE_ORGANIC,
  VIEWPORT_CONFIG,
} from '@/components/motion/MotionPrimitives';
import { site } from '@/data/site';

export function Footer() {
  const [shared, setShared] = useState(false);

  async function handleShare() {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${site.brand} – ${site.tagline}`,
          text: site.slogan,
          url,
        });
        return;
      }
      if (url && navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        setShared(true);
        setTimeout(() => setShared(false), 2500);
      }
    } catch {
      // Ignore cancelled share sheet
    }
  }

  return (
    <motion.footer
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT_CONFIG}
      transition={{ duration: 0.55, ease: EASE_ORGANIC }}
      className="bg-[#70452b] px-4 py-10 text-[#f6f2e7] sm:px-6 sm:py-12"
    >
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 md:flex-row">
        <div className="text-center md:text-left">
          <Link href="/" className="inline-flex items-center gap-3 hover:opacity-95">
            <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border border-white/25 bg-[#f6f2e7] shadow-xs">
              <Image
                src={site.logo}
                alt={`${site.brand} logo`}
                fill
                sizes="40px"
                className="object-cover"
              />
            </span>
            <span className="font-display text-base font-bold sm:text-lg">
              {site.brand} – {site.tagline}
            </span>
          </Link>
          <p className="mt-1 text-sm text-[#f6f2e7]/80">{site.slogan}</p>
          <p className="mt-1 text-xs text-[#f6f2e7]/65">
            Crafted by {site.owner}
          </p>
        </div>

        {/* Touch-friendly (44x44px) action icons */}
        <div className="flex items-center gap-3">
          <motion.div whileTap={{ scale: 0.94 }}>
            <Link
              href="/#order"
              aria-label="Go to How to Order"
              title="How to Order"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-[#f6f2e7] transition-all duration-200 active:bg-white/25 md:hover:-translate-y-0.5 md:hover:bg-white/20"
            >
              <ShoppingBag className="h-4 w-4" />
            </Link>
          </motion.div>

          <motion.button
            type="button"
            onClick={handleShare}
            whileTap={{ scale: 0.94 }}
            aria-label="Share or copy website link"
            title={shared ? 'Link copied!' : 'Share website'}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-[#f6f2e7] transition-all duration-200 active:bg-white/25 md:hover:-translate-y-0.5 md:hover:bg-white/20"
          >
            {shared ? (
              <Check className="h-4 w-4 text-[#dce9d5]" />
            ) : (
              <Share2 className="h-4 w-4" />
            )}
          </motion.button>

          <motion.a
            href="#top"
            whileTap={{ scale: 0.94 }}
            aria-label="Back to top"
            title="Back to top"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-[#f6f2e7] transition-all duration-200 active:bg-white/25 md:hover:-translate-y-0.5 md:hover:bg-white/20"
          >
            <ArrowUp className="h-4 w-4" />
          </motion.a>
        </div>
      </div>
    </motion.footer>
  );
}
