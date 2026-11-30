import type { Metadata } from 'next';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { CheckoutClient } from '@/components/payment/CheckoutClient';
import { site } from '@/data/site';
import { getPaymentSettings } from '@/lib/payment/store';

export const metadata: Metadata = {
  title: `Checkout | ${site.brand} – ${site.tagline}`,
  description:
    'Complete your delivery details, view manual UPI payment instructions, and send your order on WhatsApp.',
};

export const dynamic = 'force-dynamic';

export default async function CheckoutPage() {
  let upiId = '';
  let payeeName = '';
  try {
    const settings = await getPaymentSettings();
    upiId = settings.upiId ?? '';
    payeeName = settings.payeeName ?? '';
  } catch {
    upiId = '';
    payeeName = '';
  }

  return (
    <>
      <Navbar />
      <main className="min-h-[70dvh] bg-[#f6f2e7]">
        <CheckoutClient upiId={upiId} payeeName={payeeName} />
      </main>
      <Footer />
    </>
  );
}
