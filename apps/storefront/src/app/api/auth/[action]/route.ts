import { timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { customerReturn, sameOrigin } from '@/lib/auth-policy';
import { CSRF_COOKIE, CUSTOMER_COOKIE, CustomerAuthError, customerRequest, localCustomerAccess } from '@/lib/server/customer-auth';
export async function POST(request: Request, context: { params: Promise<{ action: string }> }) {
  if (!localCustomerAccess()) return NextResponse.json({ message: 'Acceso no habilitado.' }, { status: 503 });
  if (!sameOrigin(request.headers.get('origin'), request.url)) return NextResponse.json({ message: 'Origen no válido.' }, { status: 403 });
  const { action } = await context.params;
  if (!['login', 'logout'].includes(action)) return NextResponse.json({ message: 'Ruta no encontrada.' }, { status: 404 });
  if (Number(request.headers.get('content-length')) > 4096) return NextResponse.json({ message: 'Solicitud demasiado grande.' }, { status: 413 });
  let data;
  try { const raw = await request.text(); if (raw.length > 4096) return NextResponse.json({ message: 'Solicitud demasiado grande.' }, { status: 413 }); data = JSON.parse(raw); } catch { return NextResponse.json({ message: 'Datos no válidos.' }, { status: 400 }); }
  const jar = await cookies();
  const csrf = jar.get(CSRF_COOKIE)?.value;
  if (!csrf || typeof data?.csrf !== 'string' || !/^[a-f0-9]{64}$/.test(data.csrf) || !/^[a-f0-9]{64}$/.test(csrf) || !timingSafeEqual(Buffer.from(csrf), Buffer.from(data.csrf))) return NextResponse.json({ message: 'La confirmación venció. Recargá la página.' }, { status: 403 });
  try {
    if (action === 'logout') {
      const token = jar.get(CUSTOMER_COOKIE)?.value;
      if (token) { try { await customerRequest('/session', 'DELETE', undefined, token); } catch (error) { if (!(error instanceof CustomerAuthError) || error.status !== 401) throw error; } }
      const response = NextResponse.json({ destination: '/ingresar' }, { headers: { 'Cache-Control': 'no-store' } });
      response.cookies.delete(CUSTOMER_COOKIE); response.cookies.delete(CSRF_COOKIE); return response;
    }
    if (typeof data.username !== 'string' || typeof data.password !== 'string' || !data.username.trim() || !data.password || data.username.length > 254 || data.password.length > 1024) return NextResponse.json({ message: 'Completá usuario y contraseña.' }, { status: 400 });
    const result = await customerRequest('/login', 'POST', { username: data.username, password: data.password });
    if (!result.token || !/^[a-f0-9]{64}$/.test(result.token)) throw new CustomerAuthError(503, 'Respuesta de acceso no válida.');
    const response = NextResponse.json({ destination: customerReturn(data.returnTo) }, { headers: { 'Cache-Control': 'no-store' } });
    response.cookies.set(CUSTOMER_COOKIE, result.token, { httpOnly: true, sameSite: 'strict', secure: false, path: '/', maxAge: 28800 });
    response.cookies.delete(CSRF_COOKIE); return response;
  } catch (error) { return NextResponse.json({ message: error instanceof CustomerAuthError ? error.message : 'No pudimos completar el acceso.' }, { status: error instanceof CustomerAuthError ? error.status : 503, headers: { 'Cache-Control': 'no-store' } }); }
}
