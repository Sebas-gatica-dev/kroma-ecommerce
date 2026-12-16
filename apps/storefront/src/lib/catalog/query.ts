import { CatalogError } from './errors';
import type { CatalogQuery, CatalogSort } from './types';

const sorts: CatalogSort[] = ['latest', 'price-asc', 'price-desc', 'name'];
export function validateQuery(query: CatalogQuery = {}): Required<CatalogQuery> {
  const { search = '', category = '', page = 1, perPage = 12, sort = 'latest' } = query;
  if (typeof search !== 'string' || search.length > 100 || /[\u0000-\u001f]/.test(search) || typeof category !== 'string' || category.length > 100 || (category !== '' && !/^[\p{L}\p{N}_-]+$/u.test(category)) || !Number.isInteger(page) || page < 1 || page > 1000 || !Number.isInteger(perPage) || perPage < 1 || perPage > 24 || !sorts.includes(sort)) {
    throw new CatalogError('INVALID_QUERY', 400, 'Los filtros del catálogo no son válidos.');
  }
  return { search: search.trim(), category, page, perPage, sort };
}

export function parseCatalogQuery(params: URLSearchParams): Required<CatalogQuery> {
  const allowed = new Set(['search', 'q', 'category', 'page', 'perPage', 'sort']);
  for (const key of params.keys()) {
    if (!allowed.has(key) || params.getAll(key).length !== 1) throw new CatalogError('INVALID_QUERY', 400, 'Los filtros del catálogo no son válidos.');
  }
  if (params.has('search') && params.has('q')) throw new CatalogError('INVALID_QUERY', 400, 'Usá un solo término de búsqueda.');
  const integer = (name: string, fallback: number) => {
    const raw = params.get(name);
    if (raw === null) return fallback;
    if (!/^[1-9]\d*$/.test(raw)) throw new CatalogError('INVALID_QUERY', 400, 'La página y cantidad deben ser enteros positivos.');
    return Number(raw);
  };
  return validateQuery({ search: params.get('search') ?? params.get('q') ?? '', category: params.get('category') ?? '', page: integer('page', 1), perPage: integer('perPage', 12), sort: (params.get('sort') ?? 'latest') as CatalogSort });
}
