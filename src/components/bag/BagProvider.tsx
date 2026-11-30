'use client';

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CheckCircle2, ShoppingBag, Sparkles } from 'lucide-react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { EASE_ORGANIC } from '@/components/motion/MotionPrimitives';
import { flavours, getFlavourBySlug, type Flavour } from '@/data/products';

const BAG_STORAGE_KEY = 'uufff_bag_v1';

export interface StoredBagItem {
  slug: string;
  quantity: number;
}

export interface BagLineItem {
  flavour: Flavour;
  quantity: number;
  lineTotal: number;
}

interface FlyingProduct {
  id: number;
  image: string;
  quantity: number;
  fromX: number;
  fromY: number;
  arcX: number;
  arcY: number;
  toX: number;
  toY: number;
}

interface BurstEffect {
  id: number;
  x: number;
  y: number;
  quantity: number;
}

interface BagContextValue {
  items: BagLineItem[];
  totalItems: number;
  subtotal: number;
  isBagOpen: boolean;
  bagPulseKey: number;
  bagIconRef: RefObject<HTMLButtonElement | null>;
  mobileBagIconRef: RefObject<HTMLButtonElement | null>;
  openBag: () => void;
  closeBag: () => void;
  addToBag: (
    flavour: Flavour,
    quantity?: number,
    sourceRect?: DOMRect | null
  ) => void;
  updateQuantity: (slug: string, delta: number) => void;
  removeItem: (slug: string) => void;
  clearBag: () => void;
}

const BagContext = createContext<BagContextValue | null>(null);

export function useBag() {
  const ctx = useContext(BagContext);
  if (!ctx) {
    throw new Error('useBag must be used inside BagProvider');
  }
  return ctx;
}

function parseStoredBag(raw: string | null): StoredBagItem[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is StoredBagItem =>
        typeof entry === 'object' &&
        entry !== null &&
        typeof (entry as StoredBagItem).slug === 'string' &&
        typeof (entry as StoredBagItem).quantity === 'number' &&
        (entry as StoredBagItem).quantity > 0 &&
        Boolean(getFlavourBySlug((entry as StoredBagItem).slug))
    );
  } catch {
    return [];
  }
}

