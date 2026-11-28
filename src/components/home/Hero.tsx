import { site } from '@/data/site';

/**
 * Ultra-compact brand heading so products appear immediately above the fold
 * on both smartphones and desktop without scrolling through a tall banner.
 */
export function Hero() {
  return (
    <section className="border-b border-[#70452b]/10 bg-gradient-to-r from-[#dce9d5]/70 via-[#e8efe2]/70 to-[#f6f2e7] px-3 py-3 text-center sm:px-6 sm:py-4">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-1 sm:flex-row sm:text-left">
        <h1 className="font-display text-lg font-bold tracking-tight text-[#28352a] sm:text-2xl">
          {site.brand} – <span className="text-[#70452b]">{site.tagline}</span>
        </h1>
        <p className="text-xs font-medium text-[#28352a]/80 sm:text-sm">
          Traditional Gud. Made with Care.
        </p>
      </div>
    </section>
  );
}
