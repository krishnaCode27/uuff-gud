'use client';

import { MessageCircle } from 'lucide-react';
import { useState } from 'react';
import { OrderForm } from '@/components/order/OrderForm';
import { site } from '@/data/site';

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
      className="section-pad scroll-mt-16 bg-[#dce9d5]/55 pb-24 md:pb-24"
    >
      <div className="mx-auto max-w-4xl">
        <h2 className="text-[#1f3a2b]">How to Order</h2>
        <p className="mt-4 text-base text-[#4d5f53]">
          Share your full name, mobile number, flavour, quantity, complete
          address, city, state and PIN code.
        </p>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-3">
          {ORDER_STEPS.map(({ step, title, description }) => (
            <div
              key={step}
              className="rounded-2xl border border-[#1f3a2b]/12 bg-white p-5"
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
            </div>
          ))}
        </div>

        <div className="mt-8 rounded-2xl border border-[#1f3a2b]/12 bg-white p-6">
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

          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-amber"
            >
              <MessageCircle className="h-4 w-4" />
              Order on WhatsApp
            </a>
            <button
              type="button"
              onClick={() => setShowComposer((prev) => !prev)}
              className="btn"
            >
              {showComposer ? 'Hide Order Form' : 'Prepare Order Summary'}
            </button>
          </div>
        </div>

        {showComposer && (
          <div className="mt-4">
            <OrderForm />
          </div>
        )}
      </div>

      {/* Sticky mobile Order on WhatsApp bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#1f3a2b]/15 bg-[#f6f8f1]/95 px-4 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] md:hidden">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-amber w-full"
        >
          <MessageCircle className="h-4 w-4" />
          Order on WhatsApp
        </a>
      </div>
    </section>
  );
}
