import 'server-only';
import { createHmac } from 'node:crypto';
import { cookies } from 'next/headers';
import { CUSTOMER_COOKIE } from './customer-auth';

export const CHECKOUT_COOKIE = 'kroma_checkout';
export const CHECKOUT_CSRF = 'kroma_checkout_csrf';
export const checkoutEnabled = () => process.env.NODE_ENV === 'development' && Boolean(process.env.KROMA_HEADLESS_SECRET);
export class CheckoutError extends Error { constructor(public status: number, message: string) { super(message); } }
export async function checkoutRequest(data: Record<string, unknown>) {
  if (!checkoutEnabled()) throw new CheckoutError(503, 'El checkout todavía no está habilitado en este entorno.');
  const base = new URL(process.env.WOOCOMMERCE_URL || 'http://localhost:8080');
  if (!['localhost', '127.0.0.1', '[::1]'].includes(base.hostname) || !['http:', 'https:'].includes(base.protocol) || base.username || base.password || base.search || base.hash) throw new CheckoutError(503, 'Configuración de checkout no disponible.');
  const jar = await cookies();
  const customer = jar.get(CUSTOMER_COOKIE)?.value || '';
  const auth = /^[a-f0-9]{64}$/.test(customer) ? 'Bearer ' + customer : '';
  const token = jar.get(CHECKOUT_COOKIE)?.value;
  const body = JSON.stringify({ ...data, token: token && /^[a-f0-9]{64}$/.test(token) ? token : '' });
  const time = String(Math.floor(Date.now() / 1000));
  const signature = createHmac('sha256', process.env.KROMA_HEADLESS_SECRET!).update(time + '\n' + body + '\n' + auth).digest('hex');
  let response: Response;
  try { response = await fetch(new URL('/wp-json/kroma-headless/v1/session', base), { method: 'POST', redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(30000), headers: { 'Content-Type': 'application/json', 'X-Kroma-Time': time, 'X-Kroma-Signature': signature, ...(auth ? { Authorization: auth } : {}) }, body }); }
  catch { throw new CheckoutError(504, 'La respuesta tardó demasiado. Consultá el estado antes de volver a confirmar.'); }
  const result = await response.json();
  if (!response.ok) throw new CheckoutError([400, 401, 403, 404, 409, 413, 429].includes(response.status) ? response.status : 503, typeof result.message === 'string' ? result.message : 'No pudimos consultar el checkout.');
  return result as Record<string, unknown> & { token?: string };
}
