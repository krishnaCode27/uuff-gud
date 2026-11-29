import Image from 'next/image';

export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading page"
      className="flex min-h-[65vh] flex-col items-center justify-center bg-[#f6f8f1] px-6 py-16 text-[#1f3a2b]"
    >
      <div className="relative flex h-20 w-20 items-center justify-center">
        <span
          aria-hidden="true"
          className="absolute inset-0 animate-spin rounded-full border-[3px] border-[#1f3a2b]/12 border-t-[#c8832a] border-r-[#1f3a2b]"
        />
        <div className="relative h-14 w-14 overflow-hidden rounded-full border border-[#1f3a2b]/15 bg-[#f6f2e7] shadow-sm">
          <Image
            src="/images/logo/uufff-logo.jpg"
            alt="UUFFF"
            fill
            sizes="56px"
            className="object-cover"
          />
        </div>
      </div>
      <p className="mt-4 font-display text-base font-medium text-[#1f3a2b]">
        UUFFF · Dil Se Delicious
      </p>
      <p className="mt-1 text-xs font-medium text-[#4d5f53]">
        Loading fresh flavours…
      </p>
    </div>
  );
}
