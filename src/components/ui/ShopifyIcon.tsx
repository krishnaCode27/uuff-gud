'use client';

interface ShopifyIconProps {
  className?: string;
}

export function ShopifyIcon({ className = 'h-6 w-6' }: ShopifyIconProps) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-white p-1 shadow-xs ring-1 ring-[#95BF47]/40 ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/icons/shopify.png"
        alt="Shopify"
        className="h-full w-full object-contain"
      />
    </span>
  );
}

