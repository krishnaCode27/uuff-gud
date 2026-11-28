'use client';

import { motion } from 'framer-motion';
import {
  Award,
  HeartHandshake,
  Leaf,
  Nut,
  Sparkles,
  Sprout,
  Sun,
} from 'lucide-react';
import {
  cardRevealVariants,
  EASE_ORGANIC,
  Reveal,
  StaggerGrid,
} from '@/components/motion/MotionPrimitives';
import { flavours } from '@/data/products';

const FLAVOUR_ICONS = [
  Sun,
  Sparkles,
  Nut,
  Leaf,
  Sprout,
  Award,
  HeartHandshake,
] as const;

export function Benefits() {
  return (
    <section
      id="benefits"
      className="scroll-mt-16 bg-[#e8efe2] px-4 py-12 sm:px-6 md:py-24"
    >
      <div className="mx-auto max-w-6xl">
        <Reveal className="mb-8 sm:mb-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#70452b]">
            Natural Ingredients
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold text-[#28352a] sm:text-3xl md:text-4xl">
            The Goodness in Every Flavour
          </h2>
        </Reveal>

        <StaggerGrid className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2">
          {flavours.map((f, index) => {
            const Icon = FLAVOUR_ICONS[index % FLAVOUR_ICONS.length];
            return (
              <motion.article
                key={f.slug}
                variants={cardRevealVariants}
                className="group rounded-2xl border border-[#28352a]/10 bg-white/85 p-4 shadow-xs transition-all duration-300 sm:p-6 md:hover:-translate-y-1 md:hover:shadow-md"
              >
                <div className="flex items-start gap-3.5">
                  <motion.span
                    initial={{ scale: 0.85, opacity: 0.6 }}
                    whileInView={{ scale: 1, opacity: 1 }}
                    viewport={{ once: true }}
                    transition={{
                      duration: 0.45,
                      delay: 0.08 + index * 0.03,
                      ease: EASE_ORGANIC,
                    }}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#dce9d5] text-[#4c6b42] transition-colors duration-300 md:group-hover:bg-[#70452b] md:group-hover:text-[#f6f2e7]"
                  >
                    <Icon className="h-5 w-5" />
                  </motion.span>
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-semibold text-[#28352a] sm:text-lg">
                      {f.name}
                    </h3>
                    <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-sm leading-relaxed text-[#28352a]/85 sm:mt-3 sm:pl-5">
                      {f.benefits.map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </StaggerGrid>

        <Reveal delay={0.12}>
          <p className="mt-6 rounded-xl border border-[#70452b]/15 bg-white/65 px-4 py-3 text-xs leading-relaxed text-[#28352a]/80 sm:mt-8 sm:text-sm">
            Nutritional information is general and not intended as medical
            advice. Jaggery is still a form of sugar.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
