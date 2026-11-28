'use client';

import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
} from 'framer-motion';
import { Check, ShoppingBag } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';

const ease = [0.22, 1, 0.36, 1] as const;

/** Hero headline: words rise once on page load (the single orchestrated entrance). */
export function HeroTitle({
  text,
  className = '',
}: {
  text: string;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <h1
      aria-label={text}
      className={`text-[clamp(2.6rem,8.5vw,6.2rem)] ${className}`}
    >
      {text.split(' ').map((w, i) => (
        <span
          key={i}
          style={{
            display: 'inline-block',
            overflow: 'hidden',
            verticalAlign: 'bottom',
            paddingBottom: '.08em',
          }}
        >
          <motion.span
            aria-hidden
            style={{ display: 'inline-block', marginRight: '.25em' }}
            initial={reduce ? false : { y: '110%' }}
            animate={{ y: 0 }}
            transition={{ duration: 1, ease, delay: 0.25 + i * 0.08 }}
          >
            {w}
          </motion.span>
        </span>
      ))}
    </h1>
  );
}

/** Wrap the "From Sugarcane to Delicious Gud" steps. The amber line fills as you scroll. */
export function ProcessLine({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 75%', 'end 60%'],
  });
  const scaleY = useSpring(scrollYProgress, { stiffness: 90, damping: 24 });
  return (
    <div ref={ref} className="process">
      <div className="process-track" />
      <motion.div className="process-fill" style={{ scaleY }} />
      {children}
    </div>
  );
}

/** Tactile Add to Bag button with animated icon swap, colour shift, and ripple confirmation. */
export function AddToBagButton({
  onAdd,
  className = '',
}: {
  onAdd: () => void;
  className?: string;
}) {
  const [done, setDone] = useState(false);
  const [pulseKey, setPulseKey] = useState(0);

  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.95 }}
      className={`btn relative overflow-hidden ${
        done
          ? 'bg-[#1f3a2b] text-[#f6f8f1] hover:bg-[#1f3a2b]'
          : 'btn-amber'
      } ${className}`}
      onClick={() => {
        onAdd();
        setDone(true);
        setPulseKey((k) => k + 1);
        setTimeout(() => setDone(false), 1600);
      }}
    >
      {pulseKey > 0 && (
        <motion.span
          key={pulseKey}
          aria-hidden="true"
          initial={{ scale: 0.4, opacity: 0.55 }}
          animate={{ scale: 2.2, opacity: 0 }}
          transition={{ duration: 0.55, ease }}
          className="pointer-events-none absolute inset-0 rounded-full bg-white/30"
        />
      )}

      <AnimatePresence mode="wait" initial={false}>
        {done ? (
          <motion.span
            key="done"
            initial={{ y: 12, opacity: 0, scale: 0.9 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -12, opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.24, ease }}
            className="relative z-10 inline-flex items-center gap-2"
          >
            <Check className="h-4 w-4 text-[#dce9d5]" />
            Added to bag
          </motion.span>
        ) : (
          <motion.span
            key="add"
            initial={{ y: 12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -12, opacity: 0 }}
            transition={{ duration: 0.24, ease }}
            className="relative z-10 inline-flex items-center gap-2"
          >
            <ShoppingBag className="h-4 w-4" />
            Add to Bag
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

/** Staggers the 7 flavour cards in once as the grid enters view. */
export function CardGrid({
  children,
  className,
}: {
  children: ReactNode[];
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '-80px' }}
      variants={{ show: { transition: { staggerChildren: 0.07 } } }}
    >
      {children.map((c, i) => (
        <motion.div
          key={i}
          variants={{
            hidden: { opacity: 0, y: 28 },
            show: { opacity: 1, y: 0, transition: { duration: 0.8, ease } },
          }}
        >
          {c}
        </motion.div>
      ))}
    </motion.div>
  );
}
