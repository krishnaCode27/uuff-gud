import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { PaymentClient } from '@/components/payment/PaymentClient';
import { site } from '@/data/site';
import { paymentConfig } from '@/lib/payment/config';
import { getOrderById } from '@/lib/payment/store';

export const metadata: Metadata = {
  title: `UPI Payment | ${site.brand} – ${site.tagline}`,
  description: 'Complete your manual UPI payment and submit your transaction reference.',
};

export const dynamic = 'force-dynamic';

export default async function PaymentPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;
  const order = await getOrderById(orderId);

  if (!order) {
    notFound();
  }

  const rawUtr = order.paymentSubmission?.utr ?? null;
  const maskedUtr =
    rawUtr && rawUtr.length > 4 ? `****${rawUtr.slice(-4)}` : rawUtr;

  return (
    <>
      <Navbar />
      <main className="min-h-[75dvh] bg-[#f6f2e7]">
        <PaymentClient
          initialOrder={{
            orderId: order.orderId,
            items: order.items,
            totalKg: order.totalKg,
            subtotal: order.subtotal,
            courierCharges: order.courierCharges,
            totalAmount: order.totalAmount,
            customerName: order.customer.name,
            city: order.customer.city,
            state: order.customer.state,
            status: order.status,
            paymentStatus: order.paymentStatus,
            rejectionReason: order.rejectionReason,
            submittedAt: order.paymentSubmission?.submittedAt ?? null,
            submittedUtr: maskedUtr,
            verifiedAt: order.verifiedAt,
          }}
          upiQrImage={paymentConfig.upiQrImage}
          upiId={paymentConfig.upiId}
          qrSeconds={paymentConfig.qrSessionSeconds}
        />
      </main>
      <Footer />
    </>
  );
}

