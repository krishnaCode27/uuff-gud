'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRef } from 'react';
import { useBag } from '@/components/bag/BagProvider';
import { AddToBagButton } from '@/components/MotionKit';
import { BestsellerBadge } from '@/components/products/BestsellerBadge';
import { ShopifyOrderButton } from '@/components/ui/ShopifyOrderButton';
import { getShopifyProductUrl } from '@/config/shopify';
import type { Flavour } from '@/data/products';

const FLAVOUR_TAGS: Record<string, string> = {
  original: 'Pure Classic',
  badam: 'Almond Rich',
  kaju: 'Buttery Cashew',
  akhrot: 'Omega-3 Crunch',
  pista: 'Pistachio Rich',
  'mixed-dry-fruit': '5-Nut Medley',
  'til-peanut': 'Protein Rich',
};

interface ProductCardProps {
  item: Flavour;
}

export function ProductCard({ item }: ProductCardProps) {
  const { addToBag } = useBag();
  const imageBoxRef = useRef<HTMLDivElement>(null);

  const isSignatureNut = item.slug === 'pista' || item.slug === 'badam';
  const tag = FLAVOUR_TAGS[item.slug] ?? '1 kg Pack';
  const shopifyUrl = getShopifyProductUrl(item.slug);

  function handleAddToBag() {
    const rect = imageBoxRef.current?.getBoundingClientRect() ?? null;
    addToBag(item, 1, rect);
  }

  return (
    <article className="product-card flex h-full flex-col justify-between !rounded-[20px] !p-2.5 sm:!rounded-[28px] sm:!p-5">
      <Link
        href={`/products/${item.slug}`}
        className="block focus-visible:rounded-2xl"
      >
        <div
          ref={imageBoxRef}
          className={`relative aspect-[4/4.3] w-full overflow-hidden rounded-[14px] sm:rounded-[18px] ${
            isSignatureNut
              ? 'bg-[#dce9d5]/40 p-1.5 ring-1 ring-[#1f3a2b]/10 sm:p-2'
              : 'bg-[#f6f8f1]'
          }`}
        >
          <div className="relative h-full w-full overflow-hidden rounded-[10px] sm:rounded-[14px]">
            {isSignatureNut && <BestsellerBadge variant="ribbon" />}
            <Image
              src={item.image}
              alt={`${item.name} 1 kg pouch`}
              fill
              loading="lazy"
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw"
              className={`object-cover ${
                isSignatureNut ? 'object-[50%_22%]' : 'object-center'
              }`}
            />
          </div>
          <span
            className={`absolute bottom-2 left-2 rounded-full px-2.5 py-0.5 text-[10px] font-bold shadow-xs ${
              isSignatureNut
                ? 'bg-[#c8832a] text-[#1b1208]'
                : 'bg-[#f6f8f1]/95 text-[#1f3a2b]'
            }`}
          >
            {tag}
          </span>
        </div>

        <h3 className="mt-3 line-clamp-2 min-h-[2.3rem] font-display text-sm font-medium leading-snug text-[#1f3a2b] sm:mt-4 sm:min-h-[2.8rem] sm:text-xl">
          {item.name}
        </h3>

        <p className="mt-1 hidden text-sm leading-relaxed text-[#4d5f53] sm:line-clamp-2 sm:block">
          {item.description}
        </p>

        <div className="mt-2 flex items-baseline justify-between gap-1 sm:mt-4">
          <span className="text-sm font-bold text-[#4a2c14] sm:text-lg">
            ₹{item.price}/kg
          </span>
          <span className="text-[11px] font-medium text-[#4d5f53] underline-offset-4 sm:text-xs md:hover:underline">
            Details →
          </span>
        </div>
      </Link>

      <div className="mt-2.5 flex flex-col gap-2 sm:mt-4">
        <ShopifyOrderButton
          url={shopifyUrl}
          productName={item.name}
          compact
        />
        <AddToBagButton
          onAdd={handleAddToBag}
          className="w-full !px-3 !py-2 !text-xs sm:!px-5 sm:!py-2.5 sm:!text-sm"
        />
      </div>
    </article>
  );
}
