'use client';

import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  ClipboardList,
  CreditCard,
  MapPin,
  PackageCheck,
} from 'lucide-react';
import { useState } from 'react';
import {
  cardRevealVariants,
  EASE_ORGANIC,
  Reveal,
  StaggerGrid,
} from '@/components/motion/MotionPrimitives';
import { OrderForm } from '@/components/order/OrderForm';
import { Button } from '@/components/ui/Button';

const ORDER_STEPS = [
  {
    step: '01',
    title: 'Choose Flavour & Quantity',
    description: 'Pick from our 7 traditional Gud flavours and pack weight.',
    Icon: PackageCheck,
  },
  {
    step: '02',
    title: 'Share Delivery Details',
    description:
      'Provide your full name, mobile number, address, city, state and PIN code.',
    Icon: MapPin,
  },
  {
    step: '03',
    title: 'Confirm & Advance Payment',
    description:
      'Receive final cost with courier charges, payment details and delivery ETA.',
    Icon: CreditCard,
  },
] as const;

export function OrderInfo() {
  const [showComposer, setShowComposer] = useState(false);

  return (
    <section
      id="order"
      className="scroll-mt-16 bg-[#dce9d5] px-4 py-12 sm:px-6 md:py-24"
    >
      <div className="mx-auto max-w-4xl">
        <Reveal>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#70452b]">
            Simple Ordering Process
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold text-[#28352a] sm:text-3xl md:text-4xl">
            How to Order
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#28352a]/85 sm:mt-4 sm:text-base">
            Share your full name, mobile number, flavour, quantity, complete
            address, city, state and PIN code.
          </p>
        </Reveal>

        {/* Staggered Order Steps */}
        <StaggerGrid className="mt-6 grid grid-cols-1 gap-4 sm:mt-8 sm:grid-cols-3">
          {ORDER_STEPS.map(({ step, title, description, Icon }) => (
            <motion.div
              key={step}
              variants={cardRevealVariants}
              className="rounded-2xl border border-[#70452b]/12 bg-white/80 p-4 shadow-xs transition-all duration-300 sm:p-5 md:hover:-translate-y-1 md:hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#dce9d5] text-[#4c6b42]">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="font-display text-sm font-bold text-[#70452b]/70">
                  {step}
                </span>
              </div>
              <h3 className="mt-3 font-display text-base font-semibold text-[#28352a]">
                {title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#28352a]/80">
                {description}
              </p>
            </motion.div>
          ))}
        </StaggerGrid>

        {/* Order Policy Card */}
        <Reveal delay={0.1}>
          <div className="mt-6 rounded-2xl border border-[#70452b]/15 bg-white/80 p-5 shadow-xs sm:mt-8 sm:p-6">
            <h3 className="font-display text-lg font-semibold text-[#28352a]">
              Order policy
            </h3>
            <ul className="mt-3 list-disc space-y-1.5 pl-4 text-sm leading-relaxed text-[#28352a]/85 sm:pl-5">
              <li>No Cash on Delivery (COD).</li>
              <li>Orders are confirmed after advance payment.</li>
              <li>
                Courier charges are calculated separately according to delivery
                location.
              </li>
              <li>
                Final cost, payment details and estimated delivery time are
                shared after receiving order details.
              </li>
            </ul>

            <div className="mt-6">
              <Button
                onClick={() => setShowComposer((prev) => !prev)}
                variant="primary"
                pulse={!showComposer}
                ariaLabel="Toggle order details composer"
                className="w-full sm:w-auto"
              >
                <ClipboardList className="h-4 w-4" />
                {showComposer
                  ? 'Hide Order Composer'
                  : 'Prepare Order Details'}
                <ChevronDown
                  className={`h-4 w-4 transition-transform duration-300 ${
                    showComposer ? 'rotate-180' : ''
                  }`}
                />
              </Button>
            </div>
          </div>
        </Reveal>

        <AnimatePresence initial={false}>
          {showComposer && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.35, ease: EASE_ORGANIC }}
              className="overflow-hidden"
            >
              <OrderForm />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
