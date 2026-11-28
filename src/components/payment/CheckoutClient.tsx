'use client';

import { ArrowLeft, Lock, ShieldAlert, ShoppingBag } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { useBag } from '@/components/bag/BagProvider';
import { Button } from '@/components/ui/Button';
import { calculateCourierCharges } from '@/lib/payment/config';

export function CheckoutClient() {
  const router = useRouter();
  const { items, totalItems, subtotal } = useBag();

  const [idempotencyKey] = useState(() =>
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random()}`
  );
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pin, setPin] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const courierCharges =
    totalItems > 0 ? calculateCourierCharges(stateName, totalItems) : 0;
  const totalAmount = subtotal + courierCharges;

  if (items.length === 0) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#e8efe2] text-[#4c6b42]">
          <ShoppingBag className="h-8 w-8" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold text-[#28352a]">
          Your Bag is Empty
        </h1>
        <p className="mt-2 text-sm text-[#28352a]/75">
          Add your favourite traditional Gud flavours before proceeding to
          checkout.
        </p>
        <Link
          href="/#flavours"
          className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#70452b] px-6 py-2.5 text-sm font-semibold text-[#f6f2e7]"
        >
          Browse 7 Flavours
        </Link>
      </section>
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');

    if (!/^\d{6}$/.test(pin.trim())) {
      setError('Please enter a valid 6-digit PIN code.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idempotencyKey,
          items: items.map((i) => ({
            slug: i.flavour.slug,
            quantity: i.quantity,
          })),
          customer: {
            name: name.trim(),
            phone: phone.trim(),
            address: address.trim(),
            city: city.trim(),
            state: stateName.trim(),
            pin: pin.trim(),
          },
        }),
      });

      const data = (await res.json()) as { orderId?: string; error?: string };
      if (!res.ok || !data.orderId) {
        setError(data.error ?? 'Could not create order. Please try again.');
        setSubmitting(false);
        return;
      }

      router.push(`/payment/${data.orderId}`);
    } catch {
      setError('Network error while creating your order. Please try again.');
      setSubmitting(false);
    }
  }

  const inputClass =
    'mt-1.5 min-h-[44px] w-full rounded-xl border border-[#70452b]/20 bg-white px-3.5 py-2.5 text-base text-[#28352a] outline-none transition-colors sm:text-sm focus:border-[#70452b] focus:ring-2 focus:ring-[#70452b]/15';

  return (
    <section className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <Link
        href="/#flavours"
        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#70452b]/20 bg-white/85 px-3.5 py-1.5 text-xs font-semibold text-[#28352a] hover:text-[#70452b]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Shop
      </Link>

      <h1 className="mt-4 font-display text-2xl font-bold text-[#28352a] sm:text-3xl">
        Checkout &amp; Delivery Details
      </h1>

      <div className="mt-6 grid items-start gap-7 lg:grid-cols-12">
        {/* Order Summary */}
        <div className="rounded-2xl border border-[#70452b]/15 bg-white/90 p-4 shadow-xs sm:p-6 lg:order-2 lg:col-span-5">
          <h2 className="font-display text-lg font-semibold text-[#28352a]">
            Order Summary ({totalItems} kg)
          </h2>

          <ul className="mt-4 divide-y divide-[#70452b]/10">
            {items.map((item) => (
              <li
                key={item.flavour.slug}
                className="flex items-center justify-between gap-3 py-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-[#f4e8d2]">
                    <Image
                      src={item.flavour.image}
                      alt={item.flavour.name}
                      fill
                      sizes="48px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#28352a]">
                      {item.flavour.name}
                    </p>
                    <p className="text-xs text-[#5a6658]">
                      {item.quantity} kg × ₹{item.flavour.price}/kg
                    </p>
                  </div>
                </div>
                <span className="shrink-0 text-sm font-bold text-[#70452b]">
                  ₹{item.lineTotal}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 space-y-2 border-t border-[#70452b]/12 pt-4 text-sm">
            <div className="flex justify-between text-[#28352a]/80">
              <span>Products Subtotal</span>
              <span className="font-semibold">₹{subtotal}</span>
            </div>
            <div className="flex justify-between text-[#28352a]/80">
              <span>Courier Charges</span>
              <span className="font-semibold">₹{courierCharges}</span>
            </div>
            <div className="flex justify-between border-t border-[#70452b]/12 pt-2.5 text-base font-bold text-[#28352a]">
              <span>Final Payable Amount</span>
              <span className="font-display text-xl text-[#70452b]">
                ₹{totalAmount}
              </span>
            </div>
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-xl bg-[#e8efe2] px-3.5 py-2.5 text-xs text-[#28352a]/85">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#70452b]" />
            <p>
              <strong>No Cash on Delivery (COD).</strong> Advance UPI payment is
              required. Your order is confirmed only after payment verification.
            </p>
          </div>
        </div>

        {/* Customer Details Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[#70452b]/15 bg-white/90 p-4 shadow-xs sm:p-6 lg:order-1 lg:col-span-7"
        >
          <h2 className="font-display text-lg font-semibold text-[#28352a]">
            Delivery Information
          </h2>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-[#28352a]">
              Full Name *
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className={inputClass}
                required
              />
            </label>

            <label className="block text-xs font-semibold text-[#28352a]">
              Mobile Number *
              <input
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit mobile number"
                className={inputClass}
                required
              />
            </label>

            <label className="block text-xs font-semibold text-[#28352a] sm:col-span-2">
              Complete Address *
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House/Flat No., Street, Landmark"
                className={inputClass}
                required
              />
            </label>

            <label className="block text-xs font-semibold text-[#28352a]">
              City *
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City"
                className={inputClass}
                required
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs font-semibold text-[#28352a]">
                State *
                <input
                  type="text"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  placeholder="State"
                  className={inputClass}
                  required
                />
              </label>
              <label className="block text-xs font-semibold text-[#28352a]">
                PIN Code *
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="6-digit PIN"
                  className={inputClass}
                  required
                />
              </label>
            </div>
          </div>

          {error && (
            <p className="mt-4 text-xs font-semibold text-red-700" role="alert">
              {error}
            </p>
          )}

          <div className="mt-6">
            <Button
              type="submit"
              variant="primary"
              className="w-full"
            >
              <Lock className="h-4 w-4" />
              {submitting
                ? 'Creating Order...'
                : `Proceed to UPI Payment (₹${totalAmount})`}
            </Button>
          </div>
        </form>
      </div>
    </section>
  );
}

