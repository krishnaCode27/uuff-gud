import type { Metadata, Viewport } from 'next';
import { Fraunces, Hanken_Grotesk } from 'next/font/google';
import { BagDrawer } from '@/components/bag/BagDrawer';
import { BagProvider } from '@/components/bag/BagProvider';
import { MobileBottomBar } from '@/components/layout/MobileBottomBar';
import { MotionProvider } from '@/components/motion/MotionProvider';
import { FloatingWhatsApp } from '@/components/ui/FloatingWhatsApp';
import { SiteLoader } from '@/components/ui/SiteLoader';
import './globals.css';

const fraunces = Fraunces({
  subsets: ['latin'],
  weight: ['500'],
  variable: '--font-fraunces',
  display: 'swap',
});

const hanken = Hanken_Grotesk({
  subsets: ['latin'],
  variable: '--font-hanken',
  display: 'swap',
});

const LIVE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || 'https://tridevanaturals.vercel.app';
const ABSOLUTE_OG_IMAGE = `${LIVE_URL}/images/logo/uufff-logo.jpg`;

export const metadata: Metadata = {
  metadataBase: new URL(LIVE_URL),
  title: 'UUFFF – Dil Se Delicious | Traditional Open-Pan Indian Jaggery (Gud)',
  description:
    'Handcrafted traditional open-pan Indian jaggery (gud) in 7 authentic flavours: Original, Badam, Kaju, Akhrot, Pista, Mixed Dry Fruit, and Til & Peanut.',
  icons: {
    icon: '/images/logo/uufff-logo.jpg',
    apple: '/images/logo/uufff-logo.jpg',
  },
  openGraph: {
    title: 'UUFFF – Dil Se Delicious | Traditional Open-Pan Jaggery',
    description:
      'Authentic traditional Indian jaggery prepared in open pans from fresh sugarcane in 7 wholesome flavours.',
    url: LIVE_URL,
    siteName: 'UUFFF – Dil Se Delicious',
    type: 'website',
    images: [
      {
        url: ABSOLUTE_OG_IMAGE,
        width: 1024,
        height: 1024,
        alt: 'UUFFF – Dil Se Delicious',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'UUFFF – Dil Se Delicious | Traditional Open-Pan Jaggery',
    description:
      'Authentic traditional Indian jaggery prepared in open pans from fresh sugarcane in 7 wholesome flavours.',
    images: [ABSOLUTE_OG_IMAGE],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#1f3a2b',
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${fraunces.variable} ${hanken.variable}`}>
      <body id="top" className="antialiased">
        <MotionProvider>
          <SiteLoader />
          <BagProvider>
            {children}
            <BagDrawer />
            <MobileBottomBar />
            <FloatingWhatsApp />
          </BagProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
