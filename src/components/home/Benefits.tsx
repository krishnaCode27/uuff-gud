import { flavours } from '@/data/products';

export function Benefits() {
  return (
    <section
      id="benefits"
      className="section-pad scroll-mt-16 bg-[#dce9d5]/55"
    >
      <div className="mx-auto max-w-6xl">
        <div className="mb-10">
          <h2 className="text-[#1f3a2b]">The Goodness in Every Flavour</h2>
          <p className="mt-4 text-base text-[#4d5f53]">
            General nutritional qualities of the natural ingredients in each
            variety.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-x-10 gap-y-8 md:grid-cols-2">
          {flavours.map((f) => (
            <article
              key={f.slug}
              className="border-t border-[#1f3a2b]/15 pt-5"
            >
              <h3 className="font-display text-xl font-medium text-[#1f3a2b]">
                {f.name}
              </h3>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[#4d5f53]">
                {f.benefits.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>

        <p className="mt-10 rounded-xl border border-[#1f3a2b]/15 bg-[#f6f8f1] px-4 py-3 text-sm text-[#4d5f53]">
          Nutritional information is general and not intended as medical advice.
          Jaggery is still a form of sugar.
        </p>
      </div>
    </section>
  );
}
