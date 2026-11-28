'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRef } from 'react';
import { useBag } from '@/components/bag/BagProvider';
import { AddToBagButton } from '@/components/MotionKit';
import type { Flavour } from '@/data/products';

interface ProductCardProps {
  item: Flavour;
}

export function ProductCard({ item }: ProductCardProps) {
  const { addToBag } = useBag();
  const imageBoxRef = useRef<HTMLDivElement>(null);

  // Give Pista and Badam elevated editorial photo framing
  const isSignatureNut = item.slug === 'pista' || item.slug === 'badam';

  function handleAddToBag() {
    const rect = imageBoxRef.current?.getBoundingClientRect() ?? null;
    addToBag(item, 1, rect);
  }

  return (
    <article className="product-card flex h-full flex-col justify-between">
      <Link
        href={`/products/${item.slug}`}
        className="block focus-visible:rounded-2xl"
      >
        <div
          ref={imageBoxRef}
          className={`relative aspect-[4/4.3] w-full overflow-hidden rounded-[18px] ${
            isSignatureNut
              ? 'bg-[#dce9d5]/40 p-2 ring-1 ring-[#1f3a2b]/10'
              : 'bg-[#f6f8f1]'
          }`}
        >
          <div className="relative h-full w-full overflow-hidden rounded-[14px]">
            <Image
              src={item.image}
              alt={`${item.name} 1 kg pouch`}
              fill
              loading="lazy"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              className={`object-cover ${
                isSignatureNut ? 'object-[50%_22%]' : 'object-center'
              }`}
            />
          </div>
        </div>

        <h3 className="mt-5 font-display text-xl font-medium text-[#1f3a2b]">
          {item.name}
        </h3>

        <p className="mt-2 text-sm leading-relaxed text-[#4d5f53]">
          {item.description}
        </p>

        <div className="mt-4 flex items-baseline justify-between gap-2">
          <span className="text-lg font-semibold text-[#4a2c14]">
            ₹{item.price}/kg
          </span>
          <span className="text-xs font-medium text-[#4d5f53] underline-offset-4 hover:underline">
            View details
          </span>
        </div>
      </Link>

      <div className="mt-5">
        <AddToBagButton onAdd={handleAddToBag} className="w-full" />
      </div>
    </article>
  );
}
