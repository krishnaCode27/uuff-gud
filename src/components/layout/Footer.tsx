'use client';

import { motion } from 'framer-motion';
import { Mail, MapPin, ShieldCheck } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { site } from '@/data/site';

export function Footer() {
  return (
    <motion.footer
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.6 }}
      className="bg-[#4a2c14] px-5 pb-24 pt-12 text-[#f6f8f1] sm:px-6 md:pb-12"
    >
      <div className="mx-auto flex max-w-6xl flex-col justify-between gap-8 md:flex-row md:items-start">
        <div className="max-w-md">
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

          <div className="mt-4 space-y-1.5 text-xs text-[#dce9d5]/85">
            <p className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#c8832a]" />
              <span>{site.address}</span>
            </p>
            <p className="flex items-center gap-2">
              <Mail className="h-3.5 w-3.5 shrink-0 text-[#c8832a]" />
              <a href={`mailto:${site.email}`} className="hover:underline">
                {site.email}
              </a>
            </p>
            <p className="flex items-center gap-2">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#c8832a]" />
              <span>FSSAI Lic. No. {site.fssai}</span>
            </p>
          </div>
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
    </motion.footer>
  );
}
