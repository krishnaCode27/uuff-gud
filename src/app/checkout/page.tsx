import type { Metadata } from 'next';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { CheckoutClient } from '@/components/payment/CheckoutClient';
import { site } from '@/data/site';

export const metadata: Metadata = {
  title: `Checkout | ${site.brand} – ${site.tagline}`,
  description: 'Complete your delivery details and proceed to manual UPI payment.',
};

export default function CheckoutPage() {
  return (
    <>
      <Navbar />
      <main className="min-h-[70dvh] bg-[#f6f2e7]">
        <CheckoutClient />
      </main>
      <Footer />
    </>
  );
}

