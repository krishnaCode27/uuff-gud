'use client';

import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Copy,
  Leaf,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useBag } from '@/components/bag/BagProvider';
import { EASE_ORGANIC } from '@/components/motion/MotionPrimitives';
import { ShopifyOrderButton } from '@/components/ui/ShopifyOrderButton';
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon';
import {
  getShopifyProductUrl,
  getShopifyStoreUrl,
} from '@/config/shopify';
import { site } from '@/data/site';

export function BagDrawer() {
  const {
    items,
    totalItems,
    subtotal,
    isBagOpen,
    closeBag,
    updateQuantity,
    removeItem,
  } = useBag();

  const [copiedFallback, setCopiedFallback] = useState(false);
  const [missingNumberNote, setMissingNumberNote] = useState(false);

  // Close drawer on Escape key
  useEffect(() => {
    if (!isBagOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') closeBag();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isBagOpen, closeBag]);

  function buildWhatsAppOrderMessage() {
    const lines = items.map(
      (item, index) =>
        `${index + 1}. ${item.flavour.name} – ${item.quantity} kg (₹${item.flavour.price}/kg)`
    );

    return [
      `Hello ${site.brand} – ${site.tagline}!`,
      '',
      'I would like to place an order:',
      '',
      ...lines,
      '',
      `Product subtotal: ₹${subtotal}`,
      '',
      'Please calculate the courier charges and share the final payable amount and advance payment details.',
      '',
      'Name:',
      'Mobile:',
      'Delivery Address:',
      'City:',
      'State:',
      'PIN Code:',
      '',
      'Thank you!',
    ].join('\n');
  }

  function handleConfirmOnWhatsApp() {
    const cleanNumber = site.orderWhatsappNumber.replace(/[^\d]/g, '');
    const message = buildWhatsAppOrderMessage();

    if (!cleanNumber) {
      setMissingNumberNote(true);
      return;
    }

    setMissingNumberNote(false);
    const url = `https://wa.me/${cleanNumber}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  async function handleCopyOrderMessage() {
    const message = buildWhatsAppOrderMessage();
    try {
      await navigator.clipboard.writeText(message);
      setCopiedFallback(true);
      setTimeout(() => setCopiedFallback(false), 3000);
    } catch {
      // Ignore clipboard permission errors
    }
  }

  return (
    <AnimatePresence>
      {isBagOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-end sm:items-stretch"
          role="dialog"
          aria-modal="true"
          aria-label="Shopping bag"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={closeBag}
            className="fixed inset-0 bg-[#28352a]/45"
          />

          {/* Drawer: Bottom-sheet on mobile, right panel on sm+ */}
          <motion.aside
            initial={{ y: '100%', opacity: 0.8 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.8 }}
            transition={{ duration: 0.34, ease: EASE_ORGANIC }}
            className="relative z-10 flex max-h-[88dvh] w-full flex-col rounded-t-3xl bg-[#f6f2e7] shadow-2xl sm:max-h-none sm:max-w-md sm:rounded-none sm:rounded-l-3xl"
          >
            {/* Mobile drag handle */}
            <div className="flex justify-center pt-3 sm:hidden" aria-hidden="true">
              <span className="h-1.5 w-12 rounded-full bg-[#70452b]/25" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#70452b]/12 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#dce9d5] text-[#4c6b42]">
                  <ShoppingBag className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="font-display text-lg font-bold text-[#28352a]">
                    Your Bag
                  </h2>
                  <p className="text-xs text-[#5a6658]">
                    {totalItems} {totalItems === 1 ? 'kg' : 'kg'} selected
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeBag}
                aria-label="Close shopping bag"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-[#70452b]/15 bg-white/80 text-[#28352a] transition-colors active:bg-[#dce9d5] md:hover:bg-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4">
              {items.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <motion.div
                    animate={{ y: [0, -6, 0] }}
                    transition={{
                      duration: 3.2,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    className="relative flex h-20 w-20 items-center justify-center rounded-full bg-[#e8efe2] text-[#4c6b42]"
                  >
                    <ShoppingBag className="h-9 w-9" />
                    <Leaf className="absolute -right-1 -top-1 h-5 w-5 text-[#70452b]" />
                  </motion.div>
                  <h3 className="mt-5 font-display text-xl font-semibold text-[#28352a]">
                    Your bag is empty
                  </h3>
                  <p className="mt-2 max-w-xs text-sm text-[#28352a]/75">
                    Explore our 7 traditional Gud flavours and add your
                    favourites to get started.
                  </p>
                  <Link
                    href="/#flavours"
                    onClick={closeBag}
                    className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#70452b] px-6 py-2.5 text-sm font-semibold text-[#f6f2e7] transition-colors active:bg-[#5c3721] md:hover:bg-[#5c3721]"
                  >
                    Continue Shopping
                  </Link>
                </div>
              ) : (
                <ul className="space-y-3.5">
                  <AnimatePresence initial={false}>
                    {items.map((item) => (
                      <motion.li
                        key={item.flavour.slug}
                        layout
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: 30 }}
                        transition={{ duration: 0.25, ease: EASE_ORGANIC }}
                        className="flex gap-3.5 rounded-2xl border border-[#70452b]/12 bg-white/85 p-3 shadow-xs"
                      >
                        <Link
                          href={`/products/${item.flavour.slug}`}
                          onClick={closeBag}
                          className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#f4e8d2]"
                        >
                          <Image
                            src={item.flavour.image}
                            alt={item.flavour.name}
                            fill
                            sizes="80px"
                            className="object-cover"
                          />
                        </Link>

                        <div className="flex min-w-0 flex-1 flex-col justify-between">
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              href={`/products/${item.flavour.slug}`}
                              onClick={closeBag}
                              className="truncate font-display text-sm font-semibold text-[#28352a] hover:text-[#70452b]"
                            >
                              {item.flavour.name}
                            </Link>
                            <button
                              type="button"
                              onClick={() => removeItem(item.flavour.slug)}
                              aria-label={`Remove ${item.flavour.name}`}
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#70452b]/70 transition-colors active:bg-red-50 active:text-red-700 md:hover:bg-red-50 md:hover:text-red-700"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          <p className="text-xs text-[#5a6658]">
                            ₹{item.flavour.price}/kg
                          </p>

                          <div className="mt-2 flex items-center justify-between gap-2">
                            <div className="inline-flex items-center rounded-full border border-[#70452b]/20 bg-[#f6f2e7] p-0.5">
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuantity(item.flavour.slug, -1)
                                }
                                aria-label={`Decrease ${item.flavour.name} quantity`}
                                className="flex h-8 w-8 items-center justify-center rounded-full text-[#28352a] active:bg-[#dce9d5]"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="min-w-[2.75rem] text-center text-xs font-bold text-[#28352a]">
                                {item.quantity} kg
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuantity(item.flavour.slug, 1)
                                }
                                aria-label={`Increase ${item.flavour.name} quantity`}
                                className="flex h-8 w-8 items-center justify-center rounded-full text-[#28352a] active:bg-[#dce9d5]"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            <span className="text-sm font-bold text-[#70452b]">
                              ₹{item.lineTotal}
                            </span>
                          </div>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              )}
            </div>

            {/* Footer Summary & WhatsApp Order Enquiry */}
            {items.length > 0 && (
              <div className="border-t border-[#70452b]/15 bg-white/90 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
                <div className="flex items-center justify-between text-sm text-[#28352a]/80">
                  <span>Total Quantity</span>
                  <span className="font-semibold">{totalItems} kg</span>
                </div>
                <div className="mt-1.5 flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#28352a]">
                    Product Subtotal
                  </span>
                  <span className="font-display text-xl font-bold text-[#70452b]">
                    ₹{subtotal}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-[#5a6658]">
                  No COD. Courier charges &amp; advance payment details are
                  shared by the seller before confirming your order.
                </p>

                {missingNumberNote && (
                  <div className="mt-3 rounded-xl border border-[#70452b]/20 bg-[#f6f2e7] p-3 text-xs text-[#28352a]">
                    <p className="font-semibold text-[#70452b]">
                      WhatsApp number not configured yet.
                    </p>
                    <p className="mt-1 text-[#28352a]/80">
                      Copy your formatted order message below or set{' '}
                      <code className="rounded bg-white px-1 py-0.5">
                        whatsappNumber
                      </code>{' '}
                      in <code className="rounded bg-white px-1 py-0.5">src/data/site.ts</code>.
                    </p>
                    <button
                      type="button"
                      onClick={handleCopyOrderMessage}
                      className="mt-2 inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[#28352a] px-3.5 py-1.5 text-xs font-semibold text-[#f6f2e7]"
                    >
                      {copiedFallback ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Order Message Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy WhatsApp Order Message
                        </>
                      )}
                    </button>
                  </div>
                )}

                <div className="mt-4 flex flex-col gap-2.5">
                  <ShopifyOrderButton
                    url={
                      items.length === 1
                        ? getShopifyProductUrl(items[0].flavour.slug)
                        : getShopifyStoreUrl()
                    }
                    allowStoreRoot={items.length !== 1}
                    productName={
                      items.length === 1
                        ? items[0].flavour.name
                        : 'Trideva Naturals Official Shopify Store'
                    }
                  />

                  <Link
                    href="/checkout"
                    onClick={closeBag}
                    className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#70452b] px-5 py-3 text-sm font-semibold text-[#f6f2e7] shadow-sm transition-colors active:bg-[#5c3721] md:hover:bg-[#5c3721]"
                  >
                    Proceed to Checkout (UPI)
                  </Link>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={handleConfirmOnWhatsApp}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#2f6f44] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors active:bg-[#255936] md:hover:bg-[#255936]"
                  >
                    <WhatsAppIcon className="h-4 w-4" />
                    Confirm Order on WhatsApp
                  </motion.button>

                  <button
                    type="button"
                    onClick={closeBag}
                    className="inline-flex min-h-[40px] w-full items-center justify-center rounded-full border border-[#70452b]/25 bg-transparent px-5 py-2 text-xs font-semibold text-[#28352a] transition-colors active:bg-[#dce9d5]/40 md:hover:bg-[#dce9d5]/40"
                  >
                    Continue Shopping
                  </button>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

