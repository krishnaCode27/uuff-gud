import { site } from '@/data/site';

export function BrandStory() {
  return (
    <section id="story" className="section-pad dark scroll-mt-16">
      <div className="mx-auto max-w-4xl">
        <h2>Our Heritage</h2>
        <p className="mt-6 text-lg leading-relaxed">
          We bring you the authentic taste of traditional Indian jaggery,
          prepared using age-old open-pan cooking methods. Our seven delicious
          flavours combine traditional craftsmanship with rich ingredients while
          keeping India’s food heritage alive.
        </p>
        <p className="mt-6 text-base font-semibold text-[#dce9d5]">
          Owner: {site.owner}
        </p>
      </div>
    </section>
  );
}
