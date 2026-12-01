'use client';

import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Loader2,
  MapPin,
  Minus,
  Navigation,
  Plus,
  QrCode,
  ShieldAlert,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import QRCode from 'qrcode';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useBag } from '@/components/bag/BagProvider';
import { ShopifyIcon } from '@/components/ui/ShopifyIcon';
import { ShopifyOrderButton } from '@/components/ui/ShopifyOrderButton';
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon';
import { getShopifyProductUrl } from '@/config/shopify';
import { site } from '@/data/site';
import {
  buildSecureUpiAppLinks,
  buildWhatsappOrderMessage,
  buildWhatsappOrderUrl,
  generateTemporaryOrderRef,
  validateAndComputeCheckoutCart,
  validateCheckoutCustomer,
  type CheckoutFieldErrors,
  type UpiAppId,
} from '@/lib/checkout/whatsappCheckout';
import { buildUpiPaymentUri } from '@/lib/payment/config';

interface PostOfficeEntry {
  Name: string;
  District: string;
  State: string;
}

interface CheckoutClientProps {
  upiId?: string;
  payeeName?: string;
}

export function CheckoutClient({
  upiId = '',
  payeeName = '',
}: CheckoutClientProps) {
  const { items, totalItems, updateQuantity } = useBag();

  const [tempOrderRef] = useState(() => generateTemporaryOrderRef());
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [houseNo, setHouseNo] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pin, setPin] = useState('');
  const [deliveryInstructions, setDeliveryInstructions] = useState('');

  const [localities, setLocalities] = useState<string[]>([]);
  const [pinLoading, setPinLoading] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [locationHint, setLocationHint] = useState('');

  const [customerMarkedPaid, setCustomerMarkedPaid] = useState(false);
  const [utrNote, setUtrNote] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [selectedUpiApp, setSelectedUpiApp] = useState<UpiAppId | null>(null);

  const [fieldErrors, setFieldErrors] = useState<CheckoutFieldErrors>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedUrl, setSubmittedUrl] = useState<string | null>(null);
  const [submittedMsg, setSubmittedMsg] = useState<string>('');
  const [popupBlocked, setPopupBlocked] = useState(false);
  const lastSubmitAtRef = useRef<number>(0);

  const cartCheck = useMemo(
    () =>
      validateAndComputeCheckoutCart(
        items.map((i) => ({ slug: i.flavour.slug, quantity: i.quantity })),
        stateName
      ),
    [items, stateName]
  );

  const validUpiConfigured = Boolean(
    upiId && /^[A-Za-z0-9._-]{2,256}@[A-Za-z0-9.-]{2,64}$/.test(upiId.trim())
  );

  const finalTotal = cartCheck.ok ? cartCheck.finalTotal : 0;

  const upiAppLinks = useMemo(
    () =>
      validUpiConfigured && finalTotal > 0
        ? buildSecureUpiAppLinks({
            upiId,
            payeeName: payeeName || site.brand,
            amount: finalTotal,
            orderRef: tempOrderRef,
          })
        : [],
    [validUpiConfigured, upiId, payeeName, finalTotal, tempOrderRef]
  );

  // Generate exact-amount UPI QR locally whenever UPI ID or total changes
  useEffect(() => {
    let active = true;
    if (!validUpiConfigured || finalTotal <= 0) {
      return;
    }
    const uri = buildUpiPaymentUri({
      upiId: upiId.trim(),
      payeeName: payeeName.trim() || site.brand,
      amount: finalTotal,
      orderId: tempOrderRef,
    });
    QRCode.toDataURL(uri, {
      width: 220,
      margin: 1,
      color: { dark: '#1f3a2b', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [validUpiConfigured, upiId, payeeName, finalTotal, tempOrderRef]);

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
    setFormError('');
    setLocationHint('');
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setFormError('GPS location is not supported on this browser.');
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
          if (a.house_number) setHouseNo(a.house_number);
          const streetParts = [a.road, a.neighbourhood || a.suburb].filter(
            Boolean
          );
          if (streetParts.length > 0) {
            setStreet(streetParts.join(', '));
          } else if (data.display_name) {
            setStreet(data.display_name.split(',').slice(0, 3).join(', '));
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
          setLocationHint(
            'Address filled from GPS. Please verify house/flat number.'
          );
        } catch {
          setLocationHint('Could not fetch address from GPS.');
        } finally {
          setGpsLoading(false);
        }
      },
      (geoErr) => {
        setGpsLoading(false);
        if (geoErr.code === geoErr.PERMISSION_DENIED) {
          setFormError('Location permission denied. Please enter address or PIN.');
        } else {
          setFormError('Unable to get GPS location. Please enter PIN code.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function handleCopyUpi() {
    if (!validUpiConfigured) return;
    try {
      await navigator.clipboard.writeText(upiId.trim());
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  }

  async function handleCopyOrderMessage() {
    if (!submittedMsg) return;
    try {
      await navigator.clipboard.writeText(submittedMsg);
      setCopiedMsg(true);
      setTimeout(() => setCopiedMsg(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError('');
    setPopupBlocked(false);

    // Prevent rapid duplicate submissions (3-second cooldown)
    const now = Date.now();
    if (submitting || now - lastSubmitAtRef.current < 3000) {
      setFormError(
        'Please wait a moment before sending the same order again.'
      );
      return;
    }

    if (!cartCheck.ok) {
      setFormError(cartCheck.error);
      return;
    }

    const customerCheck = validateCheckoutCustomer({
      fullName,
      phone,
      houseNo,
      street,
      city,
      state: stateName,
      pin,
      deliveryInstructions,
    });

    if (!customerCheck.ok) {
      setFieldErrors(customerCheck.errors);
      setFormError('Please fix the highlighted delivery details below.');
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    lastSubmitAtRef.current = now;

    try {
      const message = buildWhatsappOrderMessage({
        tempOrderRef,
        customer: customerCheck.sanitized,
        items: cartCheck.items,
        subtotal: cartCheck.subtotal,
        shippingCharges: cartCheck.shippingCharges,
        discount: cartCheck.discount,
        finalTotal: cartCheck.finalTotal,
        upiId: validUpiConfigured ? upiId.trim() : undefined,
        payeeName: validUpiConfigured ? payeeName.trim() : undefined,
        customerMarkedPaid,
        utrNote: customerMarkedPaid ? utrNote : undefined,
      });

      const urlResult = buildWhatsappOrderUrl(
        site.orderWhatsappNumber,
        message
      );
      if (!urlResult.ok) {
        setFormError(urlResult.error);
        return;
      }

      setSubmittedMsg(message);
      setSubmittedUrl(urlResult.url);

      const opened = window.open(
        urlResult.url,
        '_blank',
        'noopener,noreferrer'
      );
      if (!opened) {
        setPopupBlocked(true);
      }
    } finally {
      setSubmitting(false);
    }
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
          WhatsApp checkout.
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

  const inputClass =
    'mt-1.5 min-h-[44px] w-full rounded-xl border border-[#70452b]/20 bg-white px-3.5 py-2.5 text-base text-[#28352a] outline-none transition-colors sm:text-sm focus:border-[#70452b] focus:ring-2 focus:ring-[#70452b]/15';

  const detailsComplete = validateCheckoutCustomer({
    fullName,
    phone,
    houseNo,
    street,
    city,
    state: stateName,
    pin,
    deliveryInstructions,
  }).ok;

  return (
    <section className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <Link
        href="/#flavours"
        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#70452b]/20 bg-white/85 px-3.5 py-1.5 text-xs font-semibold text-[#28352a] hover:text-[#70452b]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Shop
      </Link>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#28352a] sm:text-3xl">
            WhatsApp Order Checkout
          </h1>
          <p className="mt-1 text-xs text-[#5a6658] sm:text-sm">
            Ref: <span className="font-semibold text-[#1f3a2b]">{tempOrderRef}</span>{' '}
            · Manual UPI &amp; WhatsApp confirmation
          </p>
        </div>

        {/* 3-Step Progress Indicator */}
        <ol
          aria-label="Checkout steps"
          className="flex items-center gap-2 text-[11px] font-semibold sm:text-xs"
        >
          <li
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 ${
              detailsComplete
                ? 'bg-[#dce9d5] text-[#1f3a2b]'
                : 'bg-[#1f3a2b] text-[#f6f8f1]'
            }`}
          >
            <span>1. Customer Details</span>
          </li>
          <span className="text-[#70452b]/40">→</span>
          <li className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[#28352a] ring-1 ring-[#70452b]/15">
            <span>2. Order Summary</span>
          </li>
          <span className="text-[#70452b]/40">→</span>
          <li
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 ${
              submittedUrl
                ? 'bg-[#25D366] text-white'
                : 'bg-white text-[#28352a] ring-1 ring-[#70452b]/15'
            }`}
          >
            <span>3. WhatsApp &amp; UPI</span>
          </li>
        </ol>
      </div>

      <div className="mt-6 grid items-start gap-7 lg:grid-cols-12">
        {/* Right Column: Order Summary + Manual UPI Payment + Coming Soon */}
        <div className="space-y-5 lg:order-2 lg:col-span-5">
          {/* Order Summary */}
          <div className="rounded-2xl border border-[#70452b]/15 bg-white/95 p-4 shadow-xs sm:p-6">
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
                        ₹{item.flavour.price}/kg
                      </p>
                      <div className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-[#70452b]/20 bg-[#f6f8f1] px-1.5 py-0.5">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.flavour.slug, -1)}
                          aria-label={`Decrease ${item.flavour.name} quantity`}
                          className="rounded-full p-1 text-[#28352a] hover:bg-white"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-[2.2rem] text-center text-xs font-bold text-[#1f3a2b]">
                          {item.quantity} kg
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.flavour.slug, 1)}
                          aria-label={`Increase ${item.flavour.name} quantity`}
                          className="rounded-full p-1 text-[#28352a] hover:bg-white"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 text-sm font-bold text-[#70452b]">
                    ₹{item.lineTotal}
                  </span>
                </li>
              ))}
            </ul>

            {cartCheck.ok && (
              <div className="mt-4 space-y-2 border-t border-[#70452b]/12 pt-4 text-sm">
                <div className="flex justify-between text-[#28352a]/80">
                  <span>Products Subtotal</span>
                  <span className="font-semibold">₹{cartCheck.subtotal}</span>
                </div>
                <div className="flex justify-between text-[#28352a]/80">
                  <span>
                    Shipping Charges
                    {stateName.trim() ? ` (${stateName.trim()})` : ''}
                  </span>
                  <span className="font-semibold">
                    ₹{cartCheck.shippingCharges}
                  </span>
                </div>
                {cartCheck.discount > 0 && (
                  <div className="flex justify-between text-[#2f6f44]">
                    <span>Discount</span>
                    <span className="font-semibold">
                      -₹{cartCheck.discount}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-[#70452b]/12 pt-2.5 text-base font-bold text-[#28352a]">
                  <span>Final Payable Amount</span>
                  <span className="font-display text-xl text-[#70452b]">
                    ₹{cartCheck.finalTotal}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Manual UPI / QR Payment Instructions */}
          <div className="rounded-2xl border border-[#1f3a2b]/20 bg-white/95 p-4 shadow-xs sm:p-6">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#1f3a2b]">
                  Manual UPI / QR Payment
                </h2>
                <p className="mt-0.5 text-xs text-[#5a6658]">
                  Advance payment only (No Cash on Delivery)
                </p>
              </div>
              <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-900">
                {customerMarkedPaid
                  ? 'UNVERIFIED (Pending Check)'
                  : 'Awaiting verification'}
              </span>
            </div>

            {validUpiConfigured ? (
              <div className="mt-4 space-y-3 rounded-xl border border-[#70452b]/12 bg-[#f6f8f1] p-3.5">
                {qrDataUrl && (
                  <div className="flex flex-col items-center rounded-xl bg-white p-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={qrDataUrl}
                      alt={`UPI QR for ₹${finalTotal}`}
                      className="h-44 w-44 object-contain"
                    />
                    <p className="mt-1.5 flex items-center gap-1 text-[11px] font-semibold text-[#1f3a2b]">
                      <QrCode className="h-3.5 w-3.5 text-[#c8832a]" />
                      Scan &amp; pay exact ₹{finalTotal}
                    </p>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-xs">
                  <div className="min-w-0">
                    <p className="text-[11px] text-[#5a6658]">UPI ID</p>
                    <p className="truncate font-mono font-bold text-[#1f3a2b]">
                      {upiId.trim()}
                    </p>
                    {payeeName.trim() && (
                      <p className="text-[11px] text-[#5a6658]">
                        Payee: {payeeName.trim()}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopyUpi()}
                    className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-full border border-[#1f3a2b]/20 bg-[#dce9d5] px-3 py-1 text-[11px] font-semibold text-[#1f3a2b]"
                  >
                    {copiedUpi ? (
                      <>
                        <Check className="h-3.5 w-3.5" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" /> Copy UPI
                      </>
                    )}
                  </button>
                </div>

                {upiAppLinks.length > 0 && (
                  <div className="rounded-xl bg-white p-3">
                    <p className="text-[11px] font-semibold text-[#28352a]">
                      Quick Pay with UPI App (Exact ₹{finalTotal})
                    </p>
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      {upiAppLinks.map((app) => {
                        const isSelected = selectedUpiApp === app.id;
                        return (
                          <a
                            key={app.id}
                            href={app.href}
                            onClick={() => setSelectedUpiApp(app.id)}
                            rel="noopener noreferrer"
                            className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border px-2 py-2.5 text-center text-[11px] font-semibold transition-all ${
                              isSelected
                                ? 'border-[#1f3a2b] bg-[#dce9d5]/60 text-[#1f3a2b] ring-1 ring-[#1f3a2b]'
                                : 'border-[#70452b]/15 bg-[#f6f8f1] text-[#28352a] hover:border-[#1f3a2b]/40 hover:bg-white'
                            }`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={app.logo}
                              alt={app.label}
                              className="h-7 w-7 rounded-lg object-contain"
                            />
                            <span>{app.label}</span>
                          </a>
                        );
                      })}
                    </div>
                    {selectedUpiApp && (
                      <p className="mt-2 text-[11px] text-[#5a6658]">
                        After paying in your UPI app, check the box below and
                        send your order on WhatsApp. Payment remains{' '}
                        <strong>UNVERIFIED</strong> until confirmed by us.
                      </p>
                    )}
                  </div>
                )}

                <label className="flex items-start gap-2.5 rounded-xl bg-white p-3 text-xs text-[#28352a]">
                  <input
                    type="checkbox"
                    checked={customerMarkedPaid}
                    onChange={(e) => setCustomerMarkedPaid(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#1f3a2b]"
                  />
                  <span>
                    <strong>I have already paid ₹{finalTotal} via UPI</strong>{' '}
                    (Your payment remains <strong>UNVERIFIED</strong> until our
                    team checks and confirms it on WhatsApp.)
                  </span>
                </label>

                {customerMarkedPaid && (
                  <label className="block text-xs font-semibold text-[#28352a]">
                    UTR / Transaction Reference (Optional)
                    <input
                      type="text"
                      value={utrNote}
                      onChange={(e) => setUtrNote(e.target.value)}
                      maxLength={32}
                      placeholder="12-digit UPI Ref / UTR"
                      className="mt-1 min-h-[40px] w-full rounded-xl border border-[#70452b]/20 bg-white px-3 py-2 text-xs text-[#28352a]"
                    />
                  </label>
                )}
              </div>
            ) : (
              <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
                <p className="font-semibold">
                  UPI QR is currently not configured online.
                </p>
                <p className="mt-1">
                  Send your order on WhatsApp below — our team will confirm
                  availability and share our official UPI ID / QR directly on
                  WhatsApp.
                </p>
              </div>
            )}

            <div className="mt-3 flex items-start gap-2 rounded-xl bg-[#e8efe2] px-3 py-2.5 text-xs text-[#28352a]/85">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#70452b]" />
              <p>
                <strong>No Cash on Delivery (COD).</strong> Orders are confirmed
                only after manual payment verification by Trideva Naturals.
              </p>
            </div>
          </div>

          {/* Coming Soon Features */}
          <div className="rounded-2xl border border-[#70452b]/15 bg-white/80 p-4 shadow-xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#5a6658]">
              Upcoming Store Upgrades
            </p>
            <div className="mt-2.5 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#70452b]/10 bg-[#f6f8f1] px-3 py-2">
                <span className="flex items-center gap-2 font-medium text-[#28352a]">
                  <CreditCard className="h-4 w-4 text-[#70452b]" />
                  Online Payment Gateway
                </span>
                <span className="rounded-full bg-[#f4e8d2] px-2.5 py-0.5 text-[10px] font-bold text-[#70452b]">
                  Coming Soon
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#70452b]/10 bg-[#f6f8f1] px-3 py-2">
                <span className="flex items-center gap-2 font-medium text-[#28352a]">
                  <Truck className="h-4 w-4 text-[#70452b]" />
                  Automated Shiprocket Tracking
                </span>
                <span className="rounded-full bg-[#f4e8d2] px-2.5 py-0.5 text-[10px] font-bold text-[#70452b]">
                  Coming Soon
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Left Column: Customer Delivery Details Form + WhatsApp CTA */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-2xl border border-[#70452b]/15 bg-white/95 p-4 shadow-xs sm:p-6 lg:order-1 lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-[#28352a]">
              1. Customer &amp; Delivery Details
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
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                maxLength={80}
                className={inputClass}
                required
              />
              {fieldErrors.fullName && (
                <span className="mt-1 block text-[11px] font-medium text-red-700">
                  {fieldErrors.fullName}
                </span>
              )}
            </label>

            <label className="block text-xs font-semibold text-[#28352a]">
              10-Digit Indian Mobile Number *
              <input
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 9876543210"
                maxLength={15}
                className={inputClass}
                required
              />
              {fieldErrors.phone && (
                <span className="mt-1 block text-[11px] font-medium text-red-700">
                  {fieldErrors.phone}
                </span>
              )}
            </label>

            <label className="block text-xs font-semibold text-[#28352a]">
              House No. / Flat / Building *
              <input
                type="text"
                value={houseNo}
                onChange={(e) => setHouseNo(e.target.value)}
                placeholder="e.g. H.No. 30/2, Ground Floor"
                maxLength={100}
                className={inputClass}
                required
              />
              {fieldErrors.houseNo && (
                <span className="mt-1 block text-[11px] font-medium text-red-700">
                  {fieldErrors.houseNo}
                </span>
              )}
            </label>

            <label className="block text-xs font-semibold text-[#28352a]">
              Street / Locality / Landmark *
              <input
                type="text"
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                placeholder="Street, sector, or village"
                maxLength={140}
                className={inputClass}
                required
              />
              {fieldErrors.street && (
                <span className="mt-1 block text-[11px] font-medium text-red-700">
                  {fieldErrors.street}
                </span>
              )}
            </label>

            <label className="block text-xs font-semibold text-[#28352a]">
              6-Digit PIN Code *{' '}
              {pinLoading && <span className="text-[#c8832a]">(Fetching...)</span>}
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
                placeholder="Enter 6-digit PIN"
                className={inputClass}
                required
              />
              {fieldErrors.pin && (
                <span className="mt-1 block text-[11px] font-medium text-red-700">
                  {fieldErrors.pin}
                </span>
              )}
            </label>

            <label className="block text-xs font-semibold text-[#28352a]">
              City / District *
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City / District"
                maxLength={60}
                className={inputClass}
                required
              />
              {fieldErrors.city && (
                <span className="mt-1 block text-[11px] font-medium text-red-700">
                  {fieldErrors.city}
                </span>
              )}
            </label>

            <label className="block text-xs font-semibold text-[#28352a]">
              State *
              <input
                type="text"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                placeholder="State"
                maxLength={60}
                className={inputClass}
                required
              />
              {fieldErrors.state && (
                <span className="mt-1 block text-[11px] font-medium text-red-700">
                  {fieldErrors.state}
                </span>
              )}
            </label>

            <label className="block text-xs font-semibold text-[#28352a]">
              Delivery Instructions (Optional)
              <input
                type="text"
                value={deliveryInstructions}
                onChange={(e) => setDeliveryInstructions(e.target.value)}
                placeholder="e.g. Call before delivery"
                maxLength={200}
                className={inputClass}
              />
              {fieldErrors.deliveryInstructions && (
                <span className="mt-1 block text-[11px] font-medium text-red-700">
                  {fieldErrors.deliveryInstructions}
                </span>
              )}
            </label>

            {localities.length > 0 && (
              <div className="sm:col-span-2">
                <span className="block text-[11px] font-semibold text-[#5a6658]">
                  Tap your area / post office to add to street/locality:
                </span>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {localities.map((loc) => (
                    <button
                      key={loc}
                      type="button"
                      onClick={() =>
                        setStreet((prev) =>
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
          </div>

          {formError && (
            <p
              className="mt-4 flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700"
              role="alert"
            >
              <AlertTriangle className="h-4 w-4 shrink-0" />
              {formError}
            </p>
          )}

          <div className="mt-6 space-y-3">
            {/* Recommended Shopify Instant Checkout Option */}
            {(() => {
              const primaryShopifyUrl =
                items.length === 1
                  ? getShopifyProductUrl(items[0].flavour.slug)
                  : null;
              const itemShopifyLinks = items
                .map((item) => ({
                  slug: item.flavour.slug,
                  name: item.flavour.name,
                  url: getShopifyProductUrl(item.flavour.slug),
                }))
                .filter((entry): entry is { slug: string; name: string; url: string } =>
                  Boolean(entry.url)
                );

              if (primaryShopifyUrl) {
                return (
                  <ShopifyOrderButton
                    url={primaryShopifyUrl}
                    productName={items[0].flavour.name}
                  />
                );
              }

              if (itemShopifyLinks.length > 0) {
                return (
                  <div className="rounded-2xl border-2 border-[#95BF47]/60 bg-gradient-to-br from-[#f6f8f1] to-[#e8efe2] p-3.5 shadow-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-xs font-bold text-[#1f3a2b]">
                        <ShopifyIcon className="h-5 w-5" />
                        Order via Shopify
                      </span>
                      <span className="rounded-full bg-[#95BF47] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[#0f2417]">
                        Recommended
                      </span>
                    </div>
                    <div className="mt-2.5 flex flex-col gap-2">
                      {itemShopifyLinks.map((entry) => (
                        <ShopifyOrderButton
                          key={entry.slug}
                          url={entry.url}
                          productName={entry.name}
                          label={entry.name}
                          compact
                        />
                      ))}
                    </div>
                  </div>
                );
              }

              return (
                <ShopifyOrderButton url={null} />
              );
            })()}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-full bg-[#2f6f44] px-6 py-3 text-sm font-bold text-[#f6f8f1] shadow-md transition-colors hover:bg-[#255936] disabled:opacity-60"
            >
              <WhatsAppIcon animated className="h-6 w-6 shrink-0" />
              {submitting
                ? 'Preparing WhatsApp Order...'
                : `Send Order on WhatsApp (₹${finalTotal})`}
            </button>
            <p className="text-center text-[11px] text-[#5a6658]">
              Press <strong>Send</strong> inside WhatsApp to submit your order
              for manual confirmation by Trideva Naturals.
            </p>
          </div>

          {/* Post-submission / Popup-blocked fallback */}
          {submittedUrl && (
            <div
              role="status"
              className="mt-5 rounded-2xl border border-[#2f6f44]/25 bg-[#e8efe2] p-4 text-xs text-[#1f3a2b]"
            >
              <p className="flex items-center gap-1.5 font-bold text-[#2f6f44]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {popupBlocked
                  ? 'Popup blocked by browser — tap below to open WhatsApp'
                  : 'Order details prepared for manual confirmation'}
              </p>
              <p className="mt-1 text-[#28352a]/85">
                Please make sure you press <strong>Send</strong> inside
                WhatsApp. Your order is <strong>not confirmed</strong> and
                payment remains <strong>Awaiting verification</strong> until our
                team replies on WhatsApp.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a
                  href={submittedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#25D366] px-4 py-1.5 font-bold text-white shadow-xs"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                  Open WhatsApp Now
                </a>
                <button
                  type="button"
                  onClick={() => void handleCopyOrderMessage()}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#1f3a2b]/20 bg-white px-4 py-1.5 font-semibold text-[#1f3a2b]"
                >
                  {copiedMsg ? (
                    <>
                      <Check className="h-3.5 w-3.5" /> Message Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Copy Order Message
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </form>
      </div>
    </section>
  );
}
