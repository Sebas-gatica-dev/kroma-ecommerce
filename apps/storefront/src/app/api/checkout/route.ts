import { randomBytes, timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { CHECKOUT_COOKIE, CHECKOUT_CSRF, checkoutEnabled, checkoutRequest, CheckoutError } from '@/lib/server/checkout';

const noStore = { 'Cache-Control': 'no-store' };
export async function GET() {
  const csrf = randomBytes(32).toString('hex');
  const result = NextResponse.json({ csrf, enabled: checkoutEnabled() }, { headers: noStore });
  result.cookies.set(CHECKOUT_CSRF, csrf, { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 3600 });
  return result;
}
export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin');
  const expected = request.nextUrl.origin;
  const csrf = request.headers.get('x-checkout-csrf') || '';
  const stored = request.cookies.get(CHECKOUT_CSRF)?.value || '';
  if (origin !== expected || !/^[a-f0-9]{64}$/.test(csrf) || csrf.length !== stored.length || !timingSafeEqual(Buffer.from(csrf), Buffer.from(stored))) return NextResponse.json({ message: 'Solicitud no permitida.' }, { status: 403, headers: noStore });
  try {
    const raw = await request.text();
    if (raw.length > 12000) throw new CheckoutError(413, 'Solicitud demasiado grande.');
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data) || !['quote', 'submit', 'status', 'reset'].includes(data.action)) throw new CheckoutError(400, 'Solicitud no válida.');
    if (data.action === 'reset') { const result = NextResponse.json({ reset: true }, { headers: noStore }); result.cookies.delete(CHECKOUT_COOKIE); return result; }
    const allowed = ['action', 'items', 'address', 'shippingRate', 'expectedTotal', 'paymentMethod'];
    if (Object.keys(data).some(key => !allowed.includes(key))) throw new CheckoutError(400, 'Solicitud no válida.');
    const payload = await checkoutRequest(data);
    const { token, ...publicPayload } = payload;
    const result = NextResponse.json(publicPayload, { headers: noStore });
    if (token && /^[a-f0-9]{64}$/.test(token)) result.cookies.set(CHECKOUT_COOKIE, token, { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 3600 });
    return result;
  } catch (error) { return NextResponse.json({ message: error instanceof CheckoutError ? error.message : 'Solicitud no válida.' }, { status: error instanceof CheckoutError ? error.status : 400, headers: noStore }); }
}
