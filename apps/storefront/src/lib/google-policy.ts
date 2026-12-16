import { timingSafeEqual } from 'node:crypto';
export interface GoogleIdentity { iss: string; sub: string; email: string; name: string }
/** Called only after Google's library has verified the JWT signature and audience. */
export function googleIdentity(payload: { iss?: string; sub?: string; email?: string; email_verified?: boolean; name?: string; exp?: number; nonce?: string }, nonce: string, now = Date.now()): GoogleIdentity {
  if (!['accounts.google.com', 'https://accounts.google.com'].includes(payload.iss || '') || !payload.sub || payload.sub.length > 255 || !payload.email || payload.email.length > 254 || payload.email_verified !== true || !payload.exp || payload.exp * 1000 <= now || !payload.nonce || payload.nonce.length !== nonce.length || !timingSafeEqual(Buffer.from(payload.nonce), Buffer.from(nonce))) throw new Error('Identidad no válida.');
  return { iss: 'https://accounts.google.com', sub: payload.sub, email: payload.email, name: (payload.name || '').slice(0, 100) };
}
export interface OAuthAttempt { binding: string; nonce: string; verifier: string; expires: number }
export class OAuthAttempts {
  private entries = new Map<string, OAuthAttempt>();
  put(state: string, attempt: OAuthAttempt, now = Date.now()) {
    for (const [key, value] of this.entries) if (value.expires <= now) this.entries.delete(key);
    if (this.entries.size >= 1000) throw new Error('Demasiados intentos.');
    this.entries.set(state, attempt);
  }
  take(state: string, binding: string | undefined, now = Date.now()): OAuthAttempt | null {
    const attempt = this.entries.get(state);
    if (!attempt || !binding || binding.length !== attempt.binding.length || !timingSafeEqual(Buffer.from(binding), Buffer.from(attempt.binding))) return null;
    this.entries.delete(state); // Consume before exchanging a code, including a failed exchange.
    return attempt.expires > now ? attempt : null;
  }
}
