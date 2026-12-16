import test from 'node:test';
import assert from 'node:assert/strict';
import { localCheckoutLink } from '../src/lib/checkout-link';
import type { CatalogProduct } from '../src/lib/catalog/types';

const product = { id: 35, availability: { purchasable: true, inStock: true, stockStatus: 'instock' } } as CatalogProduct;
test('checkout local transmite solo ID y cantidad y conserva la ruta WordPress', () => {
  const url = new URL(localCheckoutLink(product, 'development', 'http://localhost:8080/tienda/')!);
  assert.equal(url.pathname, '/tienda/');
  assert.equal(url.searchParams.get('kroma-checkout'), '1');
  assert.deepEqual(JSON.parse(url.searchParams.get('items')!), [{ product_id: 35, quantity: 1 }]);
  assert.deepEqual([...url.searchParams.keys()], ['kroma-checkout', 'items']);
});
test('checkout no se habilita en producción, sin configuración o con destino externo/credenciales', () => {
  for (const env of ['production', 'test', undefined]) assert.equal(localCheckoutLink(product, env, 'http://localhost:8080'), null);
  for (const url of [undefined, '', 'invalid', 'https://example.com', 'http://user:pass@localhost', 'http://localhost?a=b', 'javascript:alert(1)']) assert.equal(localCheckoutLink(product, 'development', url), null);
});
test('checkout excluye agotados, pedidos pendientes de stock y productos no comprables', () => {
  for (const availability of [{ ...product.availability, inStock: false }, { ...product.availability, purchasable: false }, { ...product.availability, stockStatus: 'outofstock' as const }, { ...product.availability, stockStatus: 'onbackorder' as const }]) assert.equal(localCheckoutLink({ ...product, availability }, 'development', 'http://localhost:8080'), null);
});
