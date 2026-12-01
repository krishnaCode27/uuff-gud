'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { OrderForm } from '@/components/order/OrderForm';
import { ShopifyOrderButton } from '@/components/ui/ShopifyOrderButton';
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon';
import { getShopifyStoreUrl } from '@/config/shopify';
import { site } from '@/data/site';

const ease = [0.22, 1, 0.36, 1] as const;

const ORDER_STEPS = [
  {
    step: '01',
    title: 'Choose Flavour & Quantity',
    description: 'Pick from our 7 traditional Gud flavours and pack weight.',
  },
  {
    step: '02',
    title: 'Share Delivery Details',
    description:
      'Provide your full name, mobile number, address, city, state and PIN code.',
  },
  {
    step: '03',
    title: 'Confirm & Advance Payment',
    description:
      'Receive final cost with courier charges, payment details and delivery ETA.',
  },
] as const;

export function OrderInfo() {
  const [showComposer, setShowComposer] = useState(false);

  const cleanNumber = site.whatsappNumber.replace(/[^\d]/g, '');
  const whatsappUrl = `https://wa.me/${cleanNumber}?text=${encodeURIComponent(
    `Hello ${site.brand} – ${site.tagline}!\n\nI would like to place an order. Please share product and courier details.`
  )}`;

  return (
    <section
      id="order"
      className="section-pad scroll-mt-16 bg-[#dce9d5]/55"
    >
      <div className="mx-auto max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6, ease }}
        >
          <h2 className="text-[#1f3a2b]">How to Order</h2>
          <p className="mt-4 text-sm text-[#4d5f53] sm:text-base">
            Share your full name, mobile number, flavour, quantity, complete
            address, city, state and PIN code.
          </p>
        </motion.div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-5">
          {ORDER_STEPS.map(({ step, title, description }, idx) => (
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, delay: idx * 0.08, ease }}
              className="rounded-2xl border border-[#1f3a2b]/12 bg-white p-5 shadow-xs transition-transform duration-300 md:hover:-translate-y-1"
            >
              <span className="text-sm font-semibold text-[#c8832a]">
                {step}
              </span>
              <h3 className="mt-2 font-display text-lg font-medium text-[#1f3a2b]">
                {title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4d5f53]">
                {description}
              </p>
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6, delay: 0.12, ease }}
          className="mt-8 rounded-2xl border border-[#1f3a2b]/12 bg-white p-5 shadow-xs sm:p-6"
        >
          <h3 className="font-display text-xl font-medium text-[#1f3a2b]">
            Order policy
          </h3>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[#4d5f53]">
            <li>No Cash on Delivery (COD).</li>
            <li>Orders are confirmed after advance payment.</li>
            <li>
              Courier charges are calculated separately according to delivery
              location.
            </li>
            <li>
              Final cost, payment details and estimated delivery time are shared
              after receiving order details.
            </li>
          </ul>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <ShopifyOrderButton
              url={getShopifyStoreUrl()}
              allowStoreRoot
              productName="Trideva Naturals Official Shopify Store"
              className="w-full sm:w-auto"
            />
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-amber w-full sm:w-auto"
            >
              <WhatsAppIcon className="h-4 w-4" />
              Order on WhatsApp
            </a>
            <button
              type="button"
              onClick={() => setShowComposer((prev) => !prev)}
              className="btn w-full sm:w-auto"
            >
              {showComposer ? 'Hide Order Form' : 'Prepare Order Summary'}
            </button>
          </div>
        </motion.div>

        <AnimatePresence initial={false}>
          {showComposer && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3, ease }}
              className="mt-4 overflow-hidden"
            >
              <OrderForm />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
