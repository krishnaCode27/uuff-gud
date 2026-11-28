'use client';

import { ProductCard } from '@/components/products/ProductCard';
import { flavours } from '@/data/products';

export function Flavours() {
  return (
    <section
      id="flavours"
      className="scroll-mt-14 px-3 pb-10 pt-3 sm:px-6 sm:pb-16 sm:pt-5"
    >
      <div className="mx-auto max-w-6xl">
        <div className="mb-3 flex items-baseline justify-between gap-2 sm:mb-5">
          <h2 className="font-display text-lg font-bold text-[#28352a] sm:text-2xl">
            Our 7 Gud Flavours
          </h2>
          <span className="text-xs font-medium text-[#5a6658]">
            Tap any flavour for details
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
          {flavours.map((item, index) => (
            <ProductCard
              key={item.slug}
              item={item}
              priority={index < 4}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
