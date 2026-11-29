import Link from 'next/link';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';

export default function NotFound() {
  return (
    <>
      <Navbar />
      <main className="flex min-h-[70dvh] flex-col items-center justify-center bg-[#f6f8f1] px-4 py-16 text-center">
        <p className="text-xs font-bold uppercase tracking-widest text-[#c8832a]">
          404 · Page Not Found
        </p>
        <h1 className="mt-3 font-display text-3xl font-medium text-[#1f3a2b] sm:text-5xl">
          We couldn&apos;t find that page
        </h1>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-[#4d5f53] sm:text-base">
          The page or product link you opened may have moved. Explore our 7
          traditional Gud flavours below.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn">
            Back to Home
          </Link>
          <Link href="/#flavours" className="btn btn-amber">
            Shop 7 Flavours
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
