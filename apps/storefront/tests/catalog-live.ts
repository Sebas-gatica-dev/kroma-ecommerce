import assert from 'node:assert/strict';
import { createCatalogClient } from '../src/lib/catalog/client';

const client = createCatalogClient({ baseUrl: process.env.WOOCOMMERCE_URL || 'http://localhost:8080', timeoutMs: 30000 });
const page = await client.getCatalog({ perPage: 24 });
assert.ok(page.products.length > 0, 'El backend local debe tener los fixtures de T-02.');
const published = page.products.find(product => product.slug === 'sdd-test-001');
assert.ok(published);
assert.equal(published.price.currencyCode, 'ARS');
assert.equal(published.price.amountMinor, '1234500');
assert.ok(published.images[0].alt);
assert.equal(page.products.find(product => product.slug === 'sdd-test-002')?.availability.stockStatus, 'outofstock');
assert.equal(await client.getProductBySlug('sdd-test-003'), null);
assert.equal(await client.getProductBySlug('sdd-test-inexistente'), null);
assert.equal((await client.getProductBySlug(published.slug))?.id, published.id);
const missingCategory = await client.getCatalog({ category: 'sdd-test-categoria-inexistente' });
assert.equal(missingCategory.products.length, 0, 'No se ignora un filtro de categoría desconocido.');
for (const product of page.products) {
  const serialized = JSON.stringify(product);
  for (const field of ['stock_quantity', 'low_stock_remaining', 'meta_data', 'consumer_key', 'consumer_secret']) assert.equal(serialized.includes(`"${field}"`), false);
}
console.log(`PASS: ${page.products.length} productos normalizados reales; ARS, agotado, borrador oculto, detalle/404, categoría desconocida y exclusión de campos privados.`);
