import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright-core';
import { root, safeError } from './lib/project.mjs';

const { values } = parseArgs({ options: { url: { type: 'string' }, reference: { type: 'boolean' } } });
const base = new URL(values.url || 'http://127.0.0.1:3000');
assert.ok(['http:', 'https:'].includes(base.protocol));
const output = resolve(root, '.local/qa', base.port || 'default');
const records = [];
let browser;
try {
  await mkdir(output, { recursive: true });
  browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
    ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH, headless: true }
    : { channel: process.platform === 'win32' ? 'msedge' : 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(30_000);
  async function visit(path) {
    const response = await page.goto(new URL(path, base).href, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    return response;
  }
  await visit('/');
  assert.equal(await page.locator('.site-header').count(), 1);
  const initialCards = await page.locator('.product-card').count();
  assert.ok(initialCards > 0 || await page.locator('.catalog-state').count() === 1);
  const images = await page.locator('.site-header img,.store-benefits img,.site-footer img,.section-heading img').evaluateAll(elements => elements.map(image => ({ src: new URL(image.currentSrc).pathname, loaded: image.complete && image.naturalWidth > 0, width: image.getBoundingClientRect().width, height: image.getBoundingClientRect().height })));
  assert.ok(images.every(image => image.loaded), 'Algún recurso estático no se cargó.');
  assert.ok(!await page.locator('img[src*="figma.com"]').count(), 'La UI usa una URL temporal.');
  await page.screenshot({ path: resolve(output, 'home-desktop.png'), fullPage: true });
  records.push({ name: 'Portada con catálogo real y recursos locales', passed: true, initialCards, images });
  if (initialCards) {
    const name = await page.locator('.product-card h3').first().textContent();
    await page.locator('.product-card__link').first().click();
    await page.waitForURL(/\/productos\//);
    await page.locator('#product-title').waitFor();
    assert.equal(await page.locator('#product-title').textContent(), name);
    records.push({ name: 'Detalle conectado al producto real', passed: true });
  }
  await visit('/');
  await page.locator('#catalog-search').fill('producto-inexistente-sdd-zzzz');
  await Promise.all([page.waitForURL(/q=/), page.locator('.site-search button').click()]);
  await page.getByRole('heading', { name: 'No encontramos productos' }).waitFor();
  records.push({ name: 'Búsqueda funcional y estado vacío', passed: true });
  const missing = await page.request.get(new URL('/productos/no-existe-producto-sdd', base).href);
  assert.equal(missing.status(), 404);
  records.push({ name: 'Detalle inexistente responde 404', passed: true });
  for (const width of [390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await visit('/');
    const dimensions = await page.evaluate(() => ({ viewport: innerWidth, content: document.documentElement.scrollWidth }));
    assert.ok(dimensions.content <= dimensions.viewport + 1, `Desborde horizontal en ${width}px`);
    await page.screenshot({ path: resolve(output, `home-${width}.png`), fullPage: true });
    records.push({ name: `Sin desborde a ${width}px`, passed: true });
  }
  if (values.reference) {
    await page.setViewportSize({ width: 1440, height: 1100 });
    assert.equal((await visit('/design-preview')).status(), 200);
    assert.equal(await page.locator('.product-card').count(), 8);
    const geometry = {};
    for (const selector of ['.site-header', '.brand-hero', '.store-benefits', '.section-heading', '.product-grid', '.site-footer']) {
      geometry[selector] = await page.locator(selector).evaluate(element => { const r = element.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; });
    }
    // Contract measured from the approved 2880x6634 frame at 50% scale.
    assert.equal(geometry['.site-header'].height, 313);
    assert.equal(geometry['.brand-hero'].height, 533);
    assert.ok(Math.abs(geometry['.site-footer'].y - 2974) <= 1, 'El pie no coincide con el frame definitivo.');
    assert.equal(geometry['.site-footer'].height, 343);
    const card = await page.locator('.product-card__image').first().boundingBox();
    assert.ok(card && Math.abs(card.width - 287) < 1 && Math.abs(card.height - 385) < 1, 'Las tarjetas no conservan la proporción del frame.');
    await page.screenshot({ path: resolve(output, 'design-preview-1440.png'), fullPage: true });
    records.push({ name: 'Referencia local del diseño, ocho tarjetas de muestra', passed: true, geometry });
  }
  await writeFile(resolve(output, 'result.json'), JSON.stringify({ checkedAt: new Date().toISOString(), base: base.origin, result: 'passed', records }, null, 2));
  console.log(`OK: ${records.length} comprobaciones de navegador. Evidencia privada: .local/qa/${base.port || 'default'}/`);
} catch (error) {
  await writeFile(resolve(output, 'result.json'), JSON.stringify({ checkedAt: new Date().toISOString(), result: 'failed', error: safeError(error), records }, null, 2));
  console.error(safeError(error));
  process.exitCode = 1;
} finally {
  await browser?.close();
}
