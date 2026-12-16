import 'server-only';
import { cookies } from 'next/headers';
import { createHmac, randomBytes } from 'node:crypto';

export const CUSTOMER_COOKIE = 'kroma_customer';
export const CSRF_COOKIE = 'kroma_customer_csrf';
export const localCustomerAccess = () => process.env.NODE_ENV === 'development';
export class CustomerAuthError extends Error { constructor(public status: number, message: string) { super(message); } }
export async function customerRequest(path: '/login' | '/session' | '/google', method: 'GET' | 'POST' | 'DELETE', data?: unknown, token?: string) {
  if (!localCustomerAccess()) throw new CustomerAuthError(503, 'El acceso de clientes todavía no está habilitado en este entorno.');
  const base = new URL(process.env.WOOCOMMERCE_URL || 'http://localhost:8080');
  if (!['localhost', '127.0.0.1', '[::1]'].includes(base.hostname) || base.username || base.password || base.search || base.hash || !['http:', 'https:'].includes(base.protocol)) throw new CustomerAuthError(503, 'Configuración de acceso no disponible.');
  let response: Response;
  const body = data ? JSON.stringify(data) : undefined;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token && path === '/google') {
    const timestamp = String(Math.floor(Date.now() / 1000)), nonce = randomBytes(32).toString('hex');
    headers['X-Kroma-Time'] = timestamp; headers['X-Kroma-Nonce'] = nonce;
    headers['X-Kroma-Proof'] = createHmac('sha256', token).update(timestamp + '.' + nonce + '.' + body).digest('hex');
  } else if (token) headers.Authorization = 'Bearer ' + token;
  try { response = await fetch(new URL('/wp-json/kroma-auth/v1' + path, base), { method, redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(30000), headers, ...(body ? { body } : {}) }); }
  catch { throw new CustomerAuthError(503, 'El acceso está temporalmente no disponible. Intentá nuevamente.'); }
  if (!response.ok) throw new CustomerAuthError([400, 401, 429].includes(response.status) ? response.status : 503, response.status === 429 ? 'Esperá unos minutos antes de intentar nuevamente.' : response.status === 401 ? 'No pudimos validar el acceso de cliente.' : 'El acceso está temporalmente no disponible.');
  const result = await response.json();
  return result as { token?: string; id?: number; name?: string; signedOut?: boolean };
}
/** Server only; the receiving WordPress endpoint must validate this bearer. */
export async function currentCustomerToken(): Promise<string | null> {
  const token = (await cookies()).get(CUSTOMER_COOKIE)?.value;
  return localCustomerAccess() && token && /^[a-f0-9]{64}$/.test(token) ? token : null;
}
export async function currentCustomer() {
  const token = (await cookies()).get(CUSTOMER_COOKIE)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token) || !localCustomerAccess()) return null;
  try { const user = await customerRequest('/session', 'GET', undefined, token); return typeof user.name === 'string' && Number.isSafeInteger(user.id) ? { id: user.id!, name: user.name } : null; }
  catch (error) { if (error instanceof CustomerAuthError && error.status === 401) return null; throw error; }
}
