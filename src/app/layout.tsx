import type { Metadata, Viewport } from 'next';
import { BagDrawer } from '@/components/bag/BagDrawer';
import { BagProvider } from '@/components/bag/BagProvider';
import { MotionProvider } from '@/components/motion/MotionProvider';
import { FloatingWhatsApp } from '@/components/ui/FloatingWhatsApp';
import './globals.css';

export const metadata: Metadata = {
  title: 'UUFFF – Dil Se Delicious',
  description: 'Traditional jaggery, rooted in tradition and crafted with care.',
  icons: {
    icon: '/images/logo/uufff-logo.jpg',
    apple: '/images/logo/uufff-logo.jpg',
  },
  openGraph: {
    title: 'UUFFF – Dil Se Delicious',
    description: 'Traditional jaggery, rooted in tradition and crafted with care.',
    images: [
      {
        url: '/images/logo/uufff-logo.jpg',
        alt: 'UUFFF – Dil Se Delicious Logo',
      },
    ],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#dce9d5',
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body id="top" className="antialiased">
        <MotionProvider>
          <BagProvider>
            {children}
            <BagDrawer />
            <FloatingWhatsApp />
          </BagProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
