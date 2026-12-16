import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const base = new URL(process.argv[2] || 'http://localhost:3010');
assert.ok(['localhost', '127.0.0.1'].includes(base.hostname), 'Prueba exclusivamente local.');
const checks = [];
const browser = await chromium.launch({ channel: process.platform === 'win32' ? 'msedge' : 'chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.setDefaultTimeout(60000);
  page.setDefaultNavigationTimeout(120000);
  const visit = path => page.goto(new URL(path, base).href, { waitUntil: 'networkidle' });
  const record = name => checks.push({ name, passed: true });
  await visit('/productos');
  assert.match(await page.title(), /KROMA|Catálogo/i);
  assert.equal(await page.locator('.product-card').count(), 8);
  for (const category of ['remeras', 'accesorios']) {
    assert.equal(await page.locator(`.site-nav a[href="/productos?category=${category}"]`).count(), 1);
    assert.equal(await page.locator(`.footer-navigation a[href="/productos?category=${category}"]`).count(), 1);
  }
  record('Ocho productos reales; header y footer apuntan al mismo catálogo');
  await visit('/?q=Gorillaz&sort=price-asc');
  assert.equal(new URL(page.url()).pathname, '/productos');
  assert.equal(new URL(page.url()).searchParams.get('q'), 'Gorillaz');
  assert.equal(await page.locator('.product-card').count(), 5);
  record('Bookmark filtrado antiguo redirige y conserva búsqueda y orden');
  await visit('/productos?q=SDD-TEST&sort=price-asc&perPage=2');
  assert.equal(await page.locator('.product-card').count(), 2);
  const next = page.getByRole('link', { name: 'Ver más productos ↓' });
  assert.equal(new URL(await next.getAttribute('href'), base).searchParams.get('perPage'), '2');
  await next.click();
  await page.waitForURL(/page=2/);
  await page.locator('.catalog-pagination').getByText(/^Página 2 de \d+$/).waitFor();
  record('Paginación conserva búsqueda, orden y tamaño');
  await page.locator('#catalog-sort').selectOption('price-desc');
  await page.locator('.listing-toolbar button').click();
  await page.waitForURL(/sort=price-desc/);
  assert.equal(new URL(page.url()).searchParams.has('page'), false);
  record('Cambio de orden reinicia página');
  await visit('/productos?category=remeras&sort=price-desc&perPage=2');
  await page.locator('#catalog-search').fill('Gorillaz');
  await page.locator('.site-search button').click();
  await page.waitForURL(/q=Gorillaz/);
  const query = new URL(page.url()).searchParams;
  assert.equal(query.get('category'), 'remeras'); assert.equal(query.get('sort'), 'price-desc'); assert.equal(query.get('perPage'), '2');
  assert.ok(await page.locator('.product-card').count() > 0, 'Fixtures de categoría remeras requeridos.');
  record('Búsqueda conserva categoría y orden; filtros combinados positivos');
  await visit('/productos?q=producto-inexistente-sdd-zzzz');
  await page.getByRole('heading', { name: 'No encontramos productos', exact: true }).waitFor();
  await page.getByRole('link', { name: 'Ver todos los productos', exact: true }).click();
  await page.waitForURL(url => url.pathname === '/productos' && !url.search);
  record('Búsqueda vacía permite restablecer catálogo');
  for (const path of ['/productos?q=a&q=b', '/productos?page=-1', '/productos?sort=no', '/productos?returnUrl=https://evil.invalid']) {
    await visit(path);
    await page.getByRole('heading', { name: 'Los filtros del catálogo no son válidos' }).waitFor();
    assert.equal(new URL(page.url()).origin, base.origin);
  }
  record('Parámetros inválidos o de redirección no se ignoran ni salen del origen');
  const missing = await page.request.get(new URL('/productos/no-existe-sdd-zzzz', base).href, { timeout: 120000 });
  assert.equal(missing.status(), 404);
  await visit('/productos/sdd-test-002');
  assert.equal(await page.getByRole('button', { name: 'Agregar al carrito', exact: true }).count(), 0);
  record('Detalle inexistente 404 y agotado sin botón de compra');
  await mkdir('.local/qa/catalog-flows', { recursive: true });
  await page.screenshot({ path: '.local/qa/catalog-flows/out-of-stock.png', fullPage: true });
  await writeFile('.local/qa/catalog-flows/result.json', JSON.stringify({ date: new Date().toISOString(), base: base.href, checks }, null, 2));
  console.log(JSON.stringify({ passed: checks.length, checks }));
} finally { await browser.close(); }
