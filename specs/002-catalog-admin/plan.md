# Plan

**Unidad** `002-catalog-admin` · **Fecha** 2026-11-29 · **Estado** T-01 a T-05 verificadas localmente; T-06 revisión integrada y T-07 validación macOS pendientes

## Estrategia

Instalar WordPress/WooCommerce en un entorno local aislado sobre Docker Desktop, exponer solo información pública de catálogo a Next.js y conservar las operaciones privilegiadas en WordPress. El contrato API se fija aquí, antes de construir el storefront. La elección es REST: **WooCommerce Store API** (`/wp-json/wc/store/v1`) para catálogo público de lectura, y `wc/v3` autenticada solo si hiciera falta y siempre desde servidor.

| Requisito | Contrato o cambio | Comprobación prevista |
| --- | --- | --- |
| RF-01, RF-06 | Producto simple nativo, borrador/publicado, ARS, validación servidor | Crear, publicar y recuperar por API; intentar precio inválido, publicación incompleta y falta de `alt`. |
| RF-02 | Biblioteca multimedia con mimes y tamaño restringidos, destacada, galería y `alt` | Subir JPEG/PNG/WebP válidos; rechazar SVG/GIF, tipo no permitido y archivo >10 MiB. |
| RF-03 | Webhook firmado + fallback de revalidación de 300 s | Enviar evento válido, firma inválida, evento desconocido, cuerpo manipulado y duplicado. |
| RF-04, RF-08 | Adaptador servidor de catálogo y componentes del storefront | Listado/detalle, borrador ausente, agotado, 404, timeout y descripción saneada. |
| RF-05 | Capacidades por rol y frontera servidor/navegador | Intentar escritura como anónimo y como `customer`; buscar secretos en bundle y respuestas. |
| RF-07 | Lista de bloques permitidos y fallback de bloque desconocido | Renderizar bloques representativos, un bloque fuera de lista y contenido con `core/html`. |
| RF-09 | Stock y precio autoritativos en WooCommerce | Cambiar stock/precio tras agregar al carrito y comprobar revalidación en checkout. |
| RF-10 | Arranque documentado de WordPress y catálogo en macOS | Ejecutar PowerShell 7 y Next.js en el Mac destino; confirmar URLs, credenciales locales y ausencia de secretos versionados. |

## Decisiones cerradas

Cada decisión es reversible solo con una nota explícita en `tasks.md` y en el contrato de quien la consuma.

