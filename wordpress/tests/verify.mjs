import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const wordpressRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const local = resolve(wordpressRoot, '.local');
const auth = JSON.parse(await readFile(resolve(local, 'verify-auth.json'), 'utf8'));
const credentials = JSON.parse(await readFile(resolve(local, 'credentials.json'), 'utf8'));
const ids = JSON.parse(await readFile(resolve(local, 'test-ids.json'), 'utf8'));
const inspection = JSON.parse(await readFile(resolve(local, 'inspect.json'), 'utf8'));
const crud = JSON.parse(await readFile(resolve(local, 'crud-latest.json'), 'utf8'));
const origin = new URL(auth.siteUrl);
assert.equal(origin.hostname, 'localhost', 'Las pruebas con escrituras solo se ejecutan en localhost.');
assert.equal(origin.port, '8080');
const base = origin.origin;
const runId = new Date().toISOString().replace(/\D/g, '');
const prefix = `SDD-TEST-VERIFY-${runId}`;
const records = [];
const ownProducts = [];
const ownImages = [];
const ownCustomers = [];
const only = process.argv.find(argument => argument.startsWith('--only='))?.split('=')[1] || 'all';
assert.ok(['all', 'roles', 'native', 'changed'].includes(only));
const secrets = [...Object.values(auth.users).map(u => u.applicationPassword), ...Object.values(credentials.users).map(u => u.password)];
function safe(error) {
  let text = error instanceof Error ? error.message : String(error);
  for (const secret of secrets) if (secret) text = text.replaceAll(secret, '[REDACTED]');
  return text.replace(/figd_[A-Za-z0-9_-]+/g, '[REDACTED]').slice(0, 800);
}
async function request(path, { role = 'admin', method = 'GET', json, body, headers = {}, redirect = 'follow' } = {}) {
  const account = role ? auth.users[role] : null;
  if (account) headers = { Authorization: `Basic ${Buffer.from(`${account.login}:${account.applicationPassword}`).toString('base64')}`, ...headers };
  if (json !== undefined) { body = JSON.stringify(json); headers['Content-Type'] = 'application/json'; }
  const response = await fetch(new URL(path, base), { method, body, headers, redirect, signal: AbortSignal.timeout(30_000) });
  const text = await response.text();
  let data;
  try { data = JSON.parse(text); } catch { data = text; }
  return { status: response.status, data, headers: response.headers };
}
async function check(name, requirements, callback) {
  if (only === 'roles' && !/^(Entorno|CRUD|Capacidades|Creación de clientes|Limpieza)/.test(name)) return;
  if (only === 'native' && !/^(Entorno|CRUD|Carga HTTP|Shop manager crea|Publicación\/edición sin|Formulario nativo|Limpieza)/.test(name)) return;
  if (only === 'changed' && !/^(Entorno|CRUD|Capacidades|Creación de clientes|Carga HTTP|Shop manager crea|Archivos de más|Publicación\/edición sin|Formulario nativo|Limpieza)/.test(name)) return;
  try {
    const detail = await callback();
    records.push({ name, requirements, passed: true, detail: detail || 'Resultado esperado observado.' });
    console.log(`PASS ${name}`);
  } catch (error) {
    records.push({ name, requirements, passed: false, detail: safe(error) });
    console.log(`FAIL ${name}: ${safe(error)}`);
  }
}
function success(result, status = 200) {
  assert.equal(result.status, status, `HTTP ${result.status}, código ${result.data?.code || 'sin código JSON'}`);
  return result.data;
}
async function product(id) { return success(await request(`/wp-json/wc/v3/products/${id}`)); }
function snapshot(item) {
  return { name: item.name, description: item.description, short_description: item.short_description, status: item.status, regular_price: item.regular_price, sale_price: item.sale_price, images: item.images.map(image => ({ id: image.id, alt: image.alt })), stock: item.stock_quantity };
}
async function countProducts() {
  const result = await request('/wp-json/wc/v3/products?per_page=1&status=any');
  success(result);
  const total = result.headers.get('x-wp-total');
  assert.match(total || '', /^\d+$/);
  return Number(total);
}
async function upload(buffer, fileName, mime, { role = 'shopManager', alt = 'Imagen sintética para pruebas SDD' } = {}) {
  const form = new FormData();
  form.set('file', new Blob([buffer], { type: mime }), fileName);
  form.set('title', `${prefix}-${fileName}`);
  if (alt !== null) form.set('alt_text', alt);
  const result = await request('/wp-json/wp/v2/media', { role, method: 'POST', body: form });
  if (result.status === 201) {
    ownImages.push(result.data.id);
    await saveIds();
  }
  return result;
}
async function saveIds() {
  await writeFile(resolve(local, 'verification-ids.json'), JSON.stringify({ prefix, products: ownProducts, attachments: ownImages }, null, 2));
}
const images = {};
let testProduct;
let noAltImage;

