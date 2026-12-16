import { CatalogError } from './errors';
import { normalizeProduct } from './normalize';
import { validateQuery } from './query';
import type { CatalogPage, CatalogProduct, CatalogQuery } from './types';

type Fetcher = (url: string | URL, init?: RequestInit & { next?: { revalidate: number; tags: string[] } }) => Promise<Response>;
export interface CatalogClientOptions { baseUrl: string; publicUrl?: string; timeoutMs?: number; fetcher?: Fetcher }

export function createCatalogClient({ baseUrl, publicUrl, timeoutMs = 10000, fetcher = fetch }: CatalogClientOptions) {
  let origin: URL;
  try { origin = new URL(baseUrl); } catch { throw new CatalogError('CONFIGURATION', 503, 'El catálogo no está configurado.'); }
  if (!['http:', 'https:'].includes(origin.protocol) || origin.username || origin.password || origin.search || origin.hash || !Number.isInteger(timeoutMs) || timeoutMs < 100 || timeoutMs > 30000) throw new CatalogError('CONFIGURATION', 503, 'El catálogo no está configurado.');
  const api = origin.href.replace(/\/$/, '') + '/wp-json/wc/store/v1';
  let publicOrigin: URL | null = null;
  if (publicUrl) {
    try { publicOrigin = new URL(publicUrl); } catch { throw new CatalogError('CONFIGURATION', 503, 'El catálogo no está configurado.'); }
    if (!['http:', 'https:'].includes(publicOrigin.protocol) || publicOrigin.username || publicOrigin.password || publicOrigin.search || publicOrigin.hash) throw new CatalogError('CONFIGURATION', 503, 'El catálogo no está configurado.');
  }
  function publicImages(product: CatalogProduct): CatalogProduct {
    if (!publicOrigin) return product;
    return { ...product, images: product.images.map(image => {
      const source = new URL(image.src);
      const internal = source.origin === origin.origin || ['localhost', '127.0.0.1', '[::1]', 'wordpress'].includes(source.hostname);
      if (!internal || !source.pathname.includes('/wp-content/uploads/')) return image;
      let path = source.pathname;
      const internalPrefix = origin.pathname.replace(/\/$/, '');
      if (internalPrefix && path.startsWith(internalPrefix + '/')) path = path.slice(internalPrefix.length);
      const destination = new URL(publicOrigin!.href);
      destination.pathname = publicOrigin!.pathname.replace(/\/$/, '') + '/' + path.replace(/^\//, '');
      destination.search = source.search;
      return { ...image, src: destination.href };
    }) };
  }

  async function request(path: string): Promise<{ data: unknown; response: Response }> {
    let response: Response;
    try {
      response = await fetcher(api + path, {
        signal: AbortSignal.timeout(timeoutMs), redirect: 'manual',
        headers: { Accept: 'application/json' }, next: { revalidate: process.env.NODE_ENV === 'development' ? 0 : 300, tags: ['catalog'] },
      });
    } catch (error) {
      const timedOut = error instanceof Error && ['TimeoutError', 'AbortError'].includes(error.name);
      throw new CatalogError(timedOut ? 'TIMEOUT' : 'UNAVAILABLE', timedOut ? 504 : 503, timedOut ? 'El catálogo tardó demasiado en responder. Intentá nuevamente.' : 'No pudimos cargar el catálogo. Intentá nuevamente.');
    }
    if (response.status === 404) return { data: null, response };
    if (!response.ok) throw new CatalogError('UNAVAILABLE', 503, 'No pudimos cargar el catálogo. Intentá nuevamente.');
    const declaredLength = Number(response.headers.get('content-length') || 0);
    if (declaredLength > 2 * 1024 * 1024) throw new CatalogError('INVALID_RESPONSE', 502, 'No pudimos leer la respuesta del catálogo.');
    try {
      const reader = response.body?.getReader();
      if (!reader) throw new Error('Respuesta vacía.');
      const decoder = new TextDecoder();
      let content = '';
      let bytes = 0;
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          bytes += value.byteLength;
          if (bytes > 2 * 1024 * 1024) {
            await reader.cancel();
            throw new Error('Respuesta excedida.');
          }
          content += decoder.decode(value, { stream: true });
        }
        content += decoder.decode();
      } finally { reader.releaseLock(); }
      return { data: JSON.parse(content), response };
    } catch (error) {
      if (error instanceof Error && ['TimeoutError', 'AbortError'].includes(error.name)) throw new CatalogError('TIMEOUT', 504, 'El catálogo tardó demasiado en responder. Intentá nuevamente.');
      throw new CatalogError('INVALID_RESPONSE', 502, 'No pudimos leer la respuesta del catálogo.');
    }
  }

  const normalize = (data: unknown): CatalogProduct[] => {
    if (!Array.isArray(data)) throw new CatalogError('INVALID_RESPONSE', 502, 'No pudimos leer la respuesta del catálogo.');
    try { return data.map(normalizeProduct).filter((product): product is CatalogProduct => product !== null).map(publicImages); }
    catch { throw new CatalogError('INVALID_RESPONSE', 502, 'No pudimos leer la respuesta del catálogo.'); }
  };

  return {
    async getProductsByIds(ids: number[]): Promise<CatalogProduct[]> {
      if (!ids.length || ids.length > 20 || ids.some(id => !Number.isSafeInteger(id) || id < 1)) throw new CatalogError('INVALID_QUERY', 400, 'Productos no válidos.');
      const { data } = await request('/products?' + new URLSearchParams({ include: ids.join(','), per_page: '20' }));
      return normalize(data);
    },
    async getCatalog(input: CatalogQuery = {}): Promise<CatalogPage> {
      const query = validateQuery(input);
      const params = new URLSearchParams({ page: String(query.page), per_page: String(query.perPage), orderby: query.sort === 'name' ? 'title' : query.sort.startsWith('price-') ? 'price' : 'date', order: query.sort === 'latest' || query.sort === 'price-desc' ? 'desc' : 'asc' });
      if (query.search) params.set('search', query.search);
      if (query.category) params.set('category', query.category);
      const { data, response } = await request('/products?' + params);
      const products = normalize(data);
      const count = (header: string, fallback: number) => {
        const value = response.headers.get(header);
        return value !== null && /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) ? Number(value) : fallback;
      };
      return { products, page: query.page, perPage: query.perPage, total: count('x-wp-total', products.length), totalPages: count('x-wp-totalpages', products.length ? 1 : 0) };
    },
    async getProductBySlug(slug: string): Promise<CatalogProduct | null> {
      if (typeof slug !== 'string' || !slug || slug.length > 200 || /[\u0000-\u0020/,?#]/.test(slug)) return null;
      const { data } = await request('/products?' + new URLSearchParams({ slug, per_page: '1' }));
      if (data === null) return null;
      return normalize(data).find(product => product.slug === slug) ?? null;
    },
  };
}
