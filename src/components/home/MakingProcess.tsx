'use client';

import { motion } from 'framer-motion';
import { ProcessLine } from '@/components/MotionKit';
import { TraditionalKadhaiScene } from '@/components/visuals/HeritageArt';
import { MAKING_PROCESS_STAGES } from '@/data/products';

const ease = [0.22, 1, 0.36, 1] as const;

export function MakingProcess() {
  return (
    <section id="process" className="section-pad scroll-mt-16 bg-[#f6f8f1]">
      <div className="mx-auto max-w-6xl">
        <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Left Sticky Traditional Open-Pan Visual */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, ease }}
            className="lg:sticky lg:top-24 lg:col-span-5"
          >
            <h2 className="text-[#1f3a2b]">From Sugarcane to Delicious Gud</h2>
            <p className="mt-4 text-sm leading-relaxed text-[#4d5f53] sm:text-base">
              A general overview of how our traditional open-pan jaggery is
              prepared with care from fresh sugarcane.
            </p>
            <div className="mt-6">
              <TraditionalKadhaiScene variant="story" />
            </div>
          </motion.div>

          {/* Right Scroll-Driven Amber Timeline */}
          <div className="lg:col-span-7">
            <ProcessLine>
              <div className="space-y-6">
                {MAKING_PROCESS_STAGES.map((stage, idx) => (
                  <motion.article
                    key={stage.step}
                    initial={{ opacity: 0, x: 16 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.5, delay: idx * 0.04, ease }}
                    className="relative rounded-2xl border border-[#1f3a2b]/10 bg-white p-5 shadow-xs"
                  >
                    <span className="text-xs font-bold uppercase tracking-wider text-[#c8832a]">
                      Step {stage.step}
                    </span>
                    <h3 className="mt-1 font-display text-lg font-medium text-[#1f3a2b] sm:text-xl">
                      {stage.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#4d5f53]">
                      {stage.description}
                    </p>
                  </motion.article>
                ))}
              </div>
            </ProcessLine>
          </div>
        </div>
      </div>
    </section>
  );
}
