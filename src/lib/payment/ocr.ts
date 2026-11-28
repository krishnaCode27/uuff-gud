import type { OcrValidationResult } from '@/lib/payment/types';

interface AnalyzeInput {
  expectedAmount: number;
  submittedUtr: string;
  imageWidth: number | null;
  imageHeight: number | null;
  isDuplicateScreenshot: boolean;
  ocrText?: string | null;
}

function extractAmountFromText(text: string): number | null {
  const match = text.match(/(?:₹|rs\.?|inr)\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/i);
  if (!match) return null;
  const num = Number(match[1].replace(/,/g, ''));
  return Number.isFinite(num) ? num : null;
}

function extractUtrFromText(text: string): string | null {
  // Common 12-digit UPI / UTR reference pattern
  const match = text.match(/\b([0-9]{12})\b/);
  return match ? match[1] : null;
}

function extractStatusFromText(text: string): string | null {
  if (/\b(paid|completed|success|successful)\b/i.test(text)) return 'SUCCESS';
  if (/\b(failed|declined|cancelled)\b/i.test(text)) return 'FAILED';
  if (/\b(pending|processing)\b/i.test(text)) return 'PENDING';
  return null;
}

/**
 * Performs basic automated screenshot & metadata validation.
 * Produces advisory warnings for the admin; never auto-confirms an order.
 */
export function analyzePaymentScreenshot(
  input: AnalyzeInput
): OcrValidationResult {
  const warnings: string[] = [];

  if (input.isDuplicateScreenshot) {
    warnings.push(
      'Repeated screenshot detected: this exact image file was previously submitted.'
    );
  }

  if (
    (input.imageWidth !== null && input.imageWidth < 200) ||
    (input.imageHeight !== null && input.imageHeight < 200)
  ) {
    warnings.push(
      'Image resolution is very low and may be unreadable for verification.'
    );
  }

  const text = input.ocrText?.trim() ?? '';
  const extractedAmount = text ? extractAmountFromText(text) : null;
  const extractedUtr = text ? extractUtrFromText(text) : null;
  const extractedStatus = text ? extractStatusFromText(text) : null;

  if (!text) {
    warnings.push(
      'Automated OCR text was not readable; manual admin review of the screenshot is required.'
    );
  } else {
    if (extractedAmount === null) {
      warnings.push('Could not extract payment amount from screenshot text.');
    } else if (Math.abs(extractedAmount - input.expectedAmount) > 0.01) {
      warnings.push(
        `Amount mismatch: extracted ₹${extractedAmount}, expected ₹${input.expectedAmount}.`
      );
    }

    if (
      extractedUtr &&
      extractedUtr !== input.submittedUtr.trim()
    ) {
      warnings.push(
        `UTR mismatch: extracted ${extractedUtr}, submitted ${input.submittedUtr}.`
      );
    }

    if (extractedStatus === 'FAILED') {
      warnings.push('Screenshot text indicates a FAILED or declined transaction.');
    }
  }

  return {
    extractedAmount,
    extractedUtr,
    extractedStatus,
    imageWidth: input.imageWidth,
    imageHeight: input.imageHeight,
    warnings,
    analyzedAt: new Date().toISOString(),
  };
}

