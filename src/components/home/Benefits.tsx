'use client';

import { motion } from 'framer-motion';
import { Award, HeartHandshake, Leaf, Sparkles, Sprout, Sun, Nut } from 'lucide-react';
import { flavours } from '@/data/products';

const ease = [0.22, 1, 0.36, 1] as const;
const ICONS = [Sun, Sparkles, Nut, Leaf, Sprout, Award, HeartHandshake] as const;

const METRICS = [
  { value: '7', label: 'Traditional Flavours' },
  { value: '0%', label: 'Artificial Preservatives' },
  { value: '100%', label: 'Open-Pan Sugarcane' },
  { value: '1 kg', label: 'Sealed Fresh Packs' },
] as const;

export function Benefits() {
  return (
    <section
      id="benefits"
      className="section-pad scroll-mt-16 bg-[#dce9d5]/55"
    >
      <div className="mx-auto max-w-6xl">
        {/* Animated Trust Metric Strip */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6, ease }}
          className="mb-10 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4"
        >
          {METRICS.map((m, idx) => (
            <motion.div
              key={m.label}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: idx * 0.06, ease }}
              className="rounded-2xl border border-[#1f3a2b]/12 bg-[#f6f8f1] p-4 text-center shadow-xs"
            >
              <span className="font-display text-2xl font-medium text-[#4a2c14] sm:text-3xl">
                {m.value}
              </span>
              <p className="mt-1 text-xs font-medium text-[#4d5f53]">
                {m.label}
              </p>
            </motion.div>
          ))}
        </motion.div>

        <div className="mb-6 flex flex-wrap items-end justify-between gap-2 sm:mb-10">
          <div>
            <h2 className="text-[#1f3a2b]">The Goodness in Every Flavour</h2>
            <p className="mt-3 text-sm text-[#4d5f53] sm:text-base">
              General nutritional qualities of the natural ingredients in each
              variety.
            </p>
          </div>
          <span className="text-xs font-medium text-[#4d5f53] md:hidden">
            Swipe cards →
          </span>
        </div>

        {/* Horizontal snap carousel on mobile; animated 2-col grid on md+ */}
        <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 md:mx-0 md:grid md:grid-cols-2 md:gap-6 md:overflow-visible md:px-0 md:pb-0">
          {flavours.map((f, index) => {
            const Icon = ICONS[index % ICONS.length];
            return (
              <motion.article
                key={f.slug}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.55, delay: (index % 2) * 0.08, ease }}
                className="group w-[82vw] shrink-0 snap-start rounded-2xl border border-[#1f3a2b]/12 bg-white/90 p-5 shadow-xs transition-all duration-300 md:w-auto md:hover:-translate-y-1 md:hover:shadow-md"
              >
                <div className="flex items-start gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#dce9d5] text-[#1f3a2b] transition-colors duration-300 md:group-hover:bg-[#1f3a2b] md:group-hover:text-[#f6f8f1]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-display text-lg font-medium text-[#1f3a2b] sm:text-xl">
                      {f.name}
                    </h3>
                    <ul className="mt-3 list-disc space-y-1.5 pl-4 text-sm leading-relaxed text-[#4d5f53]">
                      {f.benefits.map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>

        <p className="mt-6 rounded-xl border border-[#1f3a2b]/15 bg-[#f6f8f1] px-4 py-3 text-xs leading-relaxed text-[#4d5f53] sm:mt-8 sm:text-sm">
          Nutritional information is general and not intended as medical advice.
          Jaggery is still a form of sugar.
        </p>
      </div>
    </section>
  );
}