export function BagProvider({ children }: { children: ReactNode }) {
  const [storedItems, setStoredItems] = useState<StoredBagItem[]>([]);
  const [hasHydrated, setHasHydrated] = useState(false);
  const [isBagOpen, setIsBagOpen] = useState(false);
  const [bagPulseKey, setBagPulseKey] = useState(0);
  const [flyingItems, setFlyingItems] = useState<FlyingProduct[]>([]);
  const [bursts, setBursts] = useState<BurstEffect[]>([]);
  const [toast, setToast] = useState<{
    id: number;
    name: string;
    quantity: number;
  } | null>(null);

  const bagIconRef = useRef<HTMLButtonElement | null>(null);
  const mobileBagIconRef = useRef<HTMLButtonElement | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shouldReduceMotion = useReducedMotion();

  // Hydrate bag safely after mount to prevent SSR/client mismatch
  useEffect(() => {
    const saved = parseStoredBag(window.localStorage.getItem(BAG_STORAGE_KEY));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStoredItems(saved);
    setHasHydrated(true);
  }, []);

  // Persist bag changes to localStorage
  useEffect(() => {
    if (!hasHydrated) return;
    window.localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(storedItems));
  }, [storedItems, hasHydrated]);

  const items: BagLineItem[] = useMemo(() => {
    return storedItems
      .map((entry) => {
        const flavour = flavours.find((f) => f.slug === entry.slug);
        if (!flavour) return null;
        return {
          flavour,
          quantity: entry.quantity,
          lineTotal: flavour.price * entry.quantity,
        };
      })
      .filter((item): item is BagLineItem => item !== null);
  }, [storedItems]);

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.lineTotal, 0),
    [items]
  );

  const openBag = useCallback(() => setIsBagOpen(true), []);
  const closeBag = useCallback(() => setIsBagOpen(false), []);

  const addToBag = useCallback(
    (flavour: Flavour, quantity = 1, sourceRect?: DOMRect | null) => {
      const safeQty = Math.max(1, Math.min(50, Math.round(quantity)));

      setStoredItems((prev) => {
        const existing = prev.find((item) => item.slug === flavour.slug);
        if (existing) {
          return prev.map((item) =>
            item.slug === flavour.slug
              ? { ...item, quantity: Math.min(50, item.quantity + safeQty) }
              : item
          );
        }
        return [...prev, { slug: flavour.slug, quantity: safeQty }];
      });

      // Show confirmation toast
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      const toastId = Date.now();
      setToast({ id: toastId, name: flavour.name, quantity: safeQty });
      toastTimerRef.current = setTimeout(() => {
        setToast((current) => (current?.id === toastId ? null : current));
      }, 3200);

      // Visible parabolic fly-to-bag animation + floating "+1 kg" burst
      const mobileRect = mobileBagIconRef.current?.getBoundingClientRect();
      const navRect = bagIconRef.current?.getBoundingClientRect();
      const targetRect =
        typeof window !== 'undefined' &&
        window.innerWidth < 768 &&
        mobileRect &&
        mobileRect.width > 0
          ? mobileRect
          : navRect && navRect.width > 0
            ? navRect
            : null;

      if (!shouldReduceMotion && sourceRect && targetRect) {
        const thumbHalf = 36;
        const fromX = sourceRect.left + sourceRect.width / 2 - thumbHalf;
        const fromY = sourceRect.top + sourceRect.height / 2 - thumbHalf;
        const toX = targetRect.left + targetRect.width / 2 - thumbHalf;
        const toY = targetRect.top + targetRect.height / 2 - thumbHalf;

        // Arc peaks higher than the start/end for a natural curved throw
        const arcX = fromX + (toX - fromX) * 0.42;
        const arcY = Math.min(fromY, toY) - 90;

        const effectId = Date.now() + Math.random();

        setBursts((prev) => [
          ...prev,
          {
            id: effectId,
            x: sourceRect.left + sourceRect.width / 2,
            y: sourceRect.top + sourceRect.height / 2,
            quantity: safeQty,
          },
        ]);

        setFlyingItems((prev) => [
          ...prev,
          {
            id: effectId,
            image: flavour.image,
            quantity: safeQty,
            fromX,
            fromY,
            arcX,
            arcY,
            toX,
            toY,
          },
        ]);
      } else {
        setBagPulseKey((k) => k + 1);
      }
    },
    [shouldReduceMotion]
  );

  const updateQuantity = useCallback((slug: string, delta: number) => {
    setStoredItems((prev) =>
      prev
        .map((item) =>
          item.slug === slug
            ? { ...item, quantity: Math.min(50, item.quantity + delta) }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeItem = useCallback((slug: string) => {
    setStoredItems((prev) => prev.filter((item) => item.slug !== slug));
  }, []);

  const clearBag = useCallback(() => {
    setStoredItems([]);
  }, []);

  const value = useMemo<BagContextValue>(
    () => ({
      items,
      totalItems,
      subtotal,
      isBagOpen,
      bagPulseKey,
      bagIconRef,
      mobileBagIconRef,
      openBag,
      closeBag,
      addToBag,
      updateQuantity,
      removeItem,
      clearBag,
    }),
    [
      items,
      totalItems,
      subtotal,
      isBagOpen,
      bagPulseKey,
      openBag,
      closeBag,
      addToBag,
      updateQuantity,
      removeItem,
      clearBag,
    ]
  );

  return (
    <BagContext.Provider value={value}>
      {children}

      {/* Floating "+1 kg" sparkle burst at the tapped product */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[70] overflow-hidden"
      >
        {bursts.map((burst) => (
          <motion.div
            key={`burst-${burst.id}`}
            initial={{
              x: burst.x - 36,
              y: burst.y - 18,
              scale: 0.6,
              opacity: 1,
            }}
            animate={{
              y: burst.y - 84,
              scale: 1.15,
              opacity: 0,
            }}
            transition={{ duration: 0.75, ease: EASE_ORGANIC }}
            onAnimationComplete={() => {
              setBursts((prev) => prev.filter((b) => b.id !== burst.id));
            }}
            className="inline-flex items-center gap-1 rounded-full bg-[#70452b] px-3 py-1 text-xs font-bold text-[#f6f2e7] shadow-lg ring-2 ring-[#f6f2e7]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#dce9d5]" />
            +{burst.quantity} kg
          </motion.div>
        ))}

        {/* Prominent parabolic flying product thumbnail */}
        {flyingItems.map((fly) => (
          <motion.div
            key={`fly-${fly.id}`}
            initial={{
              x: fly.fromX,
              y: fly.fromY,
              scale: 0.85,
              rotate: -6,
              opacity: 1,
            }}
            animate={{
              x: [fly.fromX, fly.arcX, fly.toX],
              y: [fly.fromY, fly.arcY, fly.toY],
              scale: [0.85, 1.15, 0.3],
              rotate: [-6, 10, 0],
              opacity: [1, 1, 0.85],
            }}
            transition={{
              duration: 0.82,
              times: [0, 0.45, 1],
              ease: EASE_ORGANIC,
            }}
            onAnimationComplete={() => {
              setFlyingItems((prev) => prev.filter((item) => item.id !== fly.id));
              setBagPulseKey((k) => k + 1);
            }}
            className="relative h-[72px] w-[72px] overflow-hidden rounded-2xl border-2 border-[#f6f2e7] bg-[#f4e8d2] shadow-2xl ring-4 ring-[#b67332]/35 sm:h-20 sm:w-20"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={fly.image}
              alt=""
              className="h-full w-full object-cover"
            />
          </motion.div>
        ))}
      </div>

      {/* Confirmation Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.28, ease: EASE_ORGANIC }}
            className="fixed bottom-20 left-4 right-4 z-[60] mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-[#70452b]/20 bg-[#28352a] px-4 py-3 text-[#f6f2e7] shadow-xl sm:bottom-6 sm:left-6 sm:right-auto"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#dce9d5]" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#dce9d5]">
                  Added to your bag
                </p>
                <p className="truncate text-xs text-[#f6f2e7]/90">
                  {toast.name} ({toast.quantity} kg)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setToast(null);
                openBag();
              }}
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full bg-[#dce9d5] px-3.5 py-1.5 text-xs font-bold text-[#28352a] transition-colors active:bg-white md:hover:bg-white"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              View Bag
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </BagContext.Provider>
  );
}
