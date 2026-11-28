import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/payment/auth';
import { readScreenshotFile } from '@/lib/payment/store';

function mimeFromFilename(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ filename: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const { filename } = await context.params;
  const buffer = await readScreenshotFile(filename);
  if (!buffer) {
    return NextResponse.json({ error: 'Not found.' }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      'Content-Type': mimeFromFilename(filename),
      'Content-Disposition': 'inline',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    },
  });
}