| ID | Decisión | Motivo y condición de revisión |
| --- | --- | --- |
| D-01 | El entorno local corre en **Docker Desktop** (Windows) con `compose` versionado en `wordpress/compose.yaml` y tres servicios: `db`, `wordpress`, `wpcli`. | Decisión del usuario en esta sesión. `php` no existe en el host (observado 2026-11-29), así que WP-CLI se ejecuta en contenedor. Revisar si se adopta un hosting gestionado. |
| D-02 | Puertos y URLs: WordPress `http://localhost:8080` (`/wp-admin`, `/wp-json/`, `/wp-json/wc/store/v1`), storefront Next.js `http://localhost:3000`. La base **no publica** `3306` al host. | Evita conflictos y exposición de la base. Revisar si 8080/3000 están ocupados: se documenta el desvío, no se cambia en silencio. |
| D-03 | Persistencia: volúmenes nombrados para el core (`wp_core`) y la base (`db_data`); bind mount de `wordpress/wp-content` para versionar temas, plugins y `mu-plugins`. `uploads/` queda fuera de Git. | Permite revisar código propio sin versionar medios ni datos. |
| D-04 | Secretos y datos fuera de Git: `wordpress/.env`, `wordpress/.local/`, `wordpress/wp-content/uploads/`, `wordpress/wp-content/upgrade/`, `*.sql`, `wordpress/wp-content/debug.log`. Solo se versionan `*.env.example` con nombres de variables y valores vacíos. | Cumple la restricción de no exponer credenciales. `.local/` ya está ignorado por la regla existente; T-02 agrega el resto. |
| D-05 | Versiones: se instala la **última estable disponible al instalar** y se registra la versión exacta observada. Líneas base fijadas: PHP 8.3 (`wordpress:php8.3-apache`), MariaDB 11.4 LTS (`mariadb:11.4`), WP-CLI por imagen oficial `wordpress:cli`, Node 24.18.0 (observado en el host) con piso declarado `>=20.20.0` en `package.json`, y Next.js en su última estable al crear la app. | No se fijan números de plugins ni de Next.js sin evidencia. Si un tag no existe al ejecutar, se registra el desvío y se usa la línea soportada más alta del mismo repositorio oficial, actualizando el manifiesto. |
| D-06 | Registro de versiones en `wordpress/versions.md`: tabla `componente · fuente (tag/plugin) · valor observado · comando · fecha`, completada por T-02 con `wp core version`, `wp plugin list --fields=name,version,status`, `SELECT VERSION()`, `phpversion()`, `node -v` y la versión de Next.js de `package.json`/`package-lock.json`. | Una versión sin comando ni fecha no cuenta como registrada. |
| D-07 | Rol del operador de catálogo: **`shop_manager`**. `administrator` queda reservado para instalar/actualizar/restaurar y no se usa para carga diaria. `editor` se usa solo para contenido editorial (páginas); `customer`/anónimo son los roles de rechazo. | Menor privilegio. T-02 verifica empíricamente la lista de capacidades: deben estar `edit_products`, `publish_products`, `upload_files` y `manage_woocommerce`; deben faltar `manage_options`, `install_plugins`, `activate_plugins`, `edit_users` y `edit_themes`. Si `upload_files` no estuviera en el rol real, se corrige con un `mu-plugin` que lo conceda **solo** a `shop_manager` y se registra el desvío. |
| D-08 | Usuarios de prueba: `sdd-shop-manager` (`shop_manager`), `sdd-editor` (`editor`), `sdd-customer` (`customer`) y visitante anónimo. Contraseñas generadas localmente y guardadas en `wordpress/.local/credentials.md` (ignorado por Git); la evidencia cita el login, nunca la contraseña. | Permite probar RF-05 sin cuentas reales. |
| D-09 | Imágenes del MVP: **JPEG, PNG y WebP, máximo 10 MiB por archivo**. Se bloquean SVG, GIF, PDF y cualquier otro tipo. `alt` obligatorio para publicar. | Límite operativo confirmado para el MVP. Aplicación: `upload_max_filesize=10M`, `post_max_size=12M`, `max_file_uploads=20`, `memory_limit=256M`, `max_execution_time=120` en `wordpress/php/uploads.ini`; filtro `upload_mimes`/`wp_check_filetype_and_ext` en `mu-plugin kroma-media` limitado a `jpg/jpeg/png/webp`. Revisar si el catálogo real exige otro formato o tamaño. |
| D-10 | Contrato de catálogo público según §Contrato de catálogo. Moneda ARS por defecto, importe **en unidades menores como cadena**, con `minorUnit` tomado de la API; nunca `float` ni supuesto de 2 decimales. | Evita errores de redondeo y acoplamiento a una moneda concreta. |
| D-11 | Frontera: el navegador solo habla con Next.js. Next.js (servidor) consume la Store API pública de WooCommerce. Cualquier llamada `wc/v3` autenticada vive solo en servidor con variables sin prefijo `NEXT_PUBLIC_`. | Impide filtrar claves y convertir al navegador en autoridad de precio o stock. |
| D-12 | Revalidación por webhook firmado con HMAC-SHA256 y fallback de 300 s, según §Contrato de caché y revalidación. | Da frescura sin depender de que el webhook llegue. |
| D-13 | Bloques Gutenberg permitidos: lista cerrada de §Bloques permitidos. Bloque desconocido: se omite en producción, se marca en desarrollo y se registra en servidor; nunca se renderiza HTML crudo. | RF-07 sin ejecutar contenido activo. |
| D-14 | Zonas de escritura exclusivas por tarea en §Zonas de escritura. Ninguna tarea comparte archivo con otra. | Requisito de coordinación de `AGENTS.md`. |
| D-15 | Un producto no se publica sin imagen destacada con `alt` y sin precio válido; el borrador sí puede estar incompleto. | Alinea RF-01, RF-02 y RF-06 y evita fichas sin imagen. Revisar si el negocio admite productos sin imagen. |

