/**
 * Lightweight, zero-JS Indian countryside atmosphere using pure CSS transforms
 * and inline vector silhouettes. Automatically simplifies on small screens and
 * disables motion when prefers-reduced-motion is enabled.
 */
export function CountrysideBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Warm morning sunlight & soft sky gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#dce9d5]/75 via-[#eef2e6]/70 to-[#f6f2e7]" />
      <div className="absolute -top-20 left-1/2 h-72 w-[38rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(232,188,108,0.24),transparent_70%)]" />

      {/* Slowly drifting soft cream clouds */}
      <svg
        viewBox="0 0 900 180"
        className="animate-uufff-cloud absolute inset-x-0 top-2 h-24 w-full opacity-55 sm:h-32"
        preserveAspectRatio="none"
      >
        <path
          d="M70 95 C90 72 130 70 152 86 C172 68 214 74 226 95 Z"
          fill="#fffdf8"
          fillOpacity="0.65"
        />
        <path
          d="M610 72 C632 48 678 46 702 64 C724 46 772 52 786 72 Z"
          fill="#fffdf8"
          fillOpacity="0.55"
        />
      </svg>

      <svg
        viewBox="0 0 900 180"
        className="animate-uufff-cloud-slow absolute inset-x-0 top-10 hidden h-28 w-full opacity-45 sm:block"
        preserveAspectRatio="none"
      >
        <path
          d="M340 86 C362 64 405 62 426 78 C446 60 490 66 504 86 Z"
          fill="#fffdf8"
          fillOpacity="0.6"
        />
      </svg>

      {/* Distant village horizon & tree foliage */}
      <svg
        viewBox="0 0 1200 220"
        className="absolute inset-x-0 top-20 h-36 w-full opacity-25 sm:top-16 sm:h-44"
        preserveAspectRatio="none"
      >
        {/* Rolling fields */}
        <path
          d="M0 185 Q260 135 560 172 T1200 164 L1200 220 L0 220 Z"
          fill="#8aa87c"
          fillOpacity="0.32"
        />
        {/* Traditional rural hut silhouette */}
        <path
          d="M930 165 L965 138 L1000 165 Z M938 165 H992 V188 H938 Z"
          fill="#70452b"
          fillOpacity="0.28"
        />
        {/* Swaying village tree crown */}
        <g className="animate-uufff-sway-delayed">
          <circle cx="1055" cy="145" r="24" fill="#5c7d52" fillOpacity="0.32" />
          <circle cx="1078" cy="152" r="18" fill="#4c6b42" fillOpacity="0.28" />
        </g>
      </svg>

      {/* Left & Right gently swaying sugarcane stalks */}
      <svg
        viewBox="0 0 140 240"
        className="animate-uufff-sway absolute -left-5 top-8 h-44 w-24 text-[#4c6b42] opacity-25 sm:left-0 sm:h-56 sm:w-28 sm:opacity-35"
      >
        <path
          d="M42 236 V54 M42 104 Q16 84 4 92 M42 138 Q68 118 82 126"
          stroke="currentColor"
          strokeWidth="5"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M72 236 V88 M72 130 Q50 112 36 118 M72 162 Q98 144 112 150"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          fill="none"
        />
      </svg>

      <svg
        viewBox="0 0 140 240"
        className="animate-uufff-sway-delayed absolute -right-5 top-12 h-44 w-24 text-[#4c6b42] opacity-25 sm:right-0 sm:h-56 sm:w-28 sm:opacity-35"
      >
        <path
          d="M98 236 V54 M98 104 Q124 84 136 92 M98 138 Q72 118 58 126"
          stroke="currentColor"
          strokeWidth="5"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M68 236 V88 M68 130 Q90 112 104 118 M68 162 Q42 144 28 150"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          fill="none"
        />
      </svg>

      {/* Minimal floating golden dust motes (desktop/tablet only for mobile FPS) */}
      <div className="hidden sm:block">
        <span className="animate-uufff-dust absolute left-[18%] top-20 h-1.5 w-1.5 rounded-full bg-[#c88a3b]/45" />
        <span
          className="animate-uufff-dust absolute left-[72%] top-28 h-2 w-2 rounded-full bg-[#c88a3b]/35"
          style={{ animationDelay: '2.1s' }}
        />
        <span
          className="animate-uufff-dust absolute left-[46%] top-14 h-1.5 w-1.5 rounded-full bg-[#7a9a5b]/40"
          style={{ animationDelay: '3.6s' }}
        />
      </div>
    </div>
  );
}

