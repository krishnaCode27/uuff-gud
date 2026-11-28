import type { Metadata } from 'next';
import { AdminPaymentsClient } from '@/components/admin/AdminPaymentsClient';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { site } from '@/data/site';
import {
  isAdminAuthenticated,
  isAdminPasswordConfigured,
} from '@/lib/payment/auth';
import { listAuditLogs, listOrders } from '@/lib/payment/store';

export const metadata: Metadata = {
  title: `Admin Payments | ${site.brand}`,
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

export default async function AdminPaymentsPage() {
  const [authenticated, passwordConfigured] = await Promise.all([
    isAdminAuthenticated(),
    Promise.resolve(isAdminPasswordConfigured()),
  ]);

  const [initialOrders, initialAuditLogs] = authenticated
    ? await Promise.all([listOrders(), listAuditLogs()])
    : [[], []];

  return (
    <>
      <Navbar />
      <main className="min-h-[75dvh] bg-[#f6f2e7]">
        <AdminPaymentsClient
          initialAuthenticated={authenticated}
          passwordConfigured={passwordConfigured}
          initialOrders={initialOrders}
          initialAuditLogs={initialAuditLogs}
        />
      </main>
      <Footer />
    </>
  );
}

