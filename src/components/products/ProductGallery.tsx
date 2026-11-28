'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X, ZoomIn } from 'lucide-react';
import Image from 'next/image';
import { useRef, useState, type RefObject, type TouchEvent } from 'react';
import { EASE_ORGANIC } from '@/components/motion/MotionPrimitives';
import { TraditionalKadhaiScene } from '@/components/visuals/HeritageArt';
import type { Flavour } from '@/data/products';

interface GallerySlide {
  id: string;
  label: string;
  type: 'front' | 'back' | 'closeup' | 'process';
  src?: string;
  alt: string;
}

interface ProductGalleryProps {
  product: Flavour;
  galleryBoxRef?: RefObject<HTMLDivElement | null>;
}

export function ProductGallery({ product, galleryBoxRef }: ProductGalleryProps) {
  const slides: GallerySlide[] = [
    {
      id: 'front',
      label: 'Front Pack',
      type: 'front',
      src: product.image,
      alt: `${product.name} front packaging`,
    },
    {
      id: 'back',
      label: 'Nutrition & Back',
      type: 'back',
      src: product.backImage,
      alt: `${product.name} back label and nutritional information`,
    },
    {
      id: 'closeup',
      label: 'Gud Close-Up',
      type: 'closeup',
      src: product.image,
      alt: `Close-up of ${product.name} cubes and ingredients`,
    },
    {
      id: 'process',
      label: 'Open-Pan Craft',
      type: 'process',
      alt: `Traditional open-pan preparation of ${product.name}`,
    },
  ];

  const [activeIndex, setActiveIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const activeSlide = slides[activeIndex];

  function goPrev() {
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  }

  function goNext() {
    setActiveIndex((prev) => (prev + 1) % slides.length);
  }

  function handleTouchStart(e: TouchEvent<HTMLDivElement>) {
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  }

  function handleTouchEnd(e: TouchEvent<HTMLDivElement>) {
    if (!touchStartRef.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    // Only trigger swipe when horizontal gesture dominates vertical scroll
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) {
        goNext();
      } else {
        goPrev();
      }
    }
  }

  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      {/* Main Flipkart-style Interactive Gallery Frame */}
      <div
        ref={galleryBoxRef}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative overflow-hidden rounded-2xl border border-[#70452b]/15 bg-white/90 p-2.5 shadow-sm sm:rounded-3xl sm:p-3.5"
      >
        <div className="relative aspect-[10/11] w-full overflow-hidden rounded-xl bg-[#f4e8d2] sm:rounded-2xl">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeSlide.id}
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={{ duration: 0.28, ease: EASE_ORGANIC }}
              className="relative h-full w-full"
            >
              {activeSlide.type === 'process' ? (
                <div className="flex h-full w-full items-center justify-center bg-[#e8efe2] p-3">
                  <TraditionalKadhaiScene variant="story" />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setZoomOpen(true)}
                  aria-label={`Zoom ${activeSlide.label}`}
                  className="group relative h-full w-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-[#70452b]"
                >
                  <Image
                    src={activeSlide.src!}
                    alt={activeSlide.alt}
                    fill
                    priority={activeIndex === 0}
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className={
                      activeSlide.type === 'closeup'
                        ? 'scale-[1.6] object-cover object-[50%_72%] transition-transform duration-500 md:group-hover:scale-[1.72]'
                        : 'object-cover object-center transition-transform duration-500 md:group-hover:scale-[1.03]'
                    }
                  />
                </button>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Image Counter Badge (e.g. 1 / 4) */}
          <span className="pointer-events-none absolute left-3 top-3 z-10 rounded-full bg-[#28352a]/80 px-2.5 py-1 text-[11px] font-semibold text-[#f6f2e7]">
            {activeIndex + 1} / {slides.length} · {activeSlide.label}
          </span>

          {/* Zoom Button */}
          {activeSlide.type !== 'process' && (
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label="Zoom product image"
              className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#28352a] shadow-sm transition-colors active:bg-[#dce9d5] md:hover:bg-white"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
          )}

          {/* Desktop Left/Right Arrows */}
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous product image"
            className="absolute left-2.5 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#70452b]/15 bg-white/90 text-[#28352a] shadow-md transition-transform hover:scale-105 md:flex"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next product image"
            className="absolute right-2.5 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#70452b]/15 bg-white/90 text-[#28352a] shadow-md transition-transform hover:scale-105 md:flex"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        {/* Mobile Dot Indicators + Swipe Hint */}
        <div className="mt-3 flex items-center justify-between px-1">
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Gallery slides">
            {slides.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={idx === activeIndex}
                aria-label={`View ${slide.label}`}
                onClick={() => setActiveIndex(idx)}
                className={`h-2 rounded-full transition-all duration-300 ${
                  idx === activeIndex
                    ? 'w-6 bg-[#70452b]'
                    : 'w-2 bg-[#70452b]/25 hover:bg-[#70452b]/50'
                }`}
              />
            ))}
          </div>
          <span className="text-[11px] font-medium text-[#5a6658]">
            <span className="md:hidden">Swipe · Tap to zoom</span>
            <span className="hidden md:inline">Click image to zoom</span>
          </span>
        </div>
      </div>

      {/* Thumbnail Strip */}
      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        {slides.map((slide, idx) => {
          const isActive = idx === activeIndex;
          return (
            <button
              key={slide.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`Select ${slide.label}`}
              className={`group relative overflow-hidden rounded-xl border-2 bg-white p-1 transition-all ${
                isActive
                  ? 'border-[#70452b] shadow-sm'
                  : 'border-[#70452b]/15 opacity-75 hover:opacity-100'
              }`}
            >
              <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-[#f4e8d2]">
                {slide.type === 'process' ? (
                  <div className="flex h-full w-full items-center justify-center bg-[#dce9d5] px-1 text-center text-[10px] font-bold leading-tight text-[#28352a]">
                    Open-Pan Craft
                  </div>
                ) : (
                  <Image
                    src={slide.src!}
                    alt={slide.label}
                    fill
                    sizes="96px"
                    className={
                      slide.type === 'closeup'
                        ? 'scale-[1.6] object-cover object-[50%_72%]'
                        : 'object-cover object-center'
                    }
                  />
                )}
              </div>
              <span className="mt-1 block truncate text-center text-[10px] font-semibold text-[#28352a]">
                {slide.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Interactive Zoom Lightbox (Supports Pinch-Zoom on Mobile) */}
      <AnimatePresence>
        {zoomOpen && activeSlide.src && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={() => setZoomOpen(false)}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-[#1c241d]/90 p-3 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-label={`${product.name} zoomed image`}
          >
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              aria-label="Close zoomed image"
              className="absolute right-4 top-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#28352a] shadow-lg"
            >
              <X className="h-5 w-5" />
            </button>

            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              transition={{ duration: 0.25, ease: EASE_ORGANIC }}
              onClick={(e) => e.stopPropagation()}
              className="relative h-[80dvh] w-full max-w-2xl touch-pinch-zoom overflow-hidden rounded-2xl bg-[#f6f2e7] shadow-2xl"
            >
              <Image
                src={activeSlide.src}
                alt={activeSlide.alt}
                fill
                sizes="(max-width: 768px) 100vw, 672px"
                className="object-contain p-2"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

