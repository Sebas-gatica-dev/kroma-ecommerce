import test from 'node:test';
import assert from 'node:assert/strict';
import { catalogParams, catalogHref } from '../src/lib/catalog/navigation';

test('catalog navigation preserves combined filters and replaces only page', () => {
  const filters = catalogParams({ q: ' algodón ', category: 'remeras', sort: 'price-desc', perPage: '4', page: '2' });
  const next = new URL(catalogHref({ ...filters, page: 3 }), 'https://kroma.invalid');
  assert.equal(next.pathname, '/productos');
  assert.equal(next.searchParams.get('q'), 'algodón');
  assert.equal(next.searchParams.get('category'), 'remeras');
  assert.equal(next.searchParams.get('sort'), 'price-desc');
  assert.equal(next.searchParams.get('perPage'), '4');
  assert.equal(next.searchParams.get('page'), '3');
  const reset = new URL(catalogHref({ ...filters, search: 'nuevo', page: 1 }), next);
  assert.equal(reset.searchParams.has('page'), false);
  assert.equal(reset.searchParams.get('category'), 'remeras');
});

test('UI query parsing rejects duplicates, malformed and redirect parameters', () => {
  for (const params of [{ q: ['a', 'b'] }, { category: '//evil.invalid' }, { page: '0' }, { sort: 'bogus' }, { returnUrl: 'https://evil.invalid' }, { q: 'a', search: 'b' }]) assert.throws(() => catalogParams(params));
  assert.equal(catalogHref({ search: '//evil.invalid/?x=1' }).startsWith('/productos?q='), true);
  assert.equal(catalogHref({}), '/productos');
});
