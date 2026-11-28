'use client';

import { motion } from 'framer-motion';

export function SugarcaneLeaf({
  className = '',
  flip = false,
}: {
  className?: string;
  flip?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 120 220"
      fill="none"
      aria-hidden="true"
      className={className}
      style={flip ? { transform: 'scaleX(-1)' } : undefined}
    >
      <path
        d="M58 214C56 164 46 112 20 56C40 72 56 98 63 130C68 92 78 46 102 10C92 64 84 128 70 214H58Z"
        fill="currentColor"
        fillOpacity="0.16"
      />
      <path
        d="M62 214C62 152 67 88 94 24"
        stroke="currentColor"
        strokeOpacity="0.28"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Illustrated traditional open-pan (kadhai) jaggery-making scene with
 * sugarcane stalks, simmering golden gud, warm embers, and gentle steam.
 */
export function TraditionalKadhaiScene({
  variant = 'hero',
}: {
  variant?: 'hero' | 'story';
}) {
  const isHero = variant === 'hero';

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-[#70452b]/15 bg-gradient-to-b from-[#e8efe2] via-[#f4ebd6] to-[#e4caa0] shadow-inner ${
        isHero ? 'p-6 md:p-8' : 'p-6 md:p-7'
      }`}
    >
      {/* Subtle warm radial glow behind the kadhai */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-[radial-gradient(ellipse_at_bottom,rgba(182,115,50,0.22),transparent_70%)]"
      />

      <svg
        viewBox="0 0 640 280"
        className="relative z-10 mx-auto h-auto w-full max-w-2xl"
        role="img"
        aria-label="Illustration of traditional Indian open-pan jaggery making with sugarcane stalks"
      >
        <defs>
          <linearGradient id={`sky-${variant}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#dce9d5" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#f6f2e7" stopOpacity="0.1" />
          </linearGradient>
          <linearGradient id={`gud-${variant}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#9d5c24" />
            <stop offset="50%" stopColor="#c88535" />
            <stop offset="100%" stopColor="#8c4f1d" />
          </linearGradient>
          <linearGradient id={`kadhai-${variant}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4c3324" />
            <stop offset="100%" stopColor="#2c1c12" />
          </linearGradient>
        </defs>

        <rect width="640" height="280" rx="18" fill={`url(#sky-${variant})`} />

        {/* Distant sugarcane field silhouettes */}
        <g stroke="#5c7d52" strokeOpacity="0.32" strokeWidth="4" strokeLinecap="round">
          <path d="M52 240 V92 M52 130 Q34 114 22 118 M52 155 Q72 138 84 142" />
          <path d="M84 240 V72 M84 112 Q64 95 50 98 M84 138 Q104 120 116 126" />
          <path d="M114 240 V106 M114 145 Q96 130 85 134" />
          <path d="M532 240 V100 M532 138 Q514 122 500 125 M532 162 Q550 146 562 150" />
          <path d="M564 240 V78 M564 116 Q544 100 532 104 M564 142 Q584 124 598 130" />
          <path d="M594 240 V112 M594 148 Q612 132 622 136" />
        </g>

        {/* Earthen stove (Chulha) & warm embers */}
        <path
          d="M190 250 L215 196 H425 L450 250 Z"
          fill="#70452b"
          fillOpacity="0.88"
        />
        <path d="M256 250 C266 218 374 218 384 250 Z" fill="#2c1a10" />
        <motion.ellipse
          cx="320"
          cy="242"
          rx="42"
          ry="11"
          fill="#e27d29"
          animate={{ opacity: [0.65, 0.95, 0.65], scale: [0.98, 1.03, 0.98] }}
          transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* Traditional Iron Kadhai (Open Pan) */}
        <path
          d="M168 158 C176 216 464 216 472 158 Z"
          fill={`url(#kadhai-${variant})`}
        />
        {/* Handles */}
        <path
          d="M168 162 C146 154 148 176 172 174"
          stroke="#3b261a"
          strokeWidth="6"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M472 162 C494 154 492 176 468 174"
          stroke="#3b261a"
          strokeWidth="6"
          fill="none"
          strokeLinecap="round"
        />

        {/* Simmering Golden Jaggery */}
        <ellipse cx="320" cy="158" rx="148" ry="20" fill={`url(#gud-${variant})`} />
        <ellipse
          cx="320"
          cy="156"
          rx="116"
          ry="11"
          fill="#e4a94d"
          fillOpacity="0.45"
        />

        {/* Wooden ladle / stirrer */}
        <path
          d="M352 158 L418 82"
          stroke="#61391f"
          strokeWidth="7"
          strokeLinecap="round"
        />

        {/* Gentle rising steam wisps */}
        <motion.path
          d="M255 138 C246 116 266 96 256 72"
          stroke="#ffffff"
          strokeOpacity="0.55"
          strokeWidth="3.5"
          strokeLinecap="round"
          fill="none"
          animate={{ y: [4, -8, 4], opacity: [0.3, 0.65, 0.3] }}
          transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.path
          d="M318 132 C308 106 330 84 318 58"
          stroke="#ffffff"
          strokeOpacity="0.6"
          strokeWidth="4"
          strokeLinecap="round"
          fill="none"
          animate={{ y: [6, -10, 6], opacity: [0.35, 0.75, 0.35] }}
          transition={{ duration: 4.8, delay: 0.6, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.path
          d="M380 140 C372 118 390 98 380 76"
          stroke="#ffffff"
          strokeOpacity="0.5"
          strokeWidth="3.5"
          strokeLinecap="round"
          fill="none"
          animate={{ y: [4, -7, 4], opacity: [0.25, 0.6, 0.25] }}
          transition={{ duration: 3.9, delay: 1.1, repeat: Infinity, ease: 'easeInOut' }}
        />
      </svg>

      <div className="relative z-10 mt-4 flex flex-wrap items-center justify-center gap-2 text-[11px] font-medium tracking-wide text-[#5a3b27] sm:gap-3 sm:text-xs">
        <span className="rounded-full bg-white/85 px-3 py-1">
          100% Traditional Open-Pan Kadhai
        </span>
        <span className="rounded-full bg-white/85 px-3 py-1">
          Fresh Sugarcane Harvest
        </span>
        <span className="rounded-full bg-white/85 px-3 py-1">
          Crafted in Small Batches
        </span>
      </div>
    </div>
  );
}

const FLAVOUR_ACCENTS: Record<
  string,
  { bg: string; block: string; highlight: string; garnish: string; label: string }
> = {
  original: {
    bg: 'from-[#f4e4c1] to-[#e6c48c]',
    block: '#9c5a25',
    highlight: '#c57e3a',
    garnish: '#70452b',
    label: 'Pure Classic Gud',
  },
  badam: {
    bg: 'from-[#f2e2c4] to-[#dfc294]',
    block: '#965624',
    highlight: '#bd7938',
    garnish: '#d6a56e',
    label: 'Roasted Almonds',
  },
  kaju: {
    bg: 'from-[#f5e9cf] to-[#e4ce9f]',
    block: '#a6652c',
    highlight: '#cf8c46',
    garnish: '#f4e3be',
    label: 'Rich Cashews',
  },
  akhrot: {
    bg: 'from-[#ebe0c8] to-[#d6be96]',
    block: '#7f4821',
    highlight: '#a66734',
    garnish: '#5d3419',
    label: 'Crunchy Walnuts',
  },
  pista: {
    bg: 'from-[#e5ecd8] to-[#d5dec2]',
    block: '#8d5324',
    highlight: '#b47539',
    garnish: '#7a9a5b',
    label: 'Green Pistachios',
  },
  'mixed-dry-fruit': {
    bg: 'from-[#f3e3c9] to-[#dfbf90]',
    block: '#8f4f20',
    highlight: '#bc7533',
    garnish: '#7a9a5b',
    label: 'Assorted Dry Fruits',
  },
  'til-peanut': {
    bg: 'from-[#f3e6cb] to-[#e5ca98]',
    block: '#9b5c26',
    highlight: '#c37f3b',
    garnish: '#f8edd2',
    label: 'Sesame & Peanuts',
  },
};

export function FlavourIllustration({ slug }: { slug: string }) {
  const palette = FLAVOUR_ACCENTS[slug] ?? FLAVOUR_ACCENTS.original;

  return (
    <div
      className={`relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br ${palette.bg}`}
    >
      <svg
        viewBox="0 0 240 170"
        className="h-full w-full transition-transform duration-500 ease-out group-hover:scale-105"
        aria-hidden="true"
      >
        {/* Subtle rustic plate */}
        <ellipse cx="120" cy="128" rx="82" ry="18" fill="#70452b" fillOpacity="0.14" />
        <ellipse cx="120" cy="124" rx="74" ry="14" fill="#fffdf8" fillOpacity="0.65" />

        {/* Artisanal jaggery blocks */}
        <rect
          x="68"
          y="72"
          width="58"
          height="46"
          rx="10"
          fill={palette.block}
        />
        <rect
          x="74"
          y="76"
          width="46"
          height="14"
          rx="6"
          fill={palette.highlight}
          fillOpacity="0.55"
        />
        <rect
          x="114"
          y="82"
          width="58"
          height="42"
          rx="10"
          fill={palette.highlight}
        />
        <rect
          x="120"
          y="86"
          width="46"
          height="12"
          rx="5"
          fill="#f4c77b"
          fillOpacity="0.35"
        />

        {/* Garnish accents representing nuts / sesame / herbs */}
        <circle cx="94" cy="96" r="4.5" fill={palette.garnish} />
        <circle cx="138" cy="102" r="5" fill={palette.garnish} />
        <circle cx="152" cy="96" r="3.5" fill={palette.garnish} fillOpacity="0.85" />
        <circle cx="106" cy="108" r="3" fill={palette.garnish} fillOpacity="0.8" />
        <ellipse cx="144" cy="112" rx="6" ry="3.5" fill={palette.garnish} />
      </svg>

      <span className="absolute bottom-2.5 left-3 rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-medium text-[#5a3b27] backdrop-blur-xs">
        {palette.label}
      </span>
    </div>
  );
}

