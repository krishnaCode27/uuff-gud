import { Benefits } from '@/components/home/Benefits';
import { BrandStory } from '@/components/home/BrandStory';
import { Flavours } from '@/components/home/Flavours';
import { Hero } from '@/components/home/Hero';
import { MakingProcess } from '@/components/home/MakingProcess';
import { OrderInfo } from '@/components/home/OrderInfo';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';

export default function Home() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <Flavours />
        <Benefits />
        <MakingProcess />
        <BrandStory />
        <OrderInfo />
      </main>
      <Footer />
    </>
  );
}
