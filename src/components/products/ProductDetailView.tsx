'use client';

import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  ChevronDown,
  Droplets,
  Flame,
  HeartHandshake,
  Minus,
  Package,
  Plus,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Sprout,
  Sun,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { useBag } from '@/components/bag/BagProvider';
import {
  cardRevealVariants,
  EASE_ORGANIC,
  Reveal,
  StaggerGrid,
} from '@/components/motion/MotionPrimitives';
import { BestsellerBadge } from '@/components/products/BestsellerBadge';
import { ProductGallery } from '@/components/products/ProductGallery';
import { Button } from '@/components/ui/Button';
import { ShopifyOrderButton } from '@/components/ui/ShopifyOrderButton';
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon';
import { getShopifyProductUrl } from '@/config/shopify';
import {
  MAKING_PROCESS_STAGES,
  type Flavour,
} from '@/data/products';
import { site } from '@/data/site';

const BENEFIT_ICONS = [Sparkles, Sun, HeartHandshake, Award] as const;
const PROCESS_ICONS = [
  Sprout,
  Droplets,
  Flame,
  Sun,
  Award,
  Sparkles,
  Package,
] as const;

type DetailSectionId =
  | 'about'
  | 'ingredients'
  | 'highlights'
  | 'nutrition'
  | 'process'
  | 'packaging'
  | 'policy';

interface ProductDetailViewProps {
  product: Flavour;
  otherFlavours: Flavour[];
}

