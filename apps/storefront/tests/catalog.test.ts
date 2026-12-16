import assert from 'node:assert/strict';
import test from 'node:test';
import { formatMinorAmount } from '../src/lib/money/index';
import { normalizeProduct, sanitizeDescription } from '../src/lib/catalog/normalize';
import { createCatalogClient } from '../src/lib/catalog/client';
import { CatalogError, publicCatalogError } from '../src/lib/catalog/errors';
import { parseCatalogQuery } from '../src/lib/catalog/query';

function rawProduct(overrides: Record<string, unknown> = {}) {
  return {
    id: 7, slug: 'remera', name: 'Remera &amp; accesorios', type: 'simple',
    description: '<p>Algodón <strong>100%</strong>.</p>', short_description: '<p>Remera</p>',
    prices: { price: '1234567', regular_price: '1234567', currency_code: 'ARS', currency_minor_unit: 2 },
    images: [{ id: 8, src: 'https://example.invalid/remera.jpg', alt: 'Frente' }],
    is_in_stock: true, is_on_backorder: false, is_purchasable: true,
    is_password_protected: false, categories: [{ id: 2, slug: 'remeras', name: 'Remeras' }],
    sku: 'PRIVATE-SKU', stock_quantity: 12, low_stock_remaining: 2, meta_data: [{ key: 'private', value: 'must-not-leak' }],
    ...overrides,
  };
}

test('el formato conserva enteros grandes y la precisión declarada, sin redondeo binario', () => {
  const compact = (s: string) => s.replace(/[\s\u00a0]/g, '');
  assert.equal(compact(formatMinorAmount('1234567', 2, 'ARS')), '$12.345,67');
  assert.equal(compact(formatMinorAmount('900719925474099312', 2, 'ARS')), '$9.007.199.254.740.993,12');
  assert.equal(compact(formatMinorAmount('1234', 0, 'JPY')), '¥1.234');
  assert.throws(() => formatMinorAmount('-1', 2, 'ARS'));
  assert.throws(() => formatMinorAmount('1.23', 2, 'ARS'));
  assert.throws(() => formatMinorAmount('100', 9, 'ARS'));
});

