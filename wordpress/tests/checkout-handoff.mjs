import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { request } from 'playwright-core';

const base = 'http://localhost:8080';
const ids = JSON.parse(await readFile(new URL('../.local/test-ids.json', import.meta.url), 'utf8'));
const published = ids.products.published;
const second = ids.products.frame_1;
assert.ok(published && second, 'Completar primero las muestras del frame.');
const context = await request.newContext({baseURL: base, timeout: 120000});
let checks = 0;
const check = (value, message) => { assert.ok(value, message); checks++; };
const handoff = selection => '/?kroma-checkout=1&items=' + encodeURIComponent(JSON.stringify(selection));
const cart = async () => {
  const response = await context.get('/wp-json/wc/store/v1/cart');
  assert.equal(response.status(), 200);
  return response.json();
};
const confirm = token => context.post('/?kroma-checkout=1', {headers: {Origin: base}, form: {token}});
try {
  check((await cart()).items.length === 0, 'Sesión aislada inicia vacía.');
  const preview = await context.get(handoff([{product_id: published, quantity: 2}, {product_id: second, quantity: 1}]));
  check(preview.status() === 200, 'Confirmación alojada disponible.');
  const html = await preview.text();
  const token = html.match(/name="token" value="([a-f0-9]{64})"/)?.[1];
  check(!!token && html.includes('reemplazará'), 'Token de sesión y consentimiento explícito.');
  check((await cart()).items.length === 0, 'GET no modifica productos del carrito.');
  check((await confirm('invalid')).status() === 403, 'Token falso rechazado.');
  check((await context.post('/?kroma-checkout=1', {headers: {Origin: 'https://evil.invalid'}, form: {token}})).status() === 403, 'Origen ajeno rechazado.');
  check((await confirm(token)).status() === 200, 'Confirmación válida.');
  let state = await cart();
  check(state.items.length === 2 && state.items.find(i => i.id === published)?.quantity === 2 && state.items.find(i => i.id === second)?.quantity === 1, 'Dos productos y cantidades persisten en sesión nativa.');
  const products = await (await context.get('/wp-json/wc/store/v1/products?include=' + published + ',' + second)).json();
  const expected = products.reduce((sum, p) => sum + Number(p.prices.price) * (p.id === published ? 2 : 1), 0);
  check(Number(state.totals.total_items) === expected, 'Importes obtenidos y calculados por WooCommerce.');
  check((await confirm(token)).status() === 200 && (await cart()).items_count === 3, 'Repetición secuencial no suma unidades.');
  const before = JSON.stringify((await cart()).items.map(i => [i.id, i.quantity]));
  for (const selection of [[], [{product_id: ids.products.draft, quantity: 1}], [{product_id: ids.products.outOfStock, quantity: 1}], [{product_id: published, quantity: -1}], [{product_id: published, quantity: 1.5}], [{product_id: published, quantity: 11}], [{product_id: published, quantity: 1, price: 1}], [{product_id: published, quantity: 1}, {product_id: published, quantity: 1}], Array.from({length:21}, () => ({product_id:published, quantity:1}))]) {
    const response = await context.get(handoff(selection));
    check(response.status() >= 400 && response.status() < 500, 'Selección inválida rechazada.');
  }
  check(JSON.stringify((await cart()).items.map(i => [i.id, i.quantity])) === before, 'Rechazos conservan carrito anterior.');
  const report = {date: '2026-11-30', environment: 'local WooCommerce', checks, result: 'passed', scope: 'hosted cart handoff; no orders or payments'};
  await writeFile(new URL('../.local/checkout-handoff-result.json', import.meta.url), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report));
} finally { await context.dispose(); }
