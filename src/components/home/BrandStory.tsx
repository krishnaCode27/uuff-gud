'use client';

import { motion } from 'framer-motion';
import { SugarcaneLeaf } from '@/components/visuals/HeritageArt';
import { site } from '@/data/site';

const ease = [0.22, 1, 0.36, 1] as const;

export function BrandStory() {
  return (
    <section
      id="story"
      className="section-pad dark relative scroll-mt-16 overflow-hidden"
    >
      {/* Subtle warm radial ember glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-1/2 h-80 w-80 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(200,131,42,0.22),transparent_70%)]"
      />

      {/* Decorative sugarcane leaf silhouette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-8 bottom-0 w-28 text-[#dce9d5] opacity-25 sm:left-4 sm:w-36"
      >
        <SugarcaneLeaf />
      </div>

      <div className="relative z-10 mx-auto max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.75, ease }}
        >
          <h2>Our Heritage</h2>
          <p className="mt-6 text-base leading-relaxed sm:text-lg">
            We bring you the authentic taste of traditional Indian jaggery,
            prepared using age-old open-pan cooking methods. Our seven delicious
            flavours combine traditional craftsmanship with rich ingredients
            while keeping India’s food heritage alive.
          </p>

          <div className="mt-8 inline-flex flex-wrap items-center gap-3 rounded-full border border-[#dce9d5]/25 bg-white/5 px-5 py-2.5">
            <span className="h-2 w-2 rounded-full bg-[#c8832a]" />
            <span className="text-sm font-semibold text-[#dce9d5]">
              Owner: {site.owner}
            </span>
            <span className="text-xs text-[#dce9d5]/70">
              · {site.brand} – {site.tagline}
            </span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
