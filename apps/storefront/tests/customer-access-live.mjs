import { chromium } from 'playwright-core';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
// Ejecución en vivo: requiere Docker activo (WordPress :8080) y Next dev en http://localhost:3010.
// Ejecutar desde la raíz: KROMA_TEST_BASE=http://localhost:3010 node apps/storefront/tests/customer-access-live.mjs
// Usar localhost, no 127.0.0.1: el BFF exige coincidencia exacta de origen (403 con 127.0.0.1).
const base = process.env.KROMA_TEST_BASE || 'http://localhost:3010';
const credentials = JSON.parse(await readFile(new URL('../../../wordpress/.local/credentials.json', import.meta.url), 'utf8'));
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const checks = [];
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1100 } });
  const page = await context.newPage();
  await page.goto(base + '/mi-cuenta', { waitUntil: 'networkidle', timeout: 120000 });
  assert.equal(new URL(page.url()).pathname, '/ingresar');
  assert.equal(await page.getByRole('link', { name: 'Mi cuenta', exact: true }).getAttribute('href'), '/mi-cuenta');
  checks.push('Anónimo redirigido al ingreso frontend; icono local');
  const request = context.request;
  const post = (action, data, origin = base) => request.post(base + '/api/auth/' + action, { data, headers: { Origin: origin }, timeout: 120000 });
  assert.equal((await post('login', { username: 'ignored', password: 'ignored' })).status(), 403);
  const csrf = (await (await request.get(base + '/api/auth/csrf')).json()).csrf;
  assert.equal((await post('login', { csrf }, 'http://evil.test')).status(), 403);
  checks.push('CSRF y origen externo rechazados');
  const bad = await post('login', { csrf, username: credentials.users.customer.login, password: 'not-the-fixture-password' });
  assert.equal(bad.status(), 401);
  checks.push('Credenciales incorrectas rechazadas');
  const admin = await post('login', { csrf, username: credentials.users.admin.login, password: credentials.users.admin.password });
  assert.equal(admin.status(), 401);
  const shopManager = await post('login', { csrf, username: credentials.users.shopManager.login, password: credentials.users.shopManager.password });
  assert.equal(shopManager.status(), 401);
  const editor = await post('login', { csrf, username: credentials.users.editor.login, password: credentials.users.editor.password });
  assert.equal(editor.status(), 401);
  checks.push('Roles administrativos (admin/shop_manager/editor) excluidos del ingreso de clientes');
  const login = await post('login', { csrf, username: credentials.users.customer.login, password: credentials.users.customer.password, returnTo: 'https://evil.test/' });
  assert.equal(login.status(), 200);
  assert.equal((await login.json()).destination, '/mi-cuenta');
  const tokenCookie = (await context.cookies()).find(c => c.name === 'kroma_customer');
  assert.ok(tokenCookie?.httpOnly && tokenCookie.sameSite === 'Strict');
  assert.equal((await login.text()).includes(tokenCookie.value), false);
  checks.push('Cliente autenticado con cookie HttpOnly/SameSite y retorno cerrado');
  // La cookie de cliente del BFF no debe abrir /wp-admin: sin cookies de WordPress,
  // /wp-admin responde 302 hacia wp-login.php y nunca renderiza el administrador.
  const adminProbe = await request.get('http://localhost:8080/wp-admin/', { maxRedirects: 0, timeout: 120000 });
  assert.equal(adminProbe.status(), 302);
  assert.match(String(adminProbe.headers()['location'] || ''), /wp-login\.php/);
  checks.push('Cookie de cliente no abre /wp-admin (302 a wp-login.php)');
  await page.goto(base + '/mi-cuenta', { waitUntil: 'networkidle', timeout: 120000 });
  await page.getByRole('heading', { name: /^Hola,/ }).waitFor();
  await page.getByRole('button', { name: 'Cerrar sesión', exact: true }).waitFor({ state: 'visible' });
  await mkdir(new URL('../../../.local/qa/customer-access/', import.meta.url), { recursive: true });
  await page.screenshot({ path: new URL('../../../.local/qa/customer-access/account-1440.png', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'), fullPage: true });
  const logoutCsrf = (await (await request.get(base + '/api/auth/csrf')).json()).csrf;
  assert.equal((await post('logout', { csrf: logoutCsrf })).status(), 200);
  assert.equal((await context.cookies()).some(c => c.name === 'kroma_customer'), false);
  const oldSession = await request.get('http://localhost:8080/wp-json/kroma-auth/v1/session', { headers: { Authorization: 'Bearer ' + tokenCookie.value }, timeout: 120000 });
  assert.equal(oldSession.status(), 401);
  checks.push('Logout revoca token en WordPress y borra cookie');
  await page.goto(base + '/mi-cuenta', { waitUntil: 'networkidle', timeout: 120000 });
  assert.equal(new URL(page.url()).pathname, '/ingresar');
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.screenshot({ path: new URL('../../../.local/qa/customer-access/login-390.png', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'), fullPage: true });
  checks.push('Cuenta protegida tras logout y formulario móvil sin desborde');
  await writeFile(new URL('../../../.local/qa/customer-access/result.json', import.meta.url), JSON.stringify({ date: '2026-12-08', incrementDate: '2026-12-08', runAt: new Date().toISOString(), environment: 'local Next.js + WordPress real', checks }, null, 2));
  console.log(JSON.stringify({ result: 'passed', checks: checks.length }));
} finally { await browser.close(); }
