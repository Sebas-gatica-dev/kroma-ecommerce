// RF-12 / T-11: separación entre el login nativo de WordPress (/wp-admin) y la sesión de cliente del BFF.
// Requiere WordPress en http://localhost:8080 y Next dev en KROMA_TEST_BASE (por defecto http://localhost:3010).
// Ejecutar desde la raíz del repo:
//   node wordpress/tests/customer-admin-separation-native.mjs
// No imprime contraseñas, cookies ni tokens: sólo códigos HTTP, ubicaciones y booleanos.
// Consume 1 intento de login BFF de cliente (límite 20/15 min por IP).
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const here = dirname(fileURLToPath(import.meta.url));
const wordpressRoot = resolve(here, '..');
const repoRoot = resolve(wordpressRoot, '..');
const evidenceDir = resolve(repoRoot, '.local', 'qa', 'customer-access');
const wp = 'http://localhost:8080';
const next = process.env.KROMA_TEST_BASE || 'http://localhost:3010';
const creds = JSON.parse(await readFile(resolve(wordpressRoot, '.local', 'credentials.json'), 'utf8'));

const asserts = [];   // aserciones RF-12 (determinan el resultado)
const cleanup = [];   // limpieza de sesiones creadas por la propia prueba (fuera de RF)
const cookieHeader = (jar) => [...jar.entries()].map(([k, v]) => `${k}=${v}`).join('; ');
const absorb = (jar, res) => {
  for (const sc of res.headers.getSetCookie()) {
    const [pair] = sc.split(';');
    const i = pair.indexOf('=');
    jar.set(pair.slice(0, i).trim(), pair.slice(i + 1));
  }
};
const setCookieNames = (res) => res.headers.getSetCookie().map(s => s.split('=')[0].trim());
const drain = async (res) => { await res.arrayBuffer(); return res; };

let outcome = 'failed';
let failure = null;
const startedAt = new Date().toISOString();

