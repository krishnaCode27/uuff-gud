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

interface CartDropSequence {
  id: number;
  image: string;
  name: string;
  quantity: number;
}

interface BagContextValue {
  items: BagLineItem[];
  totalItems: number;
  subtotal: number;
  isBagOpen: boolean;
  bagPulseKey: number;
  bagIconRef: RefObject<HTMLButtonElement | null>;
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
  const [cartDrop, setCartDrop] = useState<CartDropSequence | null>(null);
  const [toast, setToast] = useState<{
    id: number;
    name: string;
    quantity: number;
  } | null>(null);

  const bagIconRef = useRef<HTMLButtonElement | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dropTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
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
    (flavour: Flavour, quantity = 1) => {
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

      // Trigger navbar bag icon bounce
      setBagPulseKey((k) => k + 1);

      // Show confirmation toast
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      const toastId = Date.now();
      setToast({ id: toastId, name: flavour.name, quantity: safeQty });
      toastTimerRef.current = setTimeout(() => {
        setToast((current) => (current?.id === toastId ? null : current));
      }, 3200);

      // Rolling cart + product drop animation on screen
      if (!shouldReduceMotion) {
        if (dropTimerRef.current) clearTimeout(dropTimerRef.current);
        const seqId = Date.now() + Math.random();
        setCartDrop({
          id: seqId,
          image: flavour.image,
          name: flavour.name,
          quantity: safeQty,
        });
        dropTimerRef.current = setTimeout(() => {
          setCartDrop((cur) => (cur?.id === seqId ? null : cur));
        }, 1450);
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

      {/* On-screen Rolling Cart + Product Drop Animation */}
      <AnimatePresence>
        {cartDrop && (
          <div
            key={cartDrop.id}
            aria-hidden="true"
            className="pointer-events-none fixed inset-x-0 bottom-24 z-[70] flex justify-center overflow-hidden px-4 sm:bottom-24"
          >
            <motion.div
              initial={{ x: -240, opacity: 0 }}
              animate={{
                x: [-240, 0, 0, 260],
                opacity: [0, 1, 1, 0],
              }}
              transition={{
                duration: 1.4,
                times: [0, 0.25, 0.72, 1],
                ease: EASE_ORGANIC,
              }}
              className="relative flex flex-col items-center"
            >
              {/* Product thumbnail dropping into the cart */}
              <motion.div
                initial={{ y: -96, scale: 0.9, rotate: -10, opacity: 0 }}
                animate={{
                  y: [-96, -24, 18],
                  scale: [0.9, 1.08, 0.45],
                  rotate: [-10, 6, 0],
                  opacity: [0, 1, 0],
                }}
                transition={{
                  duration: 0.62,
                  delay: 0.22,
                  times: [0, 0.45, 1],
                  ease: EASE_ORGANIC,
                }}
                className="relative z-10 h-16 w-16 overflow-hidden rounded-2xl border-2 border-[#f6f8f1] bg-[#f4e8d2] shadow-xl ring-4 ring-[#c8832a]/40"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={cartDrop.image}
                  alt=""
                  className="h-full w-full object-cover"
                />
              </motion.div>

              {/* "+N kg" Sparkle Pop when product lands */}
              <motion.div
                initial={{ y: 0, scale: 0.5, opacity: 0 }}
                animate={{
                  y: [-4, -34],
                  scale: [0.6, 1.12, 1],
                  opacity: [0, 1, 0],
                }}
                transition={{
                  duration: 0.55,
                  delay: 0.65,
                  ease: EASE_ORGANIC,
                }}
                className="absolute top-0 z-20 inline-flex items-center gap-1 rounded-full bg-[#c8832a] px-2.5 py-0.5 text-[11px] font-bold text-[#1b1208] shadow-md"
              >
                <Sparkles className="h-3 w-3" />+{cartDrop.quantity} kg
              </motion.div>

              {/* Rolling Heritage Delivery Cart */}
              <motion.div
                animate={{
                  y: [0, 0, 6, -3, 0],
                }}
                transition={{
                  duration: 0.45,
                  delay: 0.62,
                  ease: EASE_ORGANIC,
                }}
                className="-mt-3 flex flex-col items-center rounded-2xl border border-[#1f3a2b]/15 bg-[#f6f8f1]/95 px-5 py-2.5 shadow-2xl"
              >
                <svg
                  viewBox="0 0 120 68"
                  className="h-14 w-24"
                  fill="none"
                >
                  {/* Speed lines */}
                  <path
                    d="M4 26 H18 M8 36 H22"
                    stroke="#c8832a"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  {/* Cart Basket */}
                  <path
                    d="M28 16 H96 L88 44 H36 Z"
                    fill="#1f3a2b"
                  />
                  <path
                    d="M34 22 H90 L85 38 H39 Z"
                    fill="#dce9d5"
                    fillOpacity="0.22"
                  />
                  {/* Handle */}
                  <path
                    d="M20 12 H28 L36 44"
                    stroke="#4a2c14"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Amber accent stripe */}
                  <path
                    d="M36 44 H88"
                    stroke="#c8832a"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                  {/* Spinning Wheels */}
                  <motion.g
                    animate={{ rotate: 360 }}
                    transition={{
                      duration: 0.6,
                      repeat: Infinity,
                      ease: 'linear',
                    }}
                    style={{ originX: '44px', originY: '56px' }}
                  >
                    <circle cx="44" cy="56" r="7" fill="#4a2c14" />
                    <circle cx="44" cy="56" r="2.5" fill="#f6f8f1" />
                  </motion.g>
                  <motion.g
                    animate={{ rotate: 360 }}
                    transition={{
                      duration: 0.6,
                      repeat: Infinity,
                      ease: 'linear',
                    }}
                    style={{ originX: '80px', originY: '56px' }}
                  >
                    <circle cx="80" cy="56" r="7" fill="#4a2c14" />
                    <circle cx="80" cy="56" r="2.5" fill="#f6f8f1" />
                  </motion.g>
                </svg>
              </motion.div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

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
            className="fixed bottom-20 left-4 right-4 z-[60] mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-[#1f3a2b]/20 bg-[#1f3a2b] px-4 py-3 text-[#f6f8f1] shadow-xl sm:bottom-6 sm:left-6 sm:right-auto"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#dce9d5]" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#dce9d5]">
                  Added to your bag
                </p>
                <p className="truncate text-xs text-[#f6f8f1]/90">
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
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full bg-[#c8832a] px-3.5 py-1.5 text-xs font-bold text-[#1b1208] transition-colors active:bg-[#b0711f] md:hover:bg-[#b0711f]"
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
