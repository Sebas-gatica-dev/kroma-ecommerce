import type { CatalogProduct } from './catalog/types';

export function localHandoffBase(environment: string | undefined, publicUrl: string | undefined): string | null {
  if (environment !== 'development' || !publicUrl) return null;
  try {
    const url = new URL(publicUrl);
    return ['http:', 'https:'].includes(url.protocol) && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) && !url.username && !url.password && !url.search && !url.hash ? url.href : null;
  } catch { return null; }
}

/** POC local: envía identidad y cantidad; WooCommerce calcula el importe. */
export function localCheckoutLink(product: CatalogProduct, environment: string | undefined, publicUrl: string | undefined): string | null {
  if (environment !== 'development' || !publicUrl || !product.availability.purchasable || !product.availability.inStock || product.availability.stockStatus !== 'instock' || !Number.isSafeInteger(product.id) || product.id < 1) return null;
  let url: URL;
  try { url = new URL(publicUrl); } catch { return null; }
  if (!['http:', 'https:'].includes(url.protocol) || !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) || url.username || url.password || url.search || url.hash) return null;
  url.searchParams.set('kroma-checkout', '1');
  url.searchParams.set('items', JSON.stringify([{ product_id: product.id, quantity: 1 }]));
  return url.href;
}