try {
  // 1) Login nativo de sdd-admin en wp-login.php con redirect_to=/wp-admin/
  const wpJar = new Map([['wordpress_test_cookie', 'WP Cookie check']]);
  const body = new URLSearchParams({
    log: creds.users.admin.login,
    pwd: creds.users.admin.password,
    'wp-submit': 'Log In',
    redirect_to: wp + '/wp-admin/',
    testcookie: '1',
  });
  const login = await fetch(wp + '/wp-login.php', {
    method: 'POST', redirect: 'manual', body,
    headers: { 'content-type': 'application/x-www-form-urlencoded', cookie: cookieHeader(wpJar) },
  });
  const loginLocation = login.headers.get('location') || '';
  const loginNames = setCookieNames(login);
  absorb(wpJar, login);
  await drain(login);
  assert.equal(login.status, 302, 'login nativo debe responder 302');
  assert.match(loginLocation, /\/wp-admin\//, 'redirect debe ir a /wp-admin/');
  assert.ok([...wpJar.keys()].some(k => k.startsWith('wordpress_logged_in')), 'debe emitir cookie wordpress_logged_in');
  asserts.push({ id: 'T11-1', assertion: 'login nativo sdd-admin en wp-login.php redirect_to=/wp-admin/ → 302 y cookie de sesión WP', status: login.status, location: loginLocation.replace(wp, ''), pass: true });

  // T11-2: aserción real sobre la respuesta del login nativo (no es un valor fijo).
  const nativeDoesNotCreateCustomer = !loginNames.includes('kroma_customer');
  assert.equal(nativeDoesNotCreateCustomer, true, 'login nativo no debe emitir kroma_customer');
  asserts.push({ id: 'T11-2', assertion: 'login nativo no emite Set-Cookie kroma_customer', pass: nativeDoesNotCreateCustomer });

  // 2) /wp-admin/ con sesión nativa (sin cookie de cliente) entra
  const adminNative = await drain(await fetch(wp + '/wp-admin/', { redirect: 'manual', headers: { cookie: cookieHeader(wpJar) } }));
  assert.equal(adminNative.status, 200, '/wp-admin con sesión nativa debe responder 200');
  asserts.push({ id: 'T11-3', assertion: 'sesión nativa de sdd-admin entra en /wp-admin/', status: adminNative.status, pass: true });

  // 3) Una cookie kroma_customer falsa no bloquea la sesión nativa ni WordPress le emite cookies.
  //    Limitación: sólo demuestra que no bloquea; no prueba que WordPress la lea o ignore internamente.
  const withFakeCustomer = new Map(wpJar);
  withFakeCustomer.set('kroma_customer', 'x'.repeat(40));
  const adminWithFake = await drain(await fetch(wp + '/wp-admin/', { redirect: 'manual', headers: { cookie: cookieHeader(withFakeCustomer) } }));
  const fakeNames = setCookieNames(adminWithFake);
  assert.equal(adminWithFake.status, 200, 'cookie kroma_customer falsa no debe bloquear sesión nativa');
  assert.equal(fakeNames.includes('kroma_customer'), false, 'WordPress no emite kroma_customer');
  asserts.push({ id: 'T11-4', assertion: 'cookie kroma_customer falsa no bloquea /wp-admin ni WordPress la emite (no prueba lectura interna)', status: adminWithFake.status, pass: true });

  // 4) Sesión de cliente BFF activa: no habilita ni bloquea /wp-admin.
  const nextJar = new Map();
  const csrfRes = await fetch(next + '/api/auth/csrf');
  absorb(nextJar, csrfRes);
  const { csrf } = await csrfRes.json();
  const custLogin = await fetch(next + '/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: next, cookie: cookieHeader(nextJar) },
    body: JSON.stringify({ csrf, username: creds.users.customer.login, password: creds.users.customer.password }),
    redirect: 'manual',
  });
  absorb(nextJar, custLogin);
  await drain(custLogin);
  assert.equal(custLogin.status, 200, 'login de cliente debe responder 200');
  assert.ok(nextJar.has('kroma_customer'), 'login de cliente emite kroma_customer');
  const customerToken = nextJar.get('kroma_customer');

  const probeCustomerOnly = await drain(await fetch(wp + '/wp-admin/', { redirect: 'manual', headers: { cookie: cookieHeader(new Map([['kroma_customer', customerToken]])) } }));
  assert.equal(probeCustomerOnly.status, 302, 'sesión de cliente sola: /wp-admin → 302');
  assert.match(probeCustomerOnly.headers.get('location') || '', /wp-login\.php/);
  asserts.push({ id: 'T11-5', assertion: 'cliente activo sin cookie nativa: /wp-admin → 302 wp-login.php', status: probeCustomerOnly.status, pass: true });

  const adminWithCustomer = await drain(await fetch(wp + '/wp-admin/', { redirect: 'manual', headers: { cookie: cookieHeader(new Map([...wpJar, ['kroma_customer', customerToken]])) } }));
  assert.equal(adminWithCustomer.status, 200, 'sesión de cliente activa no debe bloquear sesión nativa');
  asserts.push({ id: 'T11-6', assertion: 'cliente activo + sesión nativa: /wp-admin → 200 (cliente no bloquea)', status: adminWithCustomer.status, pass: true });

  // 5) Logout nativo real (F-03): obtener nonce de la barra de administración y cerrar la sesión WP.
  const dashboard = await fetch(wp + '/wp-admin/', { redirect: 'manual', headers: { cookie: cookieHeader(wpJar) } });
  const dashboardHtml = await dashboard.text();
  const nonceMatch = dashboardHtml.match(/action=logout(?:&amp;|&#038;|&)_wpnonce=([a-f0-9]{10})/);
  assert.ok(nonceMatch, 'debe existir enlace de logout con nonce en el panel');
  const logout = await fetch(wp + '/wp-login.php?action=logout&_wpnonce=' + nonceMatch[1], { redirect: 'manual', headers: { cookie: cookieHeader(wpJar) } });
  await drain(logout);
  assert.equal(logout.status, 302, 'logout nativo debe responder 302');
  // Revocación en servidor: la cookie previa ya no debe entrar en /wp-admin.
  const afterLogout = await drain(await fetch(wp + '/wp-admin/', { redirect: 'manual', headers: { cookie: cookieHeader(wpJar) } }));
  assert.equal(afterLogout.status, 302, 'tras logout nativo, /wp-admin debe redirigir a wp-login.php');
  assert.match(afterLogout.headers.get('location') || '', /wp-login\.php/);
  asserts.push({ id: 'T11-7', assertion: 'logout nativo con nonce → 302; la cookie previa deja de entrar en /wp-admin (revocación server-side)', status: logout.status, afterStatus: afterLogout.status, pass: true });

  // Limpieza (fuera de RF): cerrar la sesión BFF de cliente creada por esta prueba.
  const logoutCsrfRes = await fetch(next + '/api/auth/csrf', { headers: { cookie: cookieHeader(nextJar) } });
  absorb(nextJar, logoutCsrfRes);
  const logoutCsrf = (await logoutCsrfRes.json()).csrf;
  const bffLogout = await drain(await fetch(next + '/api/auth/logout', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: next, cookie: cookieHeader(nextJar) },
    body: JSON.stringify({ csrf: logoutCsrf }),
    redirect: 'manual',
  }));
  cleanup.push({ id: 'C-1', assertion: 'cierre de la sesión BFF de cliente creada por la prueba (limpieza, no criterio RF)', status: bffLogout.status });

  outcome = asserts.every(a => a.pass) ? 'passed' : 'failed';
} catch (err) {
  failure = String(err && err.message ? err.message : err).slice(0, 300);
  outcome = 'failed';
}

const out = {
  task: 'T-11',
  rf: 'RF-12',
  script: 'wordpress/tests/customer-admin-separation-native.mjs',
  startedAt,
  finishedAt: new Date().toISOString(),
  environment: { wordpress: wp, next },
  result: outcome,
  failure,
  checks: asserts,
  cleanup,
};
await mkdir(evidenceDir, { recursive: true });
await writeFile(resolve(evidenceDir, 't11-result.json'), JSON.stringify(out, null, 2));
console.log(JSON.stringify({ result: outcome, checks: asserts.length, passed: asserts.filter(a => a.pass).length, cleanup: cleanup.length, failure }));
process.exitCode = outcome === 'passed' ? 0 : 1;
