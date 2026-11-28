'use client';

import { motion } from 'framer-motion';
import { useState } from 'react';
import { CardGrid } from '@/components/MotionKit';
import { ProductCard } from '@/components/products/ProductCard';
import { flavours } from '@/data/products';

type FilterCategory = 'all' | 'classic' | 'nuts' | 'seeds';

const FILTERS: { id: FilterCategory; label: string }[] = [
  { id: 'all', label: 'All (7)' },
  { id: 'classic', label: 'Classic' },
  { id: 'nuts', label: 'Nut Rich' },
  { id: 'seeds', label: 'Dry Fruit & Seeds' },
];

export function Flavours() {
  const [filter, setFilter] = useState<FilterCategory>('all');

  const visibleFlavours = flavours.filter((item) => {
    if (filter === 'all') return true;
    if (filter === 'classic') return item.slug === 'original';
    if (filter === 'nuts') {
      return ['badam', 'kaju', 'akhrot', 'pista'].includes(item.slug);
    }
    return ['mixed-dry-fruit', 'til-peanut'].includes(item.slug);
  });

  return (
    <section
      id="flavours"
      className="section-pad scroll-mt-14 bg-[#f6f8f1] !py-10 sm:!py-16"
    >
      <div className="mx-auto max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
          className="mb-6 flex flex-col justify-between gap-4 sm:mb-9 sm:flex-row sm:items-end"
        >
          <div>
            <h2 className="text-[#1f3a2b]">Our Seven Flavours</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#4d5f53] sm:text-base">
              Small-batch open-pan sugarcane jaggery. Tap any pack for nutrition
              &amp; details.
            </p>
          </div>

          {/* Gliding layoutId filter tabs */}
          <div
            role="tablist"
            aria-label="Filter Gud flavours"
            className="-mx-1 flex gap-1.5 overflow-x-auto rounded-full border border-[#1f3a2b]/12 bg-white p-1 shadow-xs"
          >
            {FILTERS.map((f) => {
              const active = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(f.id)}
                  className={`relative min-h-[36px] shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                    active ? 'text-[#f6f8f1]' : 'text-[#1f3a2b] hover:text-[#4a2c14]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="flavour-filter-pill"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-full bg-[#1f3a2b]"
                    />
                  )}
                  <span className="relative z-10">{f.label}</span>
                </button>
              );
            })}
          </div>
        </motion.div>

        <CardGrid
          key={filter}
          className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4"
        >
          {visibleFlavours.map((item) => (
            <ProductCard key={item.slug} item={item} />
          ))}
        </CardGrid>
      </div>
    </section>
  );
}