## Entorno local (D-01 a D-04)

Forma acordada; T-02 la implementa y la verifica. Ningún valor secreto se versiona.

```yaml
# wordpress/compose.yaml (extracto de contrato)
services:
  db:
    image: mariadb:11.4
    environment: [MARIADB_DATABASE, MARIADB_USER, MARIADB_PASSWORD, MARIADB_ROOT_PASSWORD]  # desde wordpress/.env
    volumes: ["db_data:/var/lib/mysql"]        # 3306 no se publica
  wordpress:
    image: wordpress:php8.3-apache
    ports: ["8080:80"]
    environment: [WORDPRESS_DB_HOST=db:3306, WORDPRESS_DB_NAME, WORDPRESS_DB_USER, WORDPRESS_DB_PASSWORD,
                  WORDPRESS_CONFIG_EXTRA, KROMA_REVALIDATE_SECRET, KROMA_REVALIDATE_URL]
    volumes:
      - "wp_core:/var/www/html"
      - "./wp-content:/var/www/html/wp-content"
      - "./php/uploads.ini:/usr/local/etc/php/conf.d/zz-kroma.ini:ro"
  wpcli:
    image: wordpress:cli
    user: "33:33"
    depends_on: [db]
    volumes: [ "wp_core:/var/www/html", "./wp-content:/var/www/html/wp-content" ]
volumes: { db_data: {}, wp_core: {} }
```

- **Configuración sin editar core**: `WORDPRESS_CONFIG_EXTRA` fija `WP_HOME`/`WP_SITEURL` (`http://localhost:8080`), `WP_DEBUG=true` (solo local), `WP_DEBUG_LOG`, `DISALLOW_FILE_EDIT=true` y `WP_MEMORY_LIMIT=256M`.
- **WP-CLI**: siempre por contenedor (`docker compose run --rm wpcli wp …`, envuelto en `wordpress/bin/wp.ps1`). No se instala PHP en el host.
- **Comandos**: `wordpress/bin/up.ps1` (levanta y espera salud), `down.ps1`, `wp.ps1`, `seed.ps1` (usuarios y fixtures), `verify.ps1` (pruebas de aceptación y rechazo, salida redactada a `wordpress/.local/verify-<fecha>.md`), `clean.ps1` (borra solo por prefijo/SKU `SDD-TEST` y usuarios `sdd-*`).
- **Datos desechables**: productos con nombre y SKU `SDD-TEST-00N`; IDs creados en `wordpress/.local/test-ids.json`. La limpieza solo actúa sobre esos IDs y ese prefijo, nunca sobre catálogo real.
- **Fixtures mínimos**: `SDD-TEST-001` publicado con stock y dos imágenes con `alt`; `SDD-TEST-002` publicado agotado; `SDD-TEST-003` borrador; `SDD-TEST-004` sin `alt` y con precio inválido para pruebas negativas.
- **Revalidación desde el contenedor al host**: `KROMA_REVALIDATE_URL=http://host.docker.internal:3000/api/revalidate` (Docker Desktop Windows). Requiere `extra_hosts: ["host.docker.internal:host-gateway"]` si el DNS interno no resuelve; se documenta el resultado real.
- **Configuración comercial de prueba**: moneda `ARS` (`woocommerce_currency`), impuestos desactivados y sin zonas de envío. Es configuración de entorno, no política comercial; ver cuestiones abiertas de `spec.md`.
- **Permalinks**: estructura `/%postname%/` para que el slug sea ruta estable.
- **macOS**: Docker Desktop, PowerShell 7 y Node.js 20.20+ son requisitos del host. Se reutilizan `wordpress/bin/up.ps1` y los defaults de WooCommerce; el primer arranque genera credenciales privadas en `wordpress/.local/`. La guía de inicio está en `README.md`. Su ejecución real en el Mac de destino es evidencia pendiente.

## Roles, capacidades y usuarios (D-07, D-08)

