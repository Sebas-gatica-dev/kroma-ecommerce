import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { CSRF_COOKIE, localCustomerAccess } from '@/lib/server/customer-auth';
export async function GET() {
  if (!localCustomerAccess()) return NextResponse.json({ message: 'Acceso no habilitado.' }, { status: 503 });
  const token = randomBytes(32).toString('hex');
  const response = NextResponse.json({ csrf: token }, { headers: { 'Cache-Control': 'no-store' } });
  response.cookies.set(CSRF_COOKIE, token, { httpOnly: true, sameSite: 'strict', secure: false, path: '/', maxAge: 900 });
  return response;
}
