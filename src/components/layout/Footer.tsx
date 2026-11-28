import Image from 'next/image';
import Link from 'next/link';
import { site } from '@/data/site';

export function Footer() {
  return (
    <footer className="bg-[#4a2c14] px-6 py-12 text-[#f6f8f1]">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
        <div>
          <Link href="/" className="inline-flex items-center gap-3">
            <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border border-white/25 bg-[#f6f8f1]">
              <Image
                src={site.logo}
                alt={`${site.brand} logo`}
                fill
                loading="lazy"
                sizes="40px"
                className="object-cover"
              />
            </span>
            <span className="font-display text-lg font-medium text-[#f6f8f1]">
              {site.brand} – {site.tagline}
            </span>
          </Link>
          <p className="mt-2 text-sm text-[#dce9d5]/85">{site.slogan}</p>
          <p className="mt-1 text-xs text-[#dce9d5]/70">
            Crafted by {site.owner}
          </p>
        </div>

        <nav aria-label="Footer links" className="flex flex-wrap gap-5 text-sm">
          <Link href="/#flavours" className="text-[#dce9d5]/90 hover:text-white">
            Flavours
          </Link>
          <Link href="/#benefits" className="text-[#dce9d5]/90 hover:text-white">
            Benefits
          </Link>
          <Link href="/#process" className="text-[#dce9d5]/90 hover:text-white">
            Process
          </Link>
          <Link href="/#story" className="text-[#dce9d5]/90 hover:text-white">
            Our Heritage
          </Link>
          <Link href="/#order" className="text-[#dce9d5]/90 hover:text-white">
            Order
          </Link>
        </nav>
      </div>
    </footer>
  );
}
