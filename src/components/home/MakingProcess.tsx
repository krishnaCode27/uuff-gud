'use client';

import { motion } from 'framer-motion';
import {
  Award,
  Droplets,
  Flame,
  Package,
  Sparkles,
  Sprout,
  Sun,
} from 'lucide-react';
import {
  cardRevealVariants,
  Reveal,
  StaggerGrid,
} from '@/components/motion/MotionPrimitives';
import { MAKING_PROCESS_STAGES } from '@/data/products';

const PROCESS_ICONS = [
  Sprout,
  Droplets,
  Flame,
  Sun,
  Award,
  Sparkles,
  Package,
] as const;

export function MakingProcess() {
  return (
    <section
      id="process"
      className="scroll-mt-16 bg-[#f6f2e7] px-4 py-12 sm:px-6 md:py-20"
    >
      <div className="mx-auto max-w-6xl">
        <Reveal className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#70452b]">
            Traditional Craftsmanship
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold text-[#28352a] sm:text-3xl md:text-4xl">
            From Sugarcane to Delicious Gud
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#28352a]/80 md:text-base">
            A general overview of how our traditional open-pan jaggery is
            prepared with care from fresh sugarcane.
          </p>
        </Reveal>

        <StaggerGrid className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
          {MAKING_PROCESS_STAGES.map((stage, index) => {
            const Icon = PROCESS_ICONS[index % PROCESS_ICONS.length];
            return (
              <motion.article
                key={stage.step}
                variants={cardRevealVariants}
                className="rounded-2xl border border-[#70452b]/12 bg-white/85 p-4 shadow-xs transition-all duration-300 sm:p-5 md:hover:-translate-y-1 md:hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#dce9d5] text-[#4c6b42]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="font-display text-sm font-bold text-[#70452b]/70">
                    Step {stage.step}
                  </span>
                </div>
                <h3 className="mt-3.5 font-display text-base font-semibold text-[#28352a] sm:text-lg">
                  {stage.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#28352a]/80">
                  {stage.description}
                </p>
              </motion.article>
            );
          })}
        </StaggerGrid>
      </div>
    </section>
  );
}

