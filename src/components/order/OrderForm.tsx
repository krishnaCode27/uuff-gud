'use client';

import { motion } from 'framer-motion';
import { Check, Copy } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { EASE_ORGANIC } from '@/components/motion/MotionPrimitives';
import { Button } from '@/components/ui/Button';
import { flavours } from '@/data/products';

interface OrderFormProps {
  initialFlavourSlug?: string;
  initialQuantity?: number;
}

export function OrderForm({
  initialFlavourSlug,
  initialQuantity,
}: OrderFormProps = {}) {
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [flavourSlug, setFlavourSlug] = useState(
    initialFlavourSlug ?? flavours[0].slug
  );
  const [quantity, setQuantity] = useState(String(initialQuantity ?? 1));
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pin, setPin] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  const selectedFlavour =
    flavours.find((f) => f.slug === flavourSlug) ?? flavours[0];
  const qtyNum = Math.max(1, Number(quantity) || 1);
  const estimatedSubtotal = selectedFlavour.price * qtyNum;

  async function handleCopyOrder(e: FormEvent) {
    e.preventDefault();
    if (
      !name.trim() ||
      !mobile.trim() ||
      !address.trim() ||
      !city.trim() ||
      !stateName.trim() ||
      !pin.trim()
    ) {
      setError('Please fill in all required delivery fields.');
      return;
    }
    setError('');

    const summary = [
      `UUFFF – Dil Se Delicious | Order Request`,
      `Name: ${name.trim()}`,
      `Mobile: ${mobile.trim()}`,
      `Flavour: ${selectedFlavour.name} (₹${selectedFlavour.price}/kg)`,
      `Quantity: ${qtyNum} kg (Product subtotal: ₹${estimatedSubtotal} + courier charges)`,
      `Address: ${address.trim()}, ${city.trim()}, ${stateName.trim()} - ${pin.trim()}`,
      `Payment: Advance payment (No COD)`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      setError('Could not access clipboard. Please copy your details manually.');
    }
  }

  // 16px (text-base) on mobile prevents iOS Safari from auto-zooming on focus
  const inputClass =
    'mt-1.5 min-h-[44px] w-full rounded-xl border border-[#70452b]/20 bg-white px-3.5 py-2.5 text-base text-[#28352a] outline-none transition-colors sm:text-sm focus:border-[#70452b] focus:ring-2 focus:ring-[#70452b]/15';

  return (
    <motion.form
      onSubmit={handleCopyOrder}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: EASE_ORGANIC }}
      className="mt-6 rounded-2xl border border-[#70452b]/15 bg-white/90 p-4 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#70452b]/10 pb-4">
        <div>
          <h3 className="font-display text-lg font-semibold text-[#28352a]">
            Prepare Your Order Details
          </h3>
          <p className="text-xs text-[#28352a]/70">
            Fill in your details below and copy the formatted summary to share.
          </p>
        </div>
        <span className="rounded-full bg-[#e8efe2] px-3 py-1 text-xs font-semibold text-[#28352a]">
          Est. Product Total: ₹{estimatedSubtotal}
        </span>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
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
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            placeholder="10-digit mobile number"
            className={inputClass}
            required
          />
        </label>

        <label className="block text-xs font-semibold text-[#28352a]">
          Select Flavour *
          <select
            value={flavourSlug}
            onChange={(e) => setFlavourSlug(e.target.value)}
            className={inputClass}
          >
            {flavours.map((f) => (
              <option key={f.slug} value={f.slug}>
                {f.name} — ₹{f.price}/kg
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs font-semibold text-[#28352a]">
          Quantity (kg) *
          <input
            type="number"
            inputMode="numeric"
            min="1"
            max="50"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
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
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="6-digit PIN"
              className={inputClass}
              required
            />
          </label>
        </div>
      </div>

      {error && (
        <p className="mt-3 text-xs font-medium text-red-700" role="alert">
          {error}
        </p>
      )}

      <div className="mt-5 flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
        <p className="text-xs text-[#28352a]/70">
          Courier charges &amp; delivery estimate are shared upon confirmation.
        </p>
        <Button type="submit" variant="primary" className="w-full sm:w-auto">
          {copied ? (
            <>
              <Check className="h-4 w-4" />
              Order Summary Copied
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" />
              Copy Order Summary
            </>
          )}
        </Button>
      </div>
    </motion.form>
  );
}
