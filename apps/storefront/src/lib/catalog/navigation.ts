import { parseCatalogQuery, validateQuery } from './query';
import type { CatalogQuery } from './types';

export function catalogParams(params: Record<string, string | string[] | undefined>): Required<CatalogQuery> {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (Array.isArray(value)) value.forEach(item => query.append(key, item));
    else if (value !== undefined) query.append(key, value);
  }
  return parseCatalogQuery(query);
}

/** Always returns a local path; query values can never choose a redirect destination. */
export function catalogHref(input: CatalogQuery): string {
  const value = validateQuery(input);
  const query = new URLSearchParams();
  if (value.search) query.set('q', value.search);
  if (value.category) query.set('category', value.category);
  if (value.sort !== 'latest') query.set('sort', value.sort);
  if (value.perPage !== 12) query.set('perPage', String(value.perPage));
  if (value.page !== 1) query.set('page', String(value.page));
  return '/productos' + (query.size ? '?' + query : '');
}
