'use client';

import { motion } from 'framer-motion';
import { Check, ShoppingBag } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { useBag } from '@/components/bag/BagProvider';
import { EASE_ORGANIC } from '@/components/motion/MotionPrimitives';
import type { Flavour } from '@/data/products';

interface ProductCardProps {
  item: Flavour;
  priority?: boolean;
}

export function ProductCard({ item, priority = false }: ProductCardProps) {
  const { addToBag } = useBag();
  const [justAdded, setJustAdded] = useState(false);
  const imageBoxRef = useRef<HTMLDivElement>(null);

  function handleAddToBag() {
    const rect = imageBoxRef.current?.getBoundingClientRect() ?? null;
    addToBag(item, 1, rect);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1200);
  }

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-[#70452b]/12 bg-white/90 p-2.5 shadow-xs transition-all duration-300 sm:p-4 md:hover:-translate-y-1 md:hover:border-[#70452b]/25 md:hover:shadow-md">
      <Link
        href={`/products/${item.slug}`}
        className="block focus-visible:rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#70452b]"
      >
        <div
          ref={imageBoxRef}
          className="relative aspect-[4/4.2] w-full overflow-hidden rounded-xl bg-[#f4e8d2]"
        >
          <Image
            src={item.image}
            alt={`${item.name} 1 kg pouch`}
            fill
            priority={priority}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover object-center transition-transform duration-500 ease-out md:group-hover:scale-105"
          />
        </div>

        <h3 className="mt-2.5 line-clamp-2 min-h-[2.4rem] font-display text-sm font-semibold leading-snug text-[#28352a] transition-colors sm:mt-3 sm:min-h-[2.8rem] sm:text-base md:group-hover:text-[#70452b]">
          {item.name}
        </h3>

        <div className="mt-1.5 flex items-center justify-between gap-1">
          <span className="text-sm font-bold text-[#70452b] sm:text-base">
            ₹{item.price}/kg
          </span>
          <span className="text-[11px] font-medium text-[#5a6658] underline-offset-2 md:group-hover:underline">
            View Details
          </span>
        </div>
      </Link>

      <motion.button
        type="button"
        onClick={handleAddToBag}
        whileTap={{ scale: 0.96 }}
        transition={{ duration: 0.16, ease: EASE_ORGANIC }}
        className={`mt-2.5 inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold tracking-wide transition-colors duration-200 sm:mt-3 sm:text-sm ${
          justAdded
            ? 'bg-[#2f6f44] text-white'
            : 'bg-[#70452b] text-[#f6f2e7] active:bg-[#5c3721] md:hover:bg-[#5c3721]'
        }`}
      >
        {justAdded ? (
          <>
            <Check className="h-3.5 w-3.5 shrink-0" />
            Added!
          </>
        ) : (
          <>
            <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
            Add to Bag
          </>
        )}
      </motion.button>
    </article>
  );
}