| Sujeto | Puede | No puede | Uso en pruebas |
| --- | --- | --- | --- |
| `administrator` | Instalar/actualizar, usuarios, ajustes de sitio, respaldo | — | Solo operación del entorno; no es el rol del catálogo |
| `shop_manager` | Crear/editar/publicar productos, cargar y ordenar medios, gestionar pedidos y ajustes de WooCommerce | Instalar plugins/temas, editar archivos, gestionar usuarios o ajustes generales de WordPress | RF-01, RF-02, RF-06 |
| `editor` | Editar y publicar páginas con Gutenberg | Editar productos (`edit_products` ausente), ajustes de tienda | RF-07 |
| `customer` / anónimo | Leer catálogo público | Crear/editar productos, subir archivos | RF-05 |

La tabla expresa el contrato esperado. T-02 la contrasta con `wp cap list shop_manager` y `wp user list --fields=user_login,roles` y registra cualquier diferencia; una capacidad esperada que falte es un desvío, no una suposición.

WooCommerce también puede conceder permisos de clientes dinámicamente. Por eso se comprueba el permiso efectivo `user_can(shopManager, 'edit_user', customerId)` y una escritura real como ese usuario; no basta inspeccionar capacidades persistidas. Para cumplir D-07 el mu-plugin propio restringe la gestión de usuarios de `shop_manager`, conservando los permisos de `administrator`.

## Imágenes (D-09, D-15)

- **Formatos**: `image/jpeg`, `image/png`, `image/webp`. **Tamaño**: 10 MiB por archivo (10 485 760 bytes). Sin límite de dimensiones en el MVP; las miniaturas las genera WordPress.
- **Aplicación en capas**: PHP (`uploads.ini`), WordPress (`upload_mimes` y verificación de tipo real) y validación de publicación (D-15). El límite de PHP es la autoridad; el aviso en el editor es informativo.
- **Rechazo**: tipo no permitido, archivo >10 MiB o falta de `alt` producen un mensaje que nombra el motivo y no modifican el producto ya guardado. Si el archivo supera `post_max_size`, PHP descarta el POST completo: T-02 registra el comportamiento observado y garantiza que el producto no quede parcialmente actualizado.
- **`alt`**: obligatorio para publicar imagen destacada y cada imagen de galería; opcional en borrador. Se guarda en `_wp_attachment_image_alt` y se sirve en el contrato público.
- **Sin transformaciones destructivas**: no se recorta ni recomprime el original en la carga; el storefront adapta el encuadre con CSS.

### Alcance de edición en T-02

El MVP permite el formulario individual nativo y la REST API de productos de WooCommerce con sus permisos. Se rechaza la edición masiva nativa antes de cualquier escritura y se retira esa acción de la lista; no se presenta como una capacidad implementada. Esto evita saltar las validaciones individuales de publicación. La biblioteca REST también impide quitar el `alt` de un medio vinculado a un producto publicado. La evidencia distingue los caminos HTTP realmente probados de las validaciones del objeto PHP.

## Contrato de catálogo público (D-10, D-11)

Vista normalizada que el adaptador servidor produce a partir de la Store API. Los nombres de campos de la API de origen se mapean; el contrato es el siguiente y no depende de detalles internos de WooCommerce.

```json
{
  "id": 123,
  "slug": "producto-ejemplo",
  "name": "Producto de ejemplo",
  "descriptionHtml": "<p>Descripción saneada</p>",
  "shortDescriptionHtml": "<p>Resumen saneado</p>",
  "images": [
    { "id": 45, "src": "http://localhost:8080/wp-content/uploads/…", "alt": "Texto alternativo", "width": 1200, "height": 1600 }
  ],
  "price": {
    "currencyCode": "ARS",
    "amountMinor": "1234500",
    "minorUnit": 2,
    "regularAmountMinor": "1500000",
    "onSale": true,
    "display": "$ 12.345,00"
  },
  "availability": { "inStock": true, "stockStatus": "instock", "purchasable": true },
  "categories": [ { "id": 7, "name": "Categoría", "slug": "categoria" } ],
  "updatedAt": "2026-11-29T12:00:00Z"
}
```

