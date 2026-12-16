import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { googleIdentity } from '@/lib/google-policy';
import { attempts, googleConfig, GOOGLE_COOKIE } from '@/lib/server/google-auth';
import { CUSTOMER_COOKIE, customerRequest } from '@/lib/server/customer-auth';
export const runtime = 'nodejs';
export async function GET(request: Request) {
  const config = googleConfig();
  const failure = () => NextResponse.redirect(new URL('/ingresar?google=error', request.url), 303);
  let response = failure();
  try {
    if (!config || new URL(request.url).origin !== config.origin) throw new Error('Configuración no válida.');
    const query = new URL(request.url).searchParams;
    const state = query.get('state') || '', code = query.get('code') || '';
    const attempt = /^[a-f0-9]{64}$/.test(state) ? attempts.take(state, (await cookies()).get(GOOGLE_COOKIE)?.value) : null;
    if (!attempt || query.has('error') || !code || code.length > 4096 || query.getAll('state').length !== 1 || query.getAll('code').length !== 1) throw new Error('Confirmación no válida.');
    const { tokens } = await config.client.getToken({ code, codeVerifier: attempt.verifier, redirect_uri: config.redirectUri });
    if (!tokens.id_token) throw new Error('Identidad ausente.');
    const ticket = await config.client.verifyIdToken({ idToken: tokens.id_token, audience: config.clientId });
    const payload = ticket.getPayload();
    if (!payload) throw new Error('Identidad ausente.');
    const identity = googleIdentity(payload, attempt.nonce);
    const result = await customerRequest('/google', 'POST', identity, config.bridge);
    if (!result.token || !/^[a-f0-9]{64}$/.test(result.token)) throw new Error('Sesión no válida.');
    response = NextResponse.redirect(new URL('/mi-cuenta', config.origin), 303);
    response.cookies.set(CUSTOMER_COOKIE, result.token, { httpOnly: true, sameSite: 'strict', secure: config.origin.startsWith('https:'), path: '/', maxAge: 28800 });
  } catch { /* No code, token, profile or provider error is logged or reflected. */ }
  response.cookies.set(GOOGLE_COOKIE, '', { path: '/api/auth/google', maxAge: 0, httpOnly: true, sameSite: 'lax' });
  response.headers.set('Cache-Control', 'no-store'); response.headers.set('Referrer-Policy', 'no-referrer');
  return response;
}
