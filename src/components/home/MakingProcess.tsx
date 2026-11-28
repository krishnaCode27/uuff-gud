'use client';

import { ProcessLine } from '@/components/MotionKit';
import { MAKING_PROCESS_STAGES } from '@/data/products';

export function MakingProcess() {
  return (
    <section id="process" className="section-pad scroll-mt-16 bg-[#f6f8f1]">
      <div className="mx-auto max-w-4xl">
        <div className="mb-10">
          <h2 className="text-[#1f3a2b]">From Sugarcane to Delicious Gud</h2>
          <p className="mt-4 text-base text-[#4d5f53]">
            A general overview of how our traditional open-pan jaggery is
            prepared with care from fresh sugarcane.
          </p>
        </div>

        <ProcessLine>
          <div className="space-y-8">
            {MAKING_PROCESS_STAGES.map((stage) => (
              <article key={stage.step} className="relative">
                <span className="text-sm font-semibold text-[#c8832a]">
                  Step {stage.step}
                </span>
                <h3 className="mt-1 font-display text-xl font-medium text-[#1f3a2b]">
                  {stage.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4d5f53] sm:text-base">
                  {stage.description}
                </p>
              </article>
            ))}
          </div>
        </ProcessLine>
      </div>
    </section>
  );
}