export function ProductDetailView({
  product,
  otherFlavours,
}: ProductDetailViewProps) {
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const [openSections, setOpenSections] = useState<DetailSectionId[]>([
    'about',
    'nutrition',
  ]);
  const galleryBoxRef = useRef<HTMLDivElement>(null);
  const { addToBag, openBag, totalItems } = useBag();

  const subtotal = product.price * quantity;
  const shopifyUrl = getShopifyProductUrl(product.slug);

  function toggleSection(id: DetailSectionId) {
    setOpenSections((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function handleAddToBag() {
    const rect = galleryBoxRef.current?.getBoundingClientRect() ?? null;
    addToBag(product, quantity, rect);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1400);
  }

  function handleOrderViaWhatsApp() {
    const cleanNumber = site.orderWhatsappNumber.replace(/[^\d]/g, '');
    const message = [
      `Hello ${site.brand} – ${site.tagline}!`,
      '',
      'I would like to enquire about ordering:',
      `Product: ${product.name}`,
      `Price: ₹${product.price}/kg`,
      `Quantity: ${quantity} kg`,
      `Product subtotal: ₹${subtotal}`,
      '',
      'Please calculate the courier charges and share the final payable amount and advance payment details (No COD).',
    ].join('\n');

    const url = `https://wa.me/${cleanNumber}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  const accordionSections: {
    id: DetailSectionId;
    title: string;
    content: React.ReactNode;
  }[] = [
    {
      id: 'about',
      title: 'About this Gud',
      content: (
        <div className="space-y-2.5 text-sm leading-relaxed text-[#28352a]/85">
          <p>{product.intro}</p>
          <p>
            {product.description} {product.flavourHighlight}
          </p>
        </div>
      ),
    },
    {
      id: 'ingredients',
      title: 'Ingredients',
      content: (
        <div>
          <ul className="flex flex-wrap gap-2">
            {product.ingredients.map((ingredient) => (
              <li
                key={ingredient}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#70452b]/15 bg-[#f6f2e7] px-3 py-1.5 text-xs font-medium text-[#28352a]"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-[#4c6b42]" />
                {ingredient}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-[#5a6658]">
            No Artificial Colours · No Artificial Flavours · No Preservatives
          </p>
        </div>
      ),
    },
    {
      id: 'highlights',
      title: 'Product Highlights',
      content: (
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-[#28352a]/85">
          {product.highlights.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ),
    },
    {
      id: 'nutrition',
      title: 'General Nutritional Information',
      content: (
        <div>
          <div className="overflow-hidden rounded-xl border border-[#70452b]/15">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#e8efe2] text-[#28352a]">
                <tr>
                  <th className="px-3.5 py-2 font-semibold">
                    Nutrients (Approx. values)
                  </th>
                  <th className="px-3.5 py-2 font-semibold">Per 100 g</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#70452b]/10 bg-white">
                {product.nutritionPer100g.map((row) => (
                  <tr key={row.label}>
                    <td className="px-3.5 py-2 text-[#28352a]/85">
                      {row.label}
                    </td>
                    <td className="px-3.5 py-2 font-semibold text-[#28352a]">
                      {row.per100g}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="mt-4 list-disc space-y-1 pl-5 text-xs leading-relaxed text-[#28352a]/80">
            {product.benefits.map((benefit) => (
              <li key={benefit}>{benefit}</li>
            ))}
          </ul>
          <p className="mt-3 text-[11px] text-[#5a6658]">
            General nutritional information only and not intended as medical
            advice. Jaggery is still a form of sugar.
          </p>
        </div>
      ),
    },
    {
      id: 'process',
      title: 'Traditional Preparation Process',
      content: (
        <ol className="space-y-2.5 text-sm text-[#28352a]/85">
          {MAKING_PROCESS_STAGES.map((stage) => (
            <li key={stage.step} className="flex gap-3">
              <span className="font-display text-xs font-bold text-[#70452b]">
                {stage.step}.
              </span>
              <div>
                <span className="font-semibold text-[#28352a]">
                  {stage.title}:{' '}
                </span>
                <span>{stage.description}</span>
              </div>
            </li>
          ))}
        </ol>
      ),
    },
    {
      id: 'packaging',
      title: 'Packaging & Storage Information',
      content: (
        <div className="space-y-2 text-sm text-[#28352a]/85">
          <p>
            <strong>Net Quantity:</strong> 1 kg resealable pouch.
          </p>
          <p>
            <strong>Storage:</strong> Store in a cool, dry place. Keep tightly
            sealed after opening.
          </p>
          <p>
            <strong>Packed &amp; Marketed by:</strong> {site.packedBy}
          </p>
          <p className="text-xs text-[#5a6658]">
            FSSAI Lic No. {site.fssai}
          </p>
        </div>
      ),
    },
    {
      id: 'policy',
      title: 'Ordering and Delivery Policy',
      content: (
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-[#28352a]/85">
          <li>No Cash on Delivery (COD).</li>
          <li>Orders are confirmed after advance payment verification.</li>
          <li>
            Courier charges are calculated separately according to delivery
            location.
          </li>
          <li>
            Final cost, payment details and estimated delivery time are shared
            after receiving your order details.
          </li>
        </ul>
      ),
    },
  ];

  return (
    <div className="bg-[#f6f2e7] pb-20 md:pb-0">
      {/* Breadcrumb & Back Link */}
      <div className="mx-auto max-w-6xl px-4 pt-4 sm:px-6 sm:pt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/#flavours"
            className="group inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#70452b]/20 bg-white/85 px-3.5 py-1.5 text-xs font-semibold text-[#28352a] transition-colors active:bg-white md:hover:border-[#70452b]/40 md:hover:text-[#70452b]"
          >
            <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 md:group-hover:-translate-x-0.5" />
            All Flavours
          </Link>

          <nav
            aria-label="Breadcrumb"
            className="hidden items-center truncate text-xs text-[#28352a]/70 sm:flex"
          >
            <Link href="/" className="hover:text-[#70452b]">
              Home
            </Link>
            <span className="mx-2">/</span>
            <Link href="/#flavours" className="hover:text-[#70452b]">
              Flavours
            </Link>
            <span className="mx-2">/</span>
            <span className="truncate font-medium text-[#28352a]">
              {product.name}
            </span>
          </nav>
        </div>
      </div>

      {/* Flipkart-Style Top Section: Left Gallery + Right Product Info */}
      <section className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-8">
        <div className="grid items-start gap-7 lg:grid-cols-12 lg:gap-10">
          {/* Left: Flipkart-Style Swipeable Image Gallery */}
          <div className="lg:col-span-5 lg:sticky lg:top-20">
            <ProductGallery product={product} galleryBoxRef={galleryBoxRef} />
          </div>

          {/* Right: Product Information & Purchase Actions */}
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              {(product.slug === 'pista' || product.slug === 'badam') && (
                <BestsellerBadge variant="pill" />
              )}
              <div className="inline-flex items-center gap-2 rounded-full bg-[#dce9d5] py-1 pl-1.5 pr-3.5 text-xs font-semibold uppercase tracking-wider text-[#28352a]">
                <span className="relative h-5 w-5 shrink-0 overflow-hidden rounded-full border border-[#70452b]/20 bg-[#f6f2e7]">
                  <Image
                    src={site.logo}
                    alt={`${site.brand} logo`}
                    fill
                    sizes="20px"
                    className="object-cover"
                  />
                </span>
                {site.brand} – {site.tagline}
              </div>

              {(product.slug === 'pista' || product.slug === 'badam') && (
                <span className="inline-flex items-center rounded-full bg-[#c8832a] px-3 py-1 text-xs font-bold text-[#1b1208] shadow-xs">
                  ★ Bestseller
                </span>
              )}
            </div>

            <h1 className="mt-3 font-display text-2xl font-bold leading-tight tracking-tight text-[#28352a] sm:text-3xl md:text-4xl">
              {product.name}
            </h1>

            <div className="mt-3 flex flex-wrap items-baseline gap-3">
              <span className="rounded-full bg-[#70452b] px-4 py-1 text-xl font-bold text-[#f6f2e7]">
                ₹{product.price}/kg
              </span>
              <span className="text-xs font-medium text-[#5a6658]">
                Net Weight: 1 kg Pack · Courier charges extra
              </span>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-[#28352a]/90 sm:text-base">
              {product.intro}
            </p>

            {/* Product Highlights Box */}
            <div className="mt-5 rounded-2xl border border-[#70452b]/12 bg-white/85 p-4 sm:p-5">
              <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-[#70452b]">
                Highlights
              </h2>
              <ul className="mt-2.5 space-y-1.5 text-sm text-[#28352a]/85">
                {product.highlights.map((highlight) => (
                  <li key={highlight} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4c6b42]" />
                    <span>{highlight}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Pack Weight, Quantity Selector & Primary Actions */}
            <div className="mt-5 rounded-2xl border border-[#70452b]/15 bg-[#e8efe2]/80 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="block text-xs font-semibold uppercase tracking-wider text-[#5a6658]">
                    Pack Size
                  </span>
                  <span className="mt-1.5 inline-flex rounded-full border border-[#70452b] bg-[#70452b] px-3.5 py-1 text-xs font-semibold text-[#f6f2e7]">
                    1 kg Pouch
                  </span>
                </div>

                <div>
                  <span className="block text-xs font-semibold uppercase tracking-wider text-[#5a6658]">
                    Quantity
                  </span>
                  <div className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-[#70452b]/20 bg-white p-0.5">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="flex h-10 w-10 items-center justify-center rounded-full text-[#28352a] transition-colors active:bg-[#dce9d5] md:hover:bg-[#dce9d5]"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span
                      aria-live="polite"
                      className="min-w-[3.25rem] text-center text-sm font-bold text-[#28352a]"
                    >
                      {quantity} kg
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(50, q + 1))}
                      aria-label="Increase quantity"
                      className="flex h-10 w-10 items-center justify-center rounded-full text-[#28352a] transition-colors active:bg-[#dce9d5] md:hover:bg-[#dce9d5]"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="text-left sm:text-right">
                  <span className="block text-xs font-medium text-[#5a6658]">
                    Subtotal
                  </span>
                  <span className="font-display text-2xl font-bold text-[#70452b]">
                    ₹{subtotal}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
                <ShopifyOrderButton
                  url={shopifyUrl}
                  productName={product.name}
                  className="sm:flex-1"
                />

                <Button
                  onClick={handleAddToBag}
                  variant="primary"
                  pulse={!justAdded}
                  className="w-full sm:flex-1"
                >
                  {justAdded ? (
                    <>
                      <Check className="h-4 w-4" />
                      Added to Bag
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="h-4 w-4" />
                      Add to Bag
                    </>
                  )}
                </Button>

                <button
                  type="button"
                  onClick={handleOrderViaWhatsApp}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#2f6f44] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors active:bg-[#255936] sm:flex-1 md:hover:bg-[#255936]"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                  Order via WhatsApp
                </button>

                {totalItems > 0 && (
                  <Button
                    onClick={openBag}
                    variant="outline"
                    className="w-full sm:w-auto"
                  >
                    View Bag ({totalItems})
                  </Button>
                )}
              </div>

              <div className="mt-4 flex items-start gap-2 rounded-xl bg-white/85 px-3.5 py-2.5 text-xs leading-relaxed text-[#28352a]/85">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#70452b]" />
                <p>
                  <strong>No Cash on Delivery (COD).</strong> Orders are
                  confirmed after advance payment verification. Courier charges
                  and delivery estimates are shared on WhatsApp.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Why You'll Love It */}
      <section className="bg-[#e8efe2] px-4 py-10 sm:px-6 sm:py-14">
        <div className="mx-auto max-w-6xl">
          <Reveal>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#70452b]">
              Crafted for Taste &amp; Tradition
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-[#28352a] sm:text-3xl">
              Why You&apos;ll Love It
            </h2>
          </Reveal>

          <StaggerGrid className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {product.whyYouWillLoveIt.map((card, index) => {
              const Icon = BENEFIT_ICONS[index % BENEFIT_ICONS.length];
              return (
                <motion.div
                  key={card.title}
                  variants={cardRevealVariants}
                  className="rounded-2xl border border-[#28352a]/10 bg-white/85 p-5 shadow-xs"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#dce9d5] text-[#4c6b42]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-3.5 font-display text-lg font-semibold text-[#28352a]">
                    {card.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#28352a]/80">
                    {card.detail}
                  </p>
                </motion.div>
              );
            })}
          </StaggerGrid>
        </div>
      </section>

      {/* Expandable Product Specifications & Details */}
      <section className="px-4 py-10 sm:px-6 sm:py-14">
        <div className="mx-auto max-w-4xl">
          <h2 className="font-display text-2xl font-bold text-[#28352a] sm:text-3xl">
            Product Details &amp; Specifications
          </h2>

          <div className="mt-5 divide-y divide-[#70452b]/12 overflow-hidden rounded-2xl border border-[#70452b]/15 bg-white/90 shadow-xs">
            {accordionSections.map((sec) => {
              const isOpen = openSections.includes(sec.id);
              return (
                <div key={sec.id}>
                  <button
                    type="button"
                    onClick={() => toggleSection(sec.id)}
                    aria-expanded={isOpen}
                    className="flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-3.5 text-left font-display text-base font-semibold text-[#28352a] transition-colors hover:bg-[#f6f2e7]/60 sm:px-6"
                  >
                    <span>{sec.title}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#70452b] transition-transform duration-300 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25, ease: EASE_ORGANIC }}
                        className="overflow-hidden"
                      >
                        <div className="border-t border-[#70452b]/10 px-4 py-4 sm:px-6">
                          {sec.content}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Traditional Making Process */}
      <section className="bg-[#e8efe2]/60 px-4 py-10 sm:px-6 sm:py-14">
        <div className="mx-auto max-w-6xl">
          <Reveal className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#70452b]">
              Traditional Craftsmanship
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-[#28352a] sm:text-3xl">
              From Sugarcane to Delicious Gud
            </h2>
          </Reveal>

          <StaggerGrid className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {MAKING_PROCESS_STAGES.map((stage, index) => {
              const Icon = PROCESS_ICONS[index % PROCESS_ICONS.length];
              return (
                <motion.article
                  key={stage.step}
                  variants={cardRevealVariants}
                  className="rounded-2xl border border-[#70452b]/12 bg-white/85 p-4 shadow-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#dce9d5] text-[#4c6b42]">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="font-display text-xs font-bold text-[#70452b]/75">
                      Step {stage.step}
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-base font-semibold text-[#28352a]">
                    {stage.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#28352a]/80 sm:text-sm">
                    {stage.description}
                  </p>
                </motion.article>
              );
            })}
          </StaggerGrid>
        </div>
      </section>

      {/* Explore More Flavours */}
      <section className="border-t border-[#70452b]/10 px-4 py-10 sm:px-6 sm:py-12">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold text-[#28352a] sm:text-2xl">
              Explore Other Flavours
            </h2>
            <Link
              href="/#flavours"
              className="inline-flex min-h-[38px] items-center gap-1.5 text-sm font-semibold text-[#70452b] hover:underline"
            >
              View All 7 Flavours
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {otherFlavours.slice(0, 3).map((flavour) => (
              <Link
                key={flavour.slug}
                href={`/products/${flavour.slug}`}
                className="group flex items-center gap-4 rounded-2xl border border-[#70452b]/12 bg-white/85 p-3.5 transition-all active:bg-white md:hover:-translate-y-1 md:hover:shadow-md"
              >
                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#f4e8d2]">
                  <Image
                    src={flavour.image}
                    alt={flavour.name}
                    fill
                    sizes="80px"
                    className="object-cover transition-transform duration-300 md:group-hover:scale-105"
                  />
                </div>
                <div className="min-w-0">
                  <h3 className="truncate font-display text-base font-semibold text-[#28352a] md:group-hover:text-[#70452b]">
                    {flavour.name}
                  </h3>
                  <p className="mt-1 text-sm font-bold text-[#70452b]">
                    ₹{flavour.price}/kg
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Sticky Mobile Purchase Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#70452b]/15 bg-[#fffdf8]/95 px-4 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(40,53,42,0.08)] md:hidden">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-[#5a6658]">
              {quantity} kg · ₹{product.price}/kg
            </p>
            <p className="font-display text-lg font-bold text-[#70452b]">
              ₹{subtotal}
            </p>
          </div>
          <button
            type="button"
            onClick={handleAddToBag}
            className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold text-[#f6f2e7] shadow-sm transition-colors ${
              justAdded ? 'bg-[#2f6f44]' : 'bg-[#24492e] active:bg-[#1a3722]'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="h-4 w-4" />
                Added!
              </>
            ) : (
              <>
                <ShoppingBag className="h-4 w-4" />
                Add to Bag
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
