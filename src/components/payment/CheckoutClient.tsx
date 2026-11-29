'use client';

import {
  ArrowLeft,
  Loader2,
  Lock,
  MapPin,
  Navigation,
  ShieldAlert,
  ShoppingBag,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { useBag } from '@/components/bag/BagProvider';
import { Button } from '@/components/ui/Button';
import { calculateCourierCharges } from '@/lib/payment/config';

interface PostOfficeEntry {
  Name: string;
  District: string;
  State: string;
}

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
  const [localities, setLocalities] = useState<string[]>([]);
  const [pinLoading, setPinLoading] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [locationHint, setLocationHint] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const courierCharges =
    totalItems > 0 ? calculateCourierCharges(stateName, totalItems) : 0;
  const totalAmount = subtotal + courierCharges;

  // Auto-fill city, state, and locality options when a 6-digit PIN is entered
  async function lookupPin(nextPin: string) {
    if (!/^\d{6}$/.test(nextPin)) {
      setLocalities([]);
      return;
    }

    setPinLoading(true);
    setLocationHint('');
    try {
      const res = await fetch(`https://api.postalpincode.in/pincode/${nextPin}`);
      if (!res.ok) return;
      const data = (await res.json()) as Array<{
        Status?: string;
        PostOffice?: PostOfficeEntry[] | null;
      }>;
      if (!Array.isArray(data) || !data[0]) return;
      const first = data[0];
      if (first.Status !== 'Success' || !first.PostOffice?.length) {
        setLocationHint('PIN code not found. Please enter city and state.');
        setLocalities([]);
        return;
      }
      const po = first.PostOffice[0];
      setCity(po.District);
      setStateName(po.State);
      const names = Array.from(
        new Set(first.PostOffice.map((entry) => entry.Name).filter(Boolean))
      ).slice(0, 6);
      setLocalities(names);
      setLocationHint(`Detected: ${po.District}, ${po.State}`);
    } catch {
      setLocationHint('Could not auto-fetch PIN details.');
    } finally {
      setPinLoading(false);
    }
  }

  function handleUseGps() {
    setError('');
    setLocationHint('');
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setError('GPS location is not supported on this browser.');
      return;
    }

    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
              String(latitude)
            )}&lon=${encodeURIComponent(String(longitude))}&addressdetails=1`
          );
          if (!res.ok) {
            setLocationHint('Could not resolve address from GPS coordinates.');
            return;
          }
          const data = (await res.json()) as {
            display_name?: string;
            address?: {
              house_number?: string;
              road?: string;
              suburb?: string;
              neighbourhood?: string;
              city?: string;
              town?: string;
              village?: string;
              state_district?: string;
              state?: string;
              postcode?: string;
            };
          };
          const a = data.address ?? {};
          const streetParts = [
            a.house_number,
            a.road,
            a.neighbourhood || a.suburb,
          ].filter(Boolean);
          if (streetParts.length > 0) {
            setAddress(streetParts.join(', '));
          } else if (data.display_name) {
            setAddress(data.display_name.split(',').slice(0, 3).join(', '));
          }

          const detectedCity =
            a.city || a.town || a.village || a.state_district || '';
          if (detectedCity) setCity(detectedCity);
          if (a.state) setStateName(a.state);
          if (a.postcode && /^\d{6}$/.test(a.postcode.replace(/\s+/g, ''))) {
            const cleanPin = a.postcode.replace(/\s+/g, '');
            setPin(cleanPin);
            void lookupPin(cleanPin);
          }
          setLocationHint('Address filled from GPS. Please verify house/flat no.');
        } catch {
          setLocationHint('Could not fetch address from GPS.');
        } finally {
          setGpsLoading(false);
        }
      },
      (geoErr) => {
        setGpsLoading(false);
        if (geoErr.code === geoErr.PERMISSION_DENIED) {
          setError('Location permission denied. Please enter address or PIN.');
        } else {
          setError('Unable to get GPS location. Please enter PIN code.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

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
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-[#28352a]">
              Delivery Information
            </h2>
            <button
              type="button"
              onClick={handleUseGps}
              disabled={gpsLoading}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#1f3a2b]/20 bg-[#dce9d5] px-3.5 py-1.5 text-xs font-semibold text-[#1f3a2b] transition-colors hover:bg-[#1f3a2b] hover:text-[#f6f8f1] disabled:opacity-60"
            >
              {gpsLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Navigation className="h-3.5 w-3.5" />
              )}
              {gpsLoading ? 'Fetching GPS...' : 'Use Current Location (GPS)'}
            </button>
          </div>

          {locationHint && (
            <p className="mt-3 flex items-center gap-1.5 rounded-xl bg-[#e8efe2] px-3 py-2 text-xs font-medium text-[#1f3a2b]">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#c8832a]" />
              {locationHint}
            </p>
          )}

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

            <label className="block text-xs font-semibold text-[#28352a]">
              PIN Code * {pinLoading && <span className="text-[#c8832a]">(Fetching...)</span>}
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={pin}
                onChange={(e) => {
                  const nextPin = e.target.value.replace(/\D/g, '');
                  setPin(nextPin);
                  void lookupPin(nextPin);
                }}
                placeholder="Enter 6-digit PIN to auto-fill"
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
                placeholder="City / District"
                className={inputClass}
                required
              />
            </label>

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

            {localities.length > 0 && (
              <div className="sm:col-span-2">
                <span className="block text-[11px] font-semibold text-[#5a6658]">
                  Tap your area / post office to add to address:
                </span>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {localities.map((loc) => (
                    <button
                      key={loc}
                      type="button"
                      onClick={() =>
                        setAddress((prev) =>
                          prev.includes(loc)
                            ? prev
                            : prev.trim()
                              ? `${prev.trim()}, ${loc}`
                              : loc
                        )
                      }
                      className="rounded-full border border-[#70452b]/20 bg-[#f6f8f1] px-3 py-1 text-xs font-medium text-[#1f3a2b] hover:bg-[#dce9d5]"
                    >
                      + {loc}
                    </button>
                  ))}
                </div>
              </div>
            )}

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
          </div>

          {error && (
            <p className="mt-4 text-xs font-semibold text-red-700" role="alert">
              {error}
            </p>
          )}

          <div className="mt-6">
            <Button type="submit" variant="primary" className="w-full">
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