try {
  await check('Entorno, ARS y enlaces permanentes', ['RF-01'], async () => {
    assert.ok(inspection.wordpress && inspection.woocommerce && inspection.php.startsWith('8.3.'));
    assert.equal(inspection.currency, 'ARS');
    assert.equal(inspection.permalinks, '/%postname%/');
    assert.equal(inspection.uploadMax, '10M');
    assert.equal(inspection.postMax, '12M');
    success(await request('/wp-json/wp/v2/users/me', { role: 'shopManager' }));
    return `WordPress ${inspection.wordpress}; WooCommerce ${inspection.woocommerce}; PHP ${inspection.php}; upload 10M/post 12M.`;
  });
  await check('CRUD directo valida antes de escribir en el datastore', ['RF-06'], async () => {
    assert.equal(crud.passed, true);
    assert.equal(crud.records.length, 3);
    return crud.records.join(' ');
  });
  await check('Capacidades efectivas del operador y límites de roles', ['RF-05'], async () => {
    for (const cap of ['edit_products', 'publish_products', 'upload_files', 'manage_woocommerce']) assert.equal(inspection.managerCaps[cap], true, cap);
    for (const cap of ['manage_options', 'install_plugins', 'activate_plugins', 'edit_users', 'create_customers', 'edit_themes']) assert.equal(inspection.managerCaps[cap], false, cap);
    assert.equal(inspection.managerCanEditCustomer, false);
    assert.equal(inspection.editorCanEditProducts, false);
    const before = success(await request(`/wp-json/wp/v2/users/${auth.users.customer.id}?context=edit`));
    const rejected = await request(`/wp-json/wp/v2/users/${auth.users.customer.id}`, { role: 'shopManager', method: 'POST', json: { name: `${prefix}-forbidden` } });
    assert.equal(rejected.status, 403);
    const after = success(await request(`/wp-json/wp/v2/users/${auth.users.customer.id}?context=edit`));
    assert.equal(after.name, before.name);
    return 'El filtro efectivo también deniega editar clientes; administrador conserva acceso.';
  });
  await check('Creación de clientes WooCommerce denegada al operador', ['RF-05'], async () => {
    const before = await request('/wp-json/wc/v3/customers?per_page=1');
    success(before);
    const rejected = await request('/wp-json/wc/v3/customers', { role: 'shopManager', method: 'POST', json: { email: `sdd-verify-${runId}@example.invalid`, username: `sdd-verify-${runId}`, first_name: prefix } });
    if (rejected.status === 201) ownCustomers.push(rejected.data.id);
    assert.equal(rejected.status, 403);
    const after = await request('/wp-json/wc/v3/customers?per_page=1');
    success(after);
    assert.equal(after.headers.get('x-wp-total'), before.headers.get('x-wp-total'));
    return 'La capacidad dinámica create_customers también está revocada; el conteo permanece igual.';
  });
  await check('Carga HTTP real JPEG, PNG y WebP con alt', ['RF-02'], async () => {
    for (const [ext, mime] of [['jpg', 'image/jpeg'], ['png', 'image/png'], ['webp', 'image/webp']]) {
      const buffer = await readFile(resolve(local, 'upload-fixtures', `valid.${ext}`));
      const item = success(await upload(buffer, `valid.${ext}`, mime), 201);
      assert.equal(item.mime_type, mime);
      assert.equal(item.alt_text, 'Imagen sintética para pruebas SDD');
      images[ext] = item.id;
    }
    return 'Tres tipos reales cargados por shop_manager mediante WordPress REST.';
  });
  await check('Shop manager crea borrador y publica producto completo', ['RF-01', 'RF-06'], async () => {
    assert.ok(images.png && images.jpg && images.webp);
    const created = success(await request('/wp-json/wc/v3/products', { role: 'shopManager', method: 'POST', json: { name: prefix, sku: prefix, type: 'simple', status: 'draft', description: '<p>Descripción sintética SDD.</p>' } }), 201);
    testProduct = created.id;
    ownProducts.push(testProduct);
    await saveIds();
    const published = success(await request(`/wp-json/wc/v3/products/${testProduct}`, { role: 'shopManager', method: 'PUT', json: { status: 'publish', regular_price: '12345.67', images: [{ id: images.png }, { id: images.jpg }, { id: images.webp }], manage_stock: true, stock_quantity: 7 } }));
    assert.equal(published.status, 'publish');
    assert.equal(published.regular_price, '12345.67');
    assert.equal(published.name, prefix);
    const raw = success(await request(`/wp-json/wc/store/v1/products/${testProduct}`, { role: null }));
    assert.equal(raw.prices.currency_code, 'ARS');
    assert.equal(raw.prices.currency_minor_unit, 2);
    assert.equal(raw.prices.price, '1234567');
    assert.equal(raw.is_in_stock, true);
    assert.equal(raw.images[0].alt, 'Imagen sintética para pruebas SDD');
    assert.equal(Object.hasOwn(raw, 'stock_quantity'), false);
    return `Producto efímero ${testProduct}: borrador → publicado y recuperado por Store API con unidades menores.`;
  });
  await check('Galería conserva orden y textos alternativos', ['RF-02'], async () => {
    assert.ok(testProduct);
    const changed = success(await request(`/wp-json/wc/v3/products/${testProduct}`, { role: 'shopManager', method: 'PUT', json: { images: [{ id: images.png }, { id: images.webp }, { id: images.jpg }] } }));
    assert.deepEqual(changed.images.map(image => image.id), [images.png, images.webp, images.jpg]);
    const raw = success(await request(`/wp-json/wc/store/v1/products/${testProduct}`, { role: null }));
    assert.deepEqual(raw.images.map(image => image.id), [images.png, images.webp, images.jpg]);
    assert.ok(raw.images.every(image => image.alt));
  });
  await check('Biblioteca no puede quitar alt de una imagen ya publicada', ['RF-02', 'RF-06'], async () => {
    assert.ok(testProduct && images.webp);
    const before = snapshot(await product(testProduct));
    const attachment = success(await request(`/wp-json/wp/v2/media/${images.webp}?context=edit`));
    const rejected = await request(`/wp-json/wp/v2/media/${images.webp}`, { role: 'shopManager', method: 'POST', json: { alt_text: '', title: `${prefix}-must-not-save` } });
    assert.equal(rejected.status, 400);
    const after = success(await request(`/wp-json/wp/v2/media/${images.webp}?context=edit`));
    assert.equal(after.alt_text, attachment.alt_text);
    assert.equal(after.title.raw, attachment.title.raw);
    assert.deepEqual(snapshot(await product(testProduct)), before);
  });
  await check('Store API pública: fixture publicado, agotado y borrador oculto', ['RF-01', 'RF-05', 'RF-09'], async () => {
    const stocked = success(await request(`/wp-json/wc/store/v1/products/${ids.products.published}`, { role: null }));
    assert.ok(stocked.name.startsWith('SDD-TEST'));
    assert.equal(stocked.prices.currency_code, 'ARS');
    assert.match(stocked.prices.price, /^\d+$/);
    assert.equal(stocked.is_in_stock, true);
    const exhausted = success(await request(`/wp-json/wc/store/v1/products/${ids.products.outOfStock}`, { role: null }));
    assert.equal(exhausted.is_in_stock, false);
    assert.equal(Object.hasOwn(exhausted, 'stock_quantity'), false);
    const draft = await product(ids.products.draft);
    assert.equal((await request(`/wp-json/wc/store/v1/products/${draft.id}`, { role: null })).status, 404);
    const bySlug = success(await request(`/wp-json/wc/store/v1/products?slug=${encodeURIComponent(draft.slug)}`, { role: null }));
    assert.deepEqual(bySlug, []);
    const list = success(await request('/wp-json/wc/store/v1/products?per_page=100', { role: null }));
    assert.equal(list.some(item => item.id === draft.id), false);
    return 'Detalle de borrador: 404; colección por slug: 200 []; no se exige stock_status inexistente en Store API.';
  });
  await check('Escritura de productos y medios rechazada para anónimo, cliente y editor', ['RF-05'], async () => {
    assert.ok(testProduct);
    const beforeCount = await countProducts();
    const before = snapshot(await product(testProduct));
    const buffer = await readFile(resolve(local, 'upload-fixtures', 'valid.png'));
    for (const role of [null, 'customer', 'editor']) {
      for (const [path, method] of [['/wp-json/wc/v3/products', 'POST'], [`/wp-json/wc/v3/products/${testProduct}`, 'PUT']]) {
        const rejected = await request(path, { role, method, json: { name: `${prefix}-forbidden`, status: 'draft' } });
        assert.ok([401, 403].includes(rejected.status), `${role || 'anonymous'} product write HTTP ${rejected.status}`);
      }
      // Editor can upload editorial media in WordPress by design; only customer/anonymous cannot.
      if (role !== 'editor') {
        const rejected = await upload(buffer, 'forbidden.png', 'image/png', { role });
        assert.ok([401, 403].includes(rejected.status));
      }
    }
    assert.equal(await countProducts(), beforeCount);
    assert.deepEqual(snapshot(await product(testProduct)), before);
    const wcPrivate = await request('/wp-json/wc/v3/products', { role: null });
    assert.ok([401, 403].includes(wcPrivate.status));
    return 'Editor conserva upload_files para contenido editorial; no puede escribir productos. wc/v3 anónima rechazada.';
  });
  await check('Editor puede modificar su página de prueba', ['RF-05'], async () => {
    const before = success(await request(`/wp-json/wp/v2/pages/${ids.page}?context=edit`));
    const result = success(await request(`/wp-json/wp/v2/pages/${ids.page}`, { role: 'editor', method: 'POST', json: { content: '<!-- wp:paragraph --><p>SDD-TEST: edición editorial comprobada.</p><!-- /wp:paragraph -->' } }));
    assert.ok(result.content.rendered.includes('edición editorial comprobada'));
    success(await request(`/wp-json/wp/v2/pages/${ids.page}`, { role: 'editor', method: 'POST', json: { content: before.content.raw } }));
  });
  await check('Tipos y extensión/MIME discordantes rechazados antes de guardar', ['RF-02', 'RF-06'], async () => {
    const png = await readFile(resolve(local, 'upload-fixtures', 'valid.png'));
    for (const [buffer, name, mime] of [[Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'), 'bad.svg', 'image/svg+xml'], [Buffer.from('GIF89a'), 'bad.gif', 'image/gif'], [Buffer.from('plain text'), 'bad.txt', 'text/plain'], [png, 'mismatch.jpg', 'image/jpeg'], [Buffer.from('not an image'), 'spoof.png', 'image/png']]) {
      const rejected = await upload(buffer, name, mime);
      assert.ok(rejected.status >= 400, `${name}: HTTP ${rejected.status}`);
      assert.ok(typeof rejected.data.code === 'string', `${name}: falta error estructurado`);
    }
  });
  await check('Archivos de más de 10 MiB y POST de más de 12 MiB rechazados', ['RF-02', 'RF-06'], async () => {
    const before = snapshot(await product(testProduct));
    const png = await readFile(resolve(local, 'upload-fixtures', 'valid.png'));
    const codes = [];
    for (const size of [11 * 1024 * 1024, 13 * 1024 * 1024]) {
      const large = Buffer.alloc(size);
      png.copy(large);
      const rejected = await upload(large, 'too-large.png', 'image/png');
      assert.equal(rejected.status, 413, `Tamaño ${size}: se esperaba HTTP 413.`);
      assert.equal(rejected.data.code, 'kroma_upload_too_large');
      assert.match(rejected.data.message, /(?:10|12) MiB/, 'El rechazo debe explicar el límite de tamaño.');
      codes.push(`${size / 1024 / 1024}MiB: HTTP ${rejected.status}/${rejected.data.code}, motivo de tamaño explícito`);
    }
    assert.deepEqual(snapshot(await product(testProduct)), before);
    return codes.join('; ');
  });
  await check('REST: precios abc, negativos y vacío preservan producto previo', ['RF-06'], async () => {
    assert.ok(testProduct);
    const before = snapshot(await product(testProduct));
    for (const price of ['abc', '-1', '']) {
      const rejected = await request(`/wp-json/wc/v3/products/${testProduct}`, { role: 'shopManager', method: 'PUT', json: { name: `${prefix}-must-not-save`, description: '<p>Este cambio no debe guardarse.</p>', regular_price: price } });
      assert.equal(rejected.status, 400);
      assert.deepEqual(snapshot(await product(testProduct)), before);
    }
  });
  await check('Publicación/edición sin destacada o sin alt conserva estado', ['RF-06', 'RF-02'], async () => {
    const png = await readFile(resolve(local, 'upload-fixtures', 'valid.png'));
    noAltImage = success(await upload(png, 'without-alt.png', 'image/png', { alt: null }), 201).id;
    const before = snapshot(await product(testProduct));
    for (const candidate of [[], [{ id: noAltImage }], [{ id: images.png }, { id: noAltImage }]]) {
      const rejected = await request(`/wp-json/wc/v3/products/${testProduct}`, { role: 'shopManager', method: 'PUT', json: { name: `${prefix}-must-not-save`, images: candidate } });
      assert.equal(rejected.status, 400);
      assert.deepEqual(snapshot(await product(testProduct)), before);
    }
    for (const invalidFields of [{ name: '' }, { description: '' }]) {
      const rejected = await request(`/wp-json/wc/v3/products/${testProduct}`, { role: 'shopManager', method: 'PUT', json: invalidFields });
      assert.equal(rejected.status, 400);
      assert.deepEqual(snapshot(await product(testProduct)), before);
    }
    const sanitized = success(await request(`/wp-json/wc/v3/products/${testProduct}`, { role: 'shopManager', method: 'PUT', json: { description: '<p onclick="alert(1)">Descripción segura.</p><script>alert(1)</script><iframe src="https://example.invalid"></iframe>' } }));
    assert.doesNotMatch(sanitized.description, /<(?:script|iframe|style)\b|\sonclick=/i);
    success(await request(`/wp-json/wc/v3/products/${testProduct}`, { role: 'shopManager', method: 'PUT', json: { description: before.description } }));
    assert.deepEqual(snapshot(await product(testProduct)), before);
    const draftBefore = snapshot(await product(ids.products.incomplete));
    const rejected = await request(`/wp-json/wc/v3/products/${ids.products.incomplete}`, { role: 'shopManager', method: 'PUT', json: { status: 'publish' } });
    assert.equal(rejected.status, 400);
    assert.deepEqual(snapshot(await product(ids.products.incomplete)), draftBefore);
  });
  await check('Formulario nativo: guardado válido y rechazos sin cambios parciales', ['RF-06', 'RF-02'], async () => {
    const cookies = new Map();
    const remember = headers => {
      for (const cookie of headers.getSetCookie()) {
        const [entry] = cookie.split(';');
        const index = entry.indexOf('=');
        cookies.set(entry.slice(0, index), entry.slice(index + 1));
      }
    };
    const cookieHeader = () => [...cookies].map(([key, value]) => `${key}=${value}`).join('; ');
    const first = await fetch(`${base}/wp-login.php`, { signal: AbortSignal.timeout(30_000) });
    remember(first.headers);
    await first.arrayBuffer();
    const login = await fetch(`${base}/wp-login.php`, {
      method: 'POST', headers: { Cookie: cookieHeader() }, redirect: 'manual',
      body: new URLSearchParams({ log: credentials.users.shopManager.login, pwd: credentials.users.shopManager.password, 'wp-submit': 'Log In', testcookie: '1', redirect_to: `${base}/wp-admin/` }), signal: AbortSignal.timeout(30_000),
    });
    remember(login.headers);
    await login.arrayBuffer();
    assert.equal(login.status, 302, 'El login nativo no redirigió al administrador.');
    const edit = await fetch(`${base}/wp-admin/post.php?post=${testProduct}&action=edit`, { headers: { Cookie: cookieHeader() }, signal: AbortSignal.timeout(30_000) });
    const html = await edit.text();
    assert.equal(edit.status, 200);
    const field = (name, markup = html) => {
      const tag = [...markup.matchAll(/<input\b[^>]*>/gi)].map(match => match[0]).find(tag => new RegExp(`\\bname=["']${name}["']`).test(tag));
      const value = tag?.match(/\bvalue=["']([^"']*)["']/)?.[1];
      assert.ok(value, `Falta campo ${name} en formulario nativo.`);
      return value;
    };
    const nonce = field('_wpnonce');
    const wcNonce = field('woocommerce_meta_nonce');
    const before = snapshot(await product(testProduct));
    for (const price of ['abc', '-1', '']) {
      const form = new URLSearchParams({ action: 'editpost', post_ID: String(testProduct), post_type: 'product', post_status: 'publish', original_post_status: 'publish', _wpnonce: nonce, woocommerce_meta_nonce: wcNonce, post_title: `${prefix}-native-must-not-save`, content: '<p>No debe persistir.</p>', _regular_price: price, _sale_price: '', _thumbnail_id: String(images.png), product_image_gallery: `${images.webp},${images.jpg}`, 'product-type': 'simple' });
      const response = await fetch(`${base}/wp-admin/post.php`, { method: 'POST', headers: { Cookie: cookieHeader() }, body: form, redirect: 'manual', signal: AbortSignal.timeout(30_000) });
      const errorPage = await response.text();
      assert.equal(response.status, 400, `Formulario con precio ${price || '(vacío)'}`);
      assert.match(errorPage, /KROMA/, 'La respuesta debe proceder de la validación del catálogo.');
      assert.deepEqual(snapshot(await product(testProduct)), before);
    }
    const withoutAlt = new URLSearchParams({ action: 'editpost', post_ID: String(testProduct), post_type: 'product', post_status: 'publish', _wpnonce: nonce, woocommerce_meta_nonce: wcNonce, post_title: `${prefix}-native-alt-must-not-save`, content: '<p>No debe persistir.</p>', _regular_price: before.regular_price, _thumbnail_id: String(noAltImage), product_image_gallery: '', 'product-type': 'simple' });
    const response = await fetch(`${base}/wp-admin/post.php`, { method: 'POST', headers: { Cookie: cookieHeader() }, body: withoutAlt, redirect: 'manual', signal: AbortSignal.timeout(30_000) });
    const imageErrorPage = await response.text();
    assert.equal(response.status, 400);
    assert.match(imageErrorPage, /KROMA/);
    assert.deepEqual(snapshot(await product(testProduct)), before);
    const list = await fetch(`${base}/wp-admin/edit.php?post_type=product`, { headers: { Cookie: cookieHeader() }, signal: AbortSignal.timeout(30_000) });
    const listHtml = await list.text();
    assert.equal(list.status, 200);
    const bulk = new URLSearchParams({ action: 'edit', bulk_edit: 'Update', post_type: 'product', 'post[]': String(testProduct), _wpnonce: field('_wpnonce', listHtml), post_status: 'draft', _regular_price: '-1' });
    const bulkRejected = await fetch(`${base}/wp-admin/edit.php`, { method: 'POST', headers: { Cookie: cookieHeader() }, body: bulk, redirect: 'manual', signal: AbortSignal.timeout(30_000) });
    const bulkErrorPage = await bulkRejected.text();
    assert.equal(bulkRejected.status, 400);
    assert.match(bulkErrorPage, /KROMA/);
    assert.deepEqual(snapshot(await product(testProduct)), before);
    const validForm = new URLSearchParams({ action: 'editpost', post_ID: String(testProduct), post_type: 'product', post_status: 'publish', original_post_status: 'publish', _wpnonce: nonce, woocommerce_meta_nonce: wcNonce, post_title: `${prefix}-native-saved`, content: '<p>Descripción nativa válida.</p>', _regular_price: '23456.78', _sale_price: '', _sku: prefix, _thumbnail_id: String(images.png), product_image_gallery: `${images.webp},${images.jpg}`, 'product-type': 'simple', _manage_stock: 'yes', _stock: '7', _stock_status: 'instock' });
    const valid = await fetch(`${base}/wp-admin/post.php`, { method: 'POST', headers: { Cookie: cookieHeader() }, body: validForm, redirect: 'manual', signal: AbortSignal.timeout(30_000) });
    await valid.arrayBuffer();
    assert.equal(valid.status, 302, 'El formulario nativo válido debe guardar y redirigir.');
    const saved = await product(testProduct);
    assert.equal(saved.name, `${prefix}-native-saved`);
    assert.equal(saved.status, 'publish');
    assert.equal(saved.regular_price, '23456.78');
    assert.equal(saved.sku, prefix);
    assert.ok(saved.description.includes('Descripción nativa válida.'));
    assert.deepEqual(saved.images.map(image => image.id), [images.png, images.webp, images.jpg]);
    const png = await readFile(resolve(local, 'upload-fixtures', 'valid.png'));
    for (const mib of [11, 13]) {
      const bytes = Buffer.alloc(mib * 1024 * 1024); png.copy(bytes);
      const form = new FormData(); form.set('async-upload', new Blob([bytes], { type: 'image/png' }), 'too-large.png');
      const rejected = await fetch(`${base}/wp-admin/async-upload.php`, { method: 'POST', headers: { Cookie: cookieHeader() }, body: form, signal: AbortSignal.timeout(30_000) });
      const result = await rejected.json();
      assert.equal(rejected.status, 413);
      assert.equal(result.success, false);
      assert.equal(result.data.code, 'kroma_upload_too_large');
      assert.match(result.data.message, /(?:10|12) MiB/);
    }
    return 'POST autenticados al editor nativo con nonces reales: errores no alteran título, descripción, estado, precio, imágenes ni stock; edición masiva rechazada antes de escribir. Un formulario nativo válido guarda precio/nombre/descripción/galería. Cargas nativas 11/13 MiB rechazadas con HTTP413 y motivo correcto.';
  });
} catch (error) {
  records.push({ name: 'Ejecución integrada', requirements: [], passed: false, detail: safe(error) });
} finally {
  await check('Limpieza acotada a productos y medios creados por esta ejecución', [], async () => {
    for (const id of ownCustomers) {
      const current = success(await request(`/wp-json/wc/v3/customers/${id}`));
      assert.equal(current.email, `sdd-verify-${runId}@example.invalid`, 'Identidad del cliente sintético no coincide; no borrar.');
      success(await request(`/wp-json/wc/v3/customers/${id}?force=true`, { method: 'DELETE' }));
    }
    for (const id of ownProducts) {
      const current = await product(id);
      assert.equal(current.sku, prefix, 'Identidad del fixture no coincide; no borrar.');
      success(await request(`/wp-json/wc/v3/products/${id}?force=true`, { method: 'DELETE' }));
    }
    for (const id of ownImages) {
      const current = success(await request(`/wp-json/wp/v2/media/${id}?context=edit`));
      assert.ok(current.title.raw.startsWith(prefix), 'Identidad del medio no coincide; no borrar.');
      success(await request(`/wp-json/wp/v2/media/${id}?force=true`, { method: 'DELETE' }));
    }
    return 'Fixtures base SDD-TEST conservados; solo se eliminaron IDs efímeros registrados.';
  });
  const failed = records.filter(record => !record.passed).length;
  const lines = [
    '# Verificación local T-02', '', `Fecha UTC: ${new Date().toISOString()}`, '',
    'Entorno: WordPress/WooCommerce reales en Docker local. Requests HTTP contra localhost:8080; aplicación de reglas del servidor y formulario nativo con login/nonces reales. No hay pruebas de Next.js, Mercado Pago, sandbox de pagos ni producción.', '',
    `Selección: ${only}. Resultado: ${records.length - failed}/${records.length} comprobaciones correctas.`, '',
    '| Escenario | Requisitos | Resultado | Evidencia |', '| --- | --- | --- | --- |',
    ...records.map(record => `| ${record.name} | ${record.requirements.join(', ') || 'Operación local'} | ${record.passed ? 'PASS' : 'FAIL'} | ${record.detail.replaceAll('|', '\\|').replaceAll('\n', ' ')} |`), '',
    'Las application passwords utilizadas son temporales y las revoca verify.ps1 al terminar. Las credenciales permanentes siguen exclusivamente en .local. Los importes y usuarios son sintéticos.', '',
  ];
  const report = `verify-${runId}.md`;
  await mkdir(local, { recursive: true });
  await writeFile(resolve(local, report), lines.join('\n'));
  await writeFile(resolve(local, 'verify-latest.json'), JSON.stringify({ report, passed: records.length - failed, total: records.length, failed, records }, null, 2));
  console.log(`Resultado ${records.length - failed}/${records.length}. Informe local: wordpress/.local/${report}`);
  process.exitCode = failed ? 1 : 0;
}
