import crypto from 'node:crypto';
import { paymentConfig } from '@/lib/payment/config';

export type ValidatedMime = 'image/jpeg' | 'image/png' | 'image/webp';

export interface ValidatedImageInfo {
  mimeType: ValidatedMime;
  extension: 'jpg' | 'png' | 'webp';
  sha256: string;
  width: number | null;
  height: number | null;
}

function detectMagicMime(buf: Buffer): {
  mimeType: ValidatedMime;
  extension: 'jpg' | 'png' | 'webp';
} | null {
  if (buf.length < 12) return null;

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { mimeType: 'image/jpeg', extension: 'jpg' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { mimeType: 'image/png', extension: 'png' };
  }

  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { mimeType: 'image/webp', extension: 'webp' };
  }

  return null;
}

function parsePngDimensions(buf: Buffer): { width: number; height: number } | null {
  if (buf.length < 24) return null;
  if (buf.subarray(12, 16).toString('ascii') !== 'IHDR') return null;
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

function parseJpegDimensions(buf: Buffer): { width: number; height: number } | null {
  let offset = 2;
  while (offset + 9 < buf.length) {
    if (buf[offset] !== 0xff) break;
    const marker = buf[offset + 1];
    const length = buf.readUInt16BE(offset + 2);
    // SOF0..SOF2 markers contain image dimensions
    if (marker >= 0xc0 && marker <= 0xc3) {
      return {
        height: buf.readUInt16BE(offset + 5),
        width: buf.readUInt16BE(offset + 7),
      };
    }
    if (length < 2) break;
    offset += 2 + length;
  }
  return null;
}

/**
 * Validates actual file bytes (not just filename/extension), enforces the 5 MB limit,
 * and computes SHA-256 hash + image dimensions.
 */
export function validateScreenshotBuffer(
  buf: Buffer
): { ok: true; data: ValidatedImageInfo } | { ok: false; error: string } {
  if (buf.length === 0) {
    return { ok: false, error: 'Uploaded file is empty.' };
  }

  if (buf.length > paymentConfig.maxScreenshotBytes) {
    return {
      ok: false,
      error: 'Screenshot exceeds the maximum 5 MB file size limit.',
    };
  }

  const detected = detectMagicMime(buf);
  if (!detected) {
    return {
      ok: false,
      error:
        'Invalid image file content. Only valid JPG, JPEG, PNG, and WebP images are accepted.',
    };
  }

  const dims =
    detected.extension === 'png'
      ? parsePngDimensions(buf)
      : detected.extension === 'jpg'
        ? parseJpegDimensions(buf)
        : null;

  if (dims) {
    if (dims.width <= 0 || dims.height <= 0) {
      return { ok: false, error: 'Invalid image dimensions.' };
    }
    if (dims.width > 8000 || dims.height > 8000) {
      return {
        ok: false,
        error: 'Image dimensions exceed the maximum allowed 8000x8000 pixels.',
      };
    }
  }

  const sha256 = crypto.createHash('sha256').update(buf).digest('hex');

  return {
    ok: true,
    data: {
      mimeType: detected.mimeType,
      extension: detected.extension,
      sha256,
      width: dims?.width ?? null,
      height: dims?.height ?? null,
    },
  };
}

