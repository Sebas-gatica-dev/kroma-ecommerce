import 'server-only';
import { createCatalogClient } from './client';
import type { CatalogQuery } from './types';

function client() {
  return createCatalogClient({
    baseUrl: process.env.WOOCOMMERCE_URL || 'http://localhost:8080',
    publicUrl: process.env.WOOCOMMERCE_PUBLIC_URL,
    timeoutMs: Number(process.env.WOOCOMMERCE_TIMEOUT_MS || 10000),
  });
}
export const getCatalog = (query: CatalogQuery = {}) => client().getCatalog(query);
export const getProductBySlug = (slug: string) => client().getProductBySlug(slug);
export const getProductsByIds = (ids: number[]) => client().getProductsByIds(ids);
export { CatalogError, publicCatalogError } from './errors';
export { parseCatalogQuery } from './query';
export type { CatalogProduct, CatalogPage, CatalogQuery, CatalogImage, CatalogSort } from './types';
