import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { ProductDetailView } from '@/components/products/ProductDetailView';
import { flavours, getFlavourBySlug } from '@/data/products';
import { site } from '@/data/site';

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return flavours.map((flavour) => ({
    slug: flavour.slug,
  }));
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = getFlavourBySlug(slug);

  if (!product) {
    return {
      title: `Product Not Found | ${site.brand}`,
    };
  }

  const liveUrl =
    process.env.NEXT_PUBLIC_SITE_URL || 'https://tridevanaturals.vercel.app';
  const imageUrl = `${liveUrl}${product.image}`;

  return {
    title: `${product.name} – ₹${product.price}/kg | ${site.brand} – ${site.tagline}`,
    description: `${product.intro} ${product.description}`,
    openGraph: {
      title: `${product.name} | ${site.brand}`,
      description: product.intro,
      images: [{ url: imageUrl, alt: product.name }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${product.name} | ${site.brand}`,
      description: product.intro,
      images: [imageUrl],
    },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = getFlavourBySlug(slug);

  if (!product) {
    notFound();
  }

  const otherFlavours = flavours.filter((f) => f.slug !== product.slug);

  return (
    <>
      <Navbar />
      <main>
        <ProductDetailView product={product} otherFlavours={otherFlavours} />
      </main>
      <Footer />
    </>
  );
}

