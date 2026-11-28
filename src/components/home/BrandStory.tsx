'use client';

import { motion, useScroll, useTransform } from 'framer-motion';
import { useRef } from 'react';
import {
  EASE_ORGANIC,
  Reveal,
} from '@/components/motion/MotionPrimitives';
import { TraditionalKadhaiScene } from '@/components/visuals/HeritageArt';
import { site } from '@/data/site';

export function BrandStory() {
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  // Subtle parallax movement on the heritage jaggery-making visual
  const mediaY = useTransform(scrollYProgress, [0, 1], [18, -18]);

  return (
    <section
      ref={sectionRef}
      id="story"
      className="scroll-mt-16 overflow-hidden px-4 py-12 sm:px-6 md:py-24"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-8 lg:grid-cols-2 lg:gap-14">
        {/* Cinematic Parallax Visual */}
        <motion.div
          style={{ y: mediaY }}
          initial={{ opacity: 0, scale: 0.96 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.75, ease: EASE_ORGANIC }}
        >
          <TraditionalKadhaiScene variant="story" />
        </motion.div>

        {/* Staggered Story Text */}
        <div className="text-center lg:text-left">
          <Reveal delay={0.05}>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#70452b]">
              Our Heritage
            </p>
          </Reveal>

          <Reveal delay={0.12}>
            <h2 className="mt-2 font-display text-2xl font-bold text-[#28352a] sm:text-3xl md:text-4xl">
              {site.slogan}
            </h2>
          </Reveal>

          <Reveal delay={0.2}>
            <p className="mt-4 text-sm leading-7 text-[#28352a]/85 sm:mt-6 sm:text-base sm:leading-8">
              We bring you the authentic taste of traditional Indian jaggery,
              prepared using age-old open-pan cooking methods. Our seven
              delicious flavours combine traditional craftsmanship with rich
              ingredients while keeping India’s food heritage alive.
            </p>
          </Reveal>

          <Reveal delay={0.28}>
            <div className="mt-6 inline-flex items-center gap-3 rounded-full border border-[#70452b]/20 bg-[#e8efe2]/80 px-5 py-2">
              <span className="h-2 w-2 rounded-full bg-[#70452b]" />
              <p className="text-sm font-semibold text-[#28352a]">
                Owner: {site.owner}
              </p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
