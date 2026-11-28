'use client';

import { CardGrid } from '@/components/MotionKit';
import { ProductCard } from '@/components/products/ProductCard';
import { flavours } from '@/data/products';

export function Flavours() {
  return (
    <section id="flavours" className="section-pad scroll-mt-16 bg-[#f6f8f1]">
      <div className="mx-auto max-w-6xl">
        <div className="mb-10">
          <h2 className="text-[#1f3a2b]">Our Seven Flavours</h2>
          <p className="mt-4 text-base leading-relaxed text-[#4d5f53]">
            Prepared in small batches from fresh sugarcane juice, each with its
            own natural nut or seed pairing.
          </p>
        </div>

        <CardGrid className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {flavours.map((item) => (
            <ProductCard key={item.slug} item={item} />
          ))}
        </CardGrid>
      </div>
    </section>
  );
}