Reglas del contrato:

- `amountMinor` es una **cadena de dígitos** (sin separadores, sin signo, sin `float`). `minorUnit` se toma de `prices.currency_minor_unit` de la API; no se asume 2. `display` es presentacional, derivado en servidor con los separadores, prefijo y sufijo que declara la API, y **nunca** se usa para aritmética ni para validar un cobro.
- `availability` es la vista normalizada de Next.js: `inStock` se obtiene de `is_in_stock`; `stockStatus` se deriva de `is_in_stock` e `is_on_backorder`; `purchasable` de `is_purchasable`. La Store API de origen no se supone idéntica a esa vista ni se exige que devuelva `stock_status`. El adaptador no publica cantidades exactas ni `low_stock_remaining`.
- `slug` es la ruta; `id` de WooCommerce es la identidad comercial. Nunca se usan nombres ni IDs de Figma como identificador de producto.
- El ejemplo anterior ilustra valores completos. Si la respuesta de origen no entrega dimensiones, `images[].width` y `height` serán `null` hasta obtener metadata verificable del medio; no se infieren desde Figma. `updatedAt` admite `null` si el origen público no expone la fecha de modificación; no se sustituye por la hora de consulta. T-03 documentará el mapeo efectivo.
- Descripciones se sirven saneadas (`wp_kses_post` en origen y segunda pasada con allowlist estricta en el storefront): sin `<script>`, `<iframe>`, `<style>`, atributos `on*` ni URLs `javascript:`.
- **No se expone**: borradores, privados, pendientes o con contraseña; `stock_quantity`; SKU y metadatos internos; costos o márgenes; datos de pedidos o clientes; URLs de `wp-admin`; respuestas de `wc/v3`; claves de consumidor de WooCommerce, `FIGMA_API_KEY` ni ningún token; trazas de PHP.
- **Frontera**: el navegador solo consume rutas de Next.js. La Store API se consulta desde servidor (Route Handlers o Server Components). Las variables sensibles viven en `apps/storefront/.env.local` (ignorado) sin prefijo `NEXT_PUBLIC_`; se comprueba buscando los valores en `.next/static` tras `next build`.
- **Estados de error** (RF-08): `200` con lista vacía ≠ fallo; `404` para slug inexistente; fallo recuperable con reintento y último catálogo cacheado marcado como tal; imagen ausente usa el fallback accesible y no rompe la ficha.

## Contrato de caché y revalidación (D-12)

**Emisor**: `mu-plugin kroma-revalidate` en WordPress. **Receptor**: `POST /api/revalidate` del storefront.

- **Cabeceras**: `Content-Type: application/json`, `X-KROMA-Signature: sha256=<hex>`, `X-KROMA-Timestamp: <epoch segundos>`, `X-KROMA-Event: <nombre>`.
- **Firma**: HMAC-SHA256 sobre `${timestamp}.${cuerpoCrudo}` con `KROMA_REVALIDATE_SECRET`, comparada en tiempo constante. Secreto compartido solo entre contenedores/servidores; nunca en cliente.
- **Cuerpo** (≤4 KiB): `{ "eventId": "<uuid>", "event": "product.updated", "resourceType": "product", "resourceId": 123, "slug": "producto-ejemplo", "occurredAt": "<ISO-8601>" }`. El receptor **no** acepta una URL ni una ruta arbitraria a recuperar.
- **Eventos admitidos**: `product.created`, `product.updated`, `product.deleted`, `product.stock_changed`, `page.published`, `page.updated`, `page.unpublished`. Cualquier otro responde `422`.
- **Etiquetas**: se derivan de `resourceType` + `resourceId` + `slug` validados contra allowlist: `catalog`, `product:<id>`, `product-slug:<slug>`, `editorial`, `page:<slug>`. Nunca se revalida una etiqueta tomada literalmente del payload.
- **Respuestas**: `200` aplicado o idempotente, `400` JSON inválido, `401` firma ausente/incorrecta o desvío de reloj >300 s, `413` cuerpo excedido, `422` evento o recurso no admitido, `429` más de 30 peticiones/minuto por origen, `500` error interno sin detalles.
- **Fallback**: las lecturas usan `revalidate: 300`, un intervalo para intentar revalidación tras una lectura, no un SLA de frescura. Con WordPress disponible se comprueba la actualización; si está caído, el storefront debe indicar fallo recuperable o datos anteriores marcados como tales. No se garantiza actualizar un origen inaccesible ni se presenta la caché como confirmación de stock/precio. WooCommerce vuelve a validar al formar el pedido (RF-09, `003-payments-ar`).
- **Entrega**: 5 s de timeout y 2 reintentos con backoff (1 s, 3 s) del lado WordPress; se registra el resultado sin secretos. Un fallo del webhook no bloquea el guardado del producto.
- **Comprobable en local sin VPS**: firmas válidas/incorrectas, cuerpo manipulado, evento desconocido, tamaño excedido, duplicados, entrega a `host.docker.internal:3000`, actualización tras revalidación con WordPress disponible y tratamiento de su caída. **No comprobado por ese entorno**: TLS/dominio de producción, latencia entre hosts, CDN y coherencia entre instancias.

