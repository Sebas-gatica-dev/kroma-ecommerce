import 'server-only';
import { OAuth2Client } from 'google-auth-library';
import { OAuthAttempts } from '@/lib/google-policy';
const stateGlobal = globalThis as typeof globalThis & { kromaOAuthAttempts?: OAuthAttempts };
export const attempts = stateGlobal.kromaOAuthAttempts ||= new OAuthAttempts();
export const GOOGLE_COOKIE = 'kroma_google_binding';
export function googleConfig() {
  if (process.env.NODE_ENV !== 'development') return null;
  const { GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: clientSecret, GOOGLE_REDIRECT_URI: redirectUri, KROMA_GOOGLE_BRIDGE_SECRET: bridge } = process.env;
  if (!clientId || !clientSecret || !redirectUri || !bridge || !/^[a-f0-9]{64}$/.test(bridge)) return null;
  try {
    const url = new URL(redirectUri);
    if (!['http:', 'https:'].includes(url.protocol) || !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) || url.pathname !== '/api/auth/google/callback' || url.search || url.hash || url.username || url.password) return null;
    return { client: new OAuth2Client(clientId, clientSecret, redirectUri), clientId, redirectUri, bridge, origin: url.origin };
  } catch { return null; }
}