test('el saneado conserva formato admitido y retira contenido y enlaces activos', () => {
  const html = sanitizeDescription('<p onclick="alert(1)">Hola <strong>bien</strong><script>alert(1)</script><iframe src="https://bad.invalid"></iframe><a href="javascript:alert(1)">mal</a><a href="https://example.invalid" target="_blank">bien</a></p><style>body{display:none}</style>');
  assert.match(html, /<strong>bien<\/strong>/);
  assert.doesNotMatch(html, /onclick|script|iframe|style|javascript|alert\(/);
  assert.match(html, /rel="noopener noreferrer"/);
});

test('la vista normalizada excluye campos privados y no inventa fecha ni dimensiones', () => {
  const product = normalizeProduct(rawProduct());
  assert.ok(product);
  assert.equal(product.name, 'Remera & accesorios');
  assert.equal(product.updatedAt, null);
  assert.equal(product.images[0].width, null);
  assert.equal(product.images[0].height, null);
  for (const field of ['sku', 'stock_quantity', 'low_stock_remaining', 'meta_data']) assert.equal(Object.hasOwn(product, field), false);
  assert.equal(product.price.amountMinor, '1234567');
  assert.equal(product.availability.stockStatus, 'instock');
});

test('no se normalizan borradores, privados, protegidos o productos fuera del MVP simple', () => {
  for (const override of [{ status: 'draft' }, { status: 'private' }, { is_password_protected: true }, { password: 'protected' }, { catalog_visibility: 'hidden' }, { type: 'variable' }]) {
    assert.equal(normalizeProduct(rawProduct(override)), null);
  }
  assert.throws(() => normalizeProduct(rawProduct({ prices: { price: 'oops' } })));
  assert.throws(() => normalizeProduct(rawProduct({ slug: '../../private' })));
  const product = normalizeProduct(rawProduct({ is_in_stock: false }));
  assert.equal(product?.availability.stockStatus, 'outofstock');
});

test('la validación de filtros limita entradas y no permite parámetros de administración o URL', () => {
  assert.deepEqual(parseCatalogQuery(new URLSearchParams('q=algodon&category=remeras&page=2&perPage=8&sort=price-asc')), { search: 'algodon', category: 'remeras', page: 2, perPage: 8, sort: 'price-asc' });
  for (const query of ['url=https://bad.invalid', 'status=draft', 'perPage=100000', 'page=-1', 'page=1&page=2', 'category=a,b', 'q=a&search=b']) {
    assert.throws(() => parseCatalogQuery(new URLSearchParams(query)), CatalogError);
  }
});

test('el cliente solo consulta el origen fijado, sin claves ni cookies, y filtra protegidos', async () => {
  const calls: string[] = [];
  const client = createCatalogClient({ baseUrl: 'https://cms.example.invalid', fetcher: async (url, init) => {
    calls.push(String(url));
    assert.equal(new Headers(init?.headers).has('Authorization'), false);
    assert.equal(new Headers(init?.headers).has('Cookie'), false);
    assert.equal(init?.redirect, 'manual');
    assert.ok(init?.signal);
    return Response.json([rawProduct(), rawProduct({ id: 9, is_password_protected: true })], { headers: { 'x-wp-total': '2', 'x-wp-totalpages': '1' } });
  } });
  const result = await client.getCatalog({ search: 'algodón', category: 'remeras', sort: 'price-desc' });
  assert.equal(result.products.length, 1);
  const url = new URL(calls[0]);
  assert.equal(url.origin, 'https://cms.example.invalid');
  assert.equal(url.searchParams.get('category'), 'remeras');
  assert.equal(url.searchParams.get('orderby'), 'price');
  assert.equal(url.searchParams.get('order'), 'desc');
  assert.throws(() => createCatalogClient({ baseUrl: 'https://user:secret@cms.example.invalid' }), CatalogError);
});

test('un slug ausente/protegido devuelve null y una respuesta inválida no aparenta catálogo vacío', async () => {
  const empty = createCatalogClient({ baseUrl: 'https://cms.example.invalid', fetcher: async () => Response.json([]) });
  assert.equal(await empty.getProductBySlug('ausente'), null);
  const protectedClient = createCatalogClient({ baseUrl: 'https://cms.example.invalid', fetcher: async () => Response.json([rawProduct({ is_password_protected: true })]) });
  assert.equal(await protectedClient.getProductBySlug('remera'), null);
  const invalid = createCatalogClient({ baseUrl: 'https://cms.example.invalid', fetcher: async () => new Response('<html>error privado</html>') });
  await assert.rejects(invalid.getCatalog(), (error: unknown) => error instanceof CatalogError && error.code === 'INVALID_RESPONSE');
});

test('timeout y errores del origen son recuperables sin exponer respuesta interna', async () => {
  const timedOut = createCatalogClient({ baseUrl: 'https://cms.example.invalid', fetcher: async () => { throw new DOMException('upstream-private', 'TimeoutError'); } });
  await assert.rejects(timedOut.getCatalog(), (error: unknown) => error instanceof CatalogError && error.status === 504 && !error.message.includes('upstream-private'));
  const forbidden = createCatalogClient({ baseUrl: 'https://cms.example.invalid', fetcher: async () => new Response('private-token', { status: 403 }) });
  await assert.rejects(forbidden.getCatalog(), (error: unknown) => error instanceof CatalogError && error.status === 503 && !error.message.includes('private-token'));
  assert.equal(JSON.stringify(publicCatalogError(new Error('private-token'))).includes('private-token'), false);
});

test('el origen interno de medios WordPress se adapta a la URL pública sin tocar CDN externas', async () => {
  const client = createCatalogClient({ baseUrl: 'http://wordpress', publicUrl: 'https://shop.example.invalid/wordpress', fetcher: async () => Response.json([rawProduct({ images: [
    { id: 8, src: 'http://127.0.0.1:18180/wp-content/uploads/example.png', alt: 'Local' },
    { id: 9, src: 'https://cdn.example.invalid/product.png', alt: 'CDN' },
  ] })]) });
  const page = await client.getCatalog();
  assert.equal(page.products[0].images[0].src, 'https://shop.example.invalid/wordpress/wp-content/uploads/example.png');
  assert.equal(page.products[0].images[1].src, 'https://cdn.example.invalid/product.png');
});
