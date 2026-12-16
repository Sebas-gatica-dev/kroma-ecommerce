import { randomBytes } from 'node:crypto';
import { CodeChallengeMethod } from 'google-auth-library';
import { NextResponse } from 'next/server';
import { attempts, googleConfig, GOOGLE_COOKIE } from '@/lib/server/google-auth';
export const runtime = 'nodejs';
export async function GET(request: Request) {
  const config = googleConfig();
  if (!config) return NextResponse.json({ message: 'Google todavía no está configurado.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  if (new URL(request.url).origin !== config.origin) return NextResponse.json({ message: 'Origen de ingreso no válido.' }, { status: 400 });
  try {
    const state = randomBytes(32).toString('hex'), binding = randomBytes(32).toString('hex'), nonce = randomBytes(32).toString('hex');
    const code = await config.client.generateCodeVerifierAsync();
    attempts.put(state, { binding, nonce, verifier: code.codeVerifier, expires: Date.now() + 600000 });
    const url = config.client.generateAuthUrl({ scope: ['openid', 'email', 'profile'], state, nonce, code_challenge: code.codeChallenge, code_challenge_method: CodeChallengeMethod.S256, prompt: 'select_account' });
    const response = NextResponse.redirect(url, 303);
    response.headers.set('Cache-Control', 'no-store'); response.headers.set('Referrer-Policy', 'no-referrer');
    response.cookies.set(GOOGLE_COOKIE, binding, { httpOnly: true, sameSite: 'lax', secure: config.origin.startsWith('https:'), path: '/api/auth/google', maxAge: 600 });
    return response;
  } catch { return NextResponse.json({ message: 'No pudimos preparar Google. Intentá nuevamente.' }, { status: 503 }); }
}
