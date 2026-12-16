import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
const base = process.env.KROMA_TEST_BASE || 'http://localhost:3010';
const directory = new URL('../../../.local/qa/headless-checkout/', import.meta.url);
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const checks = [];
await mkdir(directory, { recursive: true });
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const api = context.request;
  const csrfResult = await api.get(base + '/api/checkout');
  let csrf; const parsedCheckout = await csrfResult.json(); csrf = parsedCheckout.csrf; assert.equal(parsedCheckout.enabled, true);
  const post = (data, origin = base) => api.post(base + '/api/checkout', { data, headers: { Origin: origin, 'X-Checkout-CSRF': csrf }, timeout: 120000 });
  assert.equal((await post({ action: 'quote' }, 'https://evil.test')).status(), 403); checks.push('Origen externo rechazado');
  assert.equal((await post({ action: 'quote', customerId: 1 })).status(), 400); checks.push('Identidad cliente del navegador rechazada');
  const address = { email: 'checkout-test@example.invalid', first_name: 'Prueba', last_name: 'Kroma', phone: '1100000000', address_1: 'Direccion de prueba 123', city: 'Prueba', state: 'C', postcode: '1000' };
  const input = { action: 'quote', items: [{ product_id: 35, quantity: 2 }], address };
  let response = await post(input); let quote = await response.json(); assert.equal(response.status(), 200, JSON.stringify(quote));
  assert.equal(quote.customer, 'guest'); assert.equal(quote.lines[0].quantity, 2); assert.equal(quote.total, '5012345'); assert.equal(quote.shipping, '12345'); assert.equal('token' in quote, false);
  assert.ok((await context.cookies()).find(c => c.name === 'kroma_checkout' && c.httpOnly && c.sameSite === 'Strict')); checks.push('Invitado: precio y envío nativos WooCommerce, sesión HttpOnly, token fuera del JSON');
  response = await post({ ...input, address: { ...address, postcode: '9000' } }); quote = await response.json(); assert.equal(response.status(), 200); assert.equal(quote.rates.length, 0); checks.push('Sin cobertura no se ofrece confirmación');
  response = await post(input); quote = await response.json(); assert.equal(response.status(), 200);
  response = await post({ action: 'submit', paymentMethod: 'fake', expectedTotal: quote.total }); assert.equal(response.status(), 409); checks.push('Gateway no habilitado rechazado');
  // Explicit opt-in: the test operator enables the local pending-order method first.
  if (process.env.KROMA_TEST_ORDERS === 'true') {
    assert.ok(quote.paymentMethods.some(method => method.id === 'kroma_test_pending'));
    response = await post({ action: 'submit', paymentMethod: 'kroma_test_pending', expectedTotal: '1' }); assert.equal(response.status(), 409); checks.push('Total manipulado rechazado');
    const submit = { action: 'submit', paymentMethod: 'kroma_test_pending', expectedTotal: quote.total };
    response = await post(submit); const first = await response.json(); assert.equal(response.status(), 200, JSON.stringify(first)); assert.equal(first.order.paid, false); assert.equal(first.order.status, 'pending');
    response = await post(submit); const repeated = await response.json(); assert.equal(repeated.order.id, first.order.id); checks.push('Pedido pendiente real y repetición devuelve el mismo ID sin cobro');
    response = await post({ action: 'status' }); assert.equal((await response.json()).order.id, first.order.id); checks.push('Recuperación de estado tras respuesta perdida');
    await writeFile(new URL('test-order-id.json', directory), JSON.stringify({ id: first.order.id }));
  }
  const page = await context.newPage(); await page.goto(base + '/checkout', { waitUntil: 'networkidle', timeout: 120000 });
  csrf = (await (await api.get(base + '/api/checkout')).json()).csrf;
  assert.equal(new URL(page.url()).origin, base); await page.getByRole('heading', { name: 'Finalizar compra' }).waitFor(); assert.ok(await page.getByText('Podés comprar como invitado.', { exact: false }).count());
  await mkdir(directory, { recursive: true });
  await page.screenshot({ path: new URL('checkout-1440.png', directory).pathname.replace(/^\/([A-Za-z]:)/, '$1'), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 }); assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.screenshot({ path: new URL('checkout-390.png', directory).pathname.replace(/^\/([A-Za-z]:)/, '$1'), fullPage: true }); checks.push('Pantalla Next.js, invitado opcional y móvil sin desbordamiento');
  const credentials = JSON.parse(await readFile(new URL('../../../wordpress/.local/credentials.json', import.meta.url), 'utf8'));
  const authCsrf = (await (await api.get(base + '/api/auth/csrf')).json()).csrf;
  response = await api.post(base + '/api/auth/login', { headers: { Origin: base }, data: { csrf: authCsrf, username: credentials.users.customer.login, password: credentials.users.customer.password }, timeout: 120000 }); assert.equal(response.status(), 200);
  // A fresh checkout session reflects the authenticated WP identity. No customer ID is sent by the browser.
  await post({ action: 'reset' }); response = await post(input); quote = await response.json(); assert.equal(response.status(), 200, JSON.stringify(quote)); assert.equal(quote.customer, 'customer'); checks.push('Identidad WooCommerce de cliente autenticado asociada por servidor');
  await writeFile(new URL('result.json', directory), JSON.stringify({ date: new Date().toISOString(), environment: 'local WooCommerce real, tarifa sintética, sin cobros', checks }, null, 2));
  console.log(JSON.stringify({ passed: checks.length, checks }));
} finally { await browser.close(); }

