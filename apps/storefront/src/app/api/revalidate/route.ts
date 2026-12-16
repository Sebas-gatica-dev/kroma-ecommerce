import { revalidateTag } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { validateRevalidateRequest } from '@/lib/revalidate';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  let rawBody = '';
  try { rawBody = await request.text(); } catch { return NextResponse.json({ error: 'Invalid body' }, { status: 400 }); }
  if (Buffer.byteLength(rawBody, 'utf8') > 4096) return NextResponse.json({ error: 'Body too large' }, { status: 413 });
  try {
    const payload = validateRevalidateRequest({
      rawBody,
      secret: process.env.KROMA_REVALIDATE_SECRET,
      signature: request.headers.get('x-kroma-signature'),
      timestamp: request.headers.get('x-kroma-timestamp'),
      event: request.headers.get('x-kroma-event'),
    });
    const tags = payload.resourceType === 'product'
      ? ['catalog', `product:${payload.resourceId}`, `product-slug:${payload.slug}`]
      : ['editorial', `page:${payload.slug}`];
    for (const tag of tags) revalidateTag(tag, 'max');
    return NextResponse.json({ revalidated: true, tags }, { status: 200 });
  } catch (error) {
    const status = typeof error === 'object' && error && 'status' in error ? Number(error.status) : 500;
    const message = status === 500 ? 'Internal error' : status === 401 ? 'Invalid signature' : status === 422 ? 'Invalid event or resource' : 'Invalid JSON';
    return NextResponse.json({ error: message }, { status });
  }
}