## Bloques permitidos (D-13)

Aplica al tipo de contenido **página** (contenido editorial). La descripción de producto se sirve como HTML saneado, no por el renderer de bloques.

| Bloque | Atributos admitidos |
| --- | --- |
| `core/paragraph` | `content` con allowlist inline: `strong`, `em`, `br`, `code`, `a` (`http`, `https`, `mailto` o ruta relativa) |
| `core/heading` | `level` 2–4 (un `h1` del editor se normaliza a `h2`), `content` con la misma allowlist inline |
| `core/list` / `core/list-item` | `ordered`, `values`, `content` inline |
| `core/image` | `id` → `src`, `width`, `height` y `alt` desde la biblioteca; `href` opcional con la allowlist de URL; sin HTML propio |
| `core/quote` | `value` inline, `citation` texto plano |
| `core/separator` | sin atributos |
| `core/buttons` / `core/button` | `text`, `url` con allowlist de URL, `linkTarget` `_self`/`_blank` con `rel="noopener noreferrer"` |
| `core/columns` / `core/column` | `width` numérico |
| `core/group` | atributos de layout permitidos; el resto se ignora |
| `core/spacer` | `height` numérico con límite superior |

- **Denegados explícitamente**: `core/html`, `core/freeform`, `core/shortcode`, `core/embed`, `core/block`, `core/template`, `core/query`, `core/latest-posts`, `core/audio`, `core/video`, `core/file` y cualquier bloque de plugin no listado.
- **Doble control**: WordPress limita la paleta con `allowed_block_types_all` (mu-plugin `kroma-blocks`) y el renderer de Next.js vuelve a aplicar la allowlist. Un bloque que llegue por importación o contenido heredado no se renderiza crudo.
- **Bloque desconocido**: en producción se omite el bloque (sin placeholder visible ni HTML); en desarrollo se muestra `[bloque no soportado: <nombre>]`; siempre se registra `{postId, blockName}` en servidor, sin volcar contenido. Un auditor WP-CLI (`kroma-blocks/audit.php` vía `wp eval-file`) lista bloques fuera de contrato en páginas existentes.
- **Saneado**: se elimina cualquier atributo `on*`, `<script>`, `<iframe>`, `<style>`, `data:`/`javascript:` en URLs. Un enlace externo se abre con `rel="noopener noreferrer"`.

## Zonas de escritura (D-14)

`wordpress/` se completa en T-02; `apps/` se crea en T-03. Ninguna tarea escribe el archivo asignado a otra.

