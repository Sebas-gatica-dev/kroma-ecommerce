import { createHmac, timingSafeEqual } from 'node:crypto';

export const REVALIDATE_EVENTS = new Set([
  'product.created', 'product.updated', 'product.deleted', 'product.stock_changed',
  'page.published', 'page.updated', 'page.unpublished',
]);

export type RevalidatePayload = {
  eventId: string;
  event: string;
  resourceType: 'product' | 'page';
  resourceId: number;
  slug: string;
  occurredAt: string;
};

export function validateRevalidateRequest(input: {
  rawBody: string;
  secret: string | undefined;
  signature: string | null;
  timestamp: string | null;
  event: string | null;
}) {
  if (!input.secret) throw Object.assign(new Error('Not configured'), { status: 500 });
  if (!input.signature || !input.timestamp || !input.event) throw Object.assign(new Error('Invalid signature'), { status: 401 });
  if (!/^sha256=[0-9a-f]{64}$/.test(input.signature)) throw Object.assign(new Error('Invalid signature'), { status: 401 });
  const seconds = Number(input.timestamp);
  if (!/^\d+$/.test(input.timestamp) || !Number.isSafeInteger(seconds) || Math.abs(Math.floor(Date.now() / 1000) - seconds) > 300) {
    throw Object.assign(new Error('Invalid timestamp'), { status: 401 });
  }
  const expected = `sha256=${createHmac('sha256', input.secret).update(`${input.timestamp}.${input.rawBody}`).digest('hex')}`;
  const supplied = Buffer.from(input.signature);
  const wanted = Buffer.from(expected);
  if (supplied.length !== wanted.length || !timingSafeEqual(supplied, wanted)) throw Object.assign(new Error('Invalid signature'), { status: 401 });

  let payload: unknown;
  try { payload = JSON.parse(input.rawBody); } catch { throw Object.assign(new Error('Invalid JSON'), { status: 400 }); }
  if (!payload || typeof payload !== 'object') throw Object.assign(new Error('Invalid JSON'), { status: 400 });
  const value = payload as Partial<RevalidatePayload>;
  if (typeof value.eventId !== 'string' || !/^[0-9a-f-]{36}$/i.test(value.eventId)) throw Object.assign(new Error('Invalid event'), { status: 422 });
  if (typeof value.event !== 'string' || !REVALIDATE_EVENTS.has(value.event) || value.event !== input.event) throw Object.assign(new Error('Invalid event'), { status: 422 });
  if (value.resourceType !== 'product' && value.resourceType !== 'page') throw Object.assign(new Error('Invalid resource'), { status: 422 });
  if (!Number.isSafeInteger(value.resourceId) || (value.resourceId as number) <= 0) throw Object.assign(new Error('Invalid resource'), { status: 422 });
  if (typeof value.slug !== 'string' || value.slug.length > 200 || !/^[-a-z0-9]*$/i.test(value.slug)) throw Object.assign(new Error('Invalid slug'), { status: 422 });
  if (typeof value.occurredAt !== 'string' || Number.isNaN(Date.parse(value.occurredAt))) throw Object.assign(new Error('Invalid event'), { status: 422 });
  return value as RevalidatePayload;
}