| Tarea | Zona exclusiva | Notas |
| --- | --- | --- |
| T-02 | `wordpress/**` (compose, `php/`, `bin/`, `wp-content/mu-plugins/kroma-media/`, `versions.md`, `README.md`, `.env.example`), sección «Entorno local WordPress» de `README.md` raíz, entradas de entorno local en `.gitignore` | Único escritor del compose. Debe dejar los placeholders `KROMA_REVALIDATE_*` para no obligar a T-05 a editar el compose. |
| T-03 | `apps/storefront/**` (scaffold Next.js, `src/lib/catalog/`, `src/lib/money/`, `src/components/catalog/`, `src/app/(catalog)/`, `apps/storefront/README.md`, `.env.example`) | Crea el scaffold. Es el único que define `src/app/layout.tsx`. |
| T-04 | `wordpress/wp-content/mu-plugins/kroma-blocks.php`, `wordpress/wp-content/mu-plugins/kroma-blocks/**`, `apps/storefront/src/lib/blocks/**`, `apps/storefront/src/components/editorial/**`, `apps/storefront/src/app/(editorial)/**` | Loader PHP en raíz para que WordPress descubra el mu-plugin. No edita `src/app/layout.tsx` ni `(catalog)`; si necesita un slot compartido, lo pide al Coordinator. Depende del scaffold de T-03. |
| T-05 | `wordpress/wp-content/mu-plugins/kroma-revalidate.php`, `wordpress/wp-content/mu-plugins/kroma-revalidate/**`, `apps/storefront/src/app/api/revalidate/**`, `apps/storefront/src/lib/revalidate/**` | Loader PHP en raíz. No edita `compose.yaml` ni `.env.example` de otras zonas; usa los placeholders de D-04/T-02. |
| T-06 | `specs/002-catalog-admin/testing.md`, `review.md` | Solo Reviewer. |

## Dependencias y decisiones abiertas

- Depende de `001-project-foundation` (metodología, `npm run check`, exclusión de `.env`) y del contrato visual de `004-figma-storefront` para la presentación; el backend avanza sin afirmar fidelidad visual.
- RF-09 completo depende de `003-payments-ar` (checkout y recálculo). Esta unidad solo garantiza el estado de disponibilidad y la frontera de autoridad.
- No se introducen GraphQL ni plugins adicionales sin un problema demostrado.
- Abiertas (no bloquean T-02): tratamiento impositivo y envío, catálogo real, dominio/TLS y exposición de `wp-admin`, política de actualizaciones, productos variables. Ver `spec.md`.

## Entornos y operación

- **Local** (esta pasada): Docker Desktop, datos `SDD-TEST`, HTTP en `localhost`, impuestos desactivados. Lo que se pruebe aquí se declara «validación local».
- **Staging/producción**: no se configuran aquí. Requieren TLS, dominio, protección de `wp-admin`, respaldo y restauración de prueba antes de migrar, y no se sobrescribe catálogo real con fixtures.
- Registrar por entorno la versión efectiva y el resultado real. Tener un compose o una spec no demuestra una tienda operativa.

## Revisión del contrato al retomar OpenCode (2026-11-29)

El usuario pidió continuar tras el límite de uso de OpenCode, conservando Docker local y el alcance T-01/T-02 ya autorizado. La ejecución actual usa Codex y sus subagentes; no cambia la configuración de proveedores/modelos de OpenCode.

Se precisan tres puntos de T-01 antes de implementar: una consulta de colección por slug puede devolver `200 []`; un borrador por ID debe devolver `404`. Los campos raw de Store API se mapean en T-03 y no se exige `stock_status` inexistente en esa respuesta. `revalidate: 300` tampoco garantiza frescura durante una caída del origen. Son correcciones del contrato técnico, sin cambio de la arquitectura ni del alcance autorizado. Fuentes: [Products API](https://developer.woocommerce.com/docs/apis/store-api/resources-endpoints/products/) y [caché de Next.js](https://nextjs.org/docs/app/guides/caching).

## Revisión T-03 — 2026-11-30
Se conserva el contrato D-10/D-11: implementación existente contrastada con ocho productos reales. Errores de transporte y entradas hostiles se prueban con dobles; listado, agotado, borrador oculto y detalle se comprueban contra WooCommerce local. En desarrollo se omite caché para edición inmediata; producción mantiene 300 s. No se cambia UI aprobada ni contrato comercial.

Enlace POC hacia unidad 003: solamente desarrollo con URL pública WordPress loopback explícita y producto comprable/en stock. GET kroma-checkout=1 con items ID/cantidad lleva a consentimiento WordPress; sin importe del cliente ni activación en producción.
