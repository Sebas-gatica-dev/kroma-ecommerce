# Evidencia de pruebas

**Fecha** 2026-11-29 · **Alcance verificado** T-01 y backend local de T-02. WordPress/WooCommerce reales en Docker Desktop; Microsoft Edge headless para la comprobación del administrador. No se utilizaron simulaciones para los resultados funcionales siguientes.

| Requisito | Escenario y comando o paso | Entorno | Resultado | Evidencia observada |
| --- | --- | --- | --- | --- |
| RF-01 | Crear borrador, completar precio/descripción/imagen, publicar y editar | Backend local real + navegador | Verificada en local | REST como shop_manager, formulario nativo válido con login/nonces y creación visual en Edge. Producto UI 19 publicado; Store API devolvió HTTP 200, precio `2500000`, moneda ARS e imagen con alt. |
| RF-02 | Cargar JPEG/PNG/WebP, ordenar galería, persistir alt; rechazar SVG/GIF/TXT y extensión/MIME discordantes | HTTP local real | Verificada en local | Tres formatos cargados por shop_manager; orden/alt comprobados. Biblioteca REST impide quitar alt usado por un publicado. Cargas inválidas rechazadas sin actualizar el producto. |
| RF-02, RF-06 | Enviar archivos de 11 y 13 MiB por REST y carga nativa | HTTP local real | Verificada tras corrección | Los cuatro casos devolvieron 413 y `kroma_upload_too_large`, con mensaje de 10 MiB por imagen o 12 MiB por petición. Artefactos privados `upload-size-latest.json` y `native-upload-size-latest.json`. |
| RF-03 | Webhook firmado y revalidación | WordPress + Next.js local | Verificada en local | Firma válida e inválida comprobadas; se invalida la etiqueta admitida y se rechazan firmas inválidas. La frescura durante una caída del origen no se garantiza. |
| RF-04 | Respuesta de origen publicado/agotado/borrador y vista normalizada | Store API local + Next.js | Verificada en local | Catálogo normalizado y detalle probados con ocho productos reales; borrador oculto, ARS/unidades menores y campos privados excluidos. |
| RF-05 | Rechazar escrituras de anónimo/customer/editor; límites efectivos del manager | HTTP local real + storefront | Verificada en local | Rechazos sin cambiar producto ni conteo; editor puede editar su página. Manager no puede editar usuarios ni crear clientes (`create_customers`); administrador conserva acceso. La frontera de secretos del storefront se revisó; el escaneo de bundle de la última repetición quedó pendiente. |
| RF-06 | Precio abc/negativo/vacío, sin nombre/descripción/imagen/alt; saneado y conservación del registro | REST, formulario nativo y CRUD WooCommerce reales | Verificada en local | Se compararon nombre, descripción, estado, precio, imágenes y stock antes/después. Formularios inválidos y edición masiva rechazada sin escrituras parciales; formulario válido persiste precio/nombre/descripción/galería. Tres escenarios CRUD verifican rechazo antes del datastore. |
| RF-07 | Guardado/renderer de bloques permitidos y desconocidos | WordPress + Next.js | Verificada en local | Allowlist comprobada; bloque HTML omitido, h1 normalizado a h2 y URL javascript rechazada. |
| RF-08 | Estados de UI: timeout, vacío, 404 e imagen ausente | Next.js | Verificada en local | 11/11 pruebas de storefront incluyen estados vacío/404 y fallos recuperables simulados; no simulan una caída de infraestructura real. |
| RF-09 | Disponibilidad e intento de compra con cambio de stock/precio | Backend local / checkout pendiente | Parcial | Se verificó publicado con stock y agotado en Store API; no se probó carrito, pedido ni recálculo de checkout. Esos criterios siguen con unidad 003. |
| RF-03 | HMAC válido/inválido, etiquetas admitidas y cuerpo firmado | Next.js local real | Verificada en local | `POST /api/revalidate` respondió 200 con etiquetas `catalog/product:*` para firma válida y 401 para firma inválida. Prueba automatizada de unidades y integración HTTP observada. |
| RF-07 | Bloques desconocidos y HTML activo | Next.js unitario + PHP lint | Verificada en local | `core/html` se omitió, h1 se normalizó a h2 y javascript en una imagen fue rechazado; allowlist de WordPress linted en contenedor real. |

## Comprobaciones de operación

- `up.ps1` ejecutado dos veces: exit 0, contraseñas conservadas, WordPress ya instalado y fixtures recuperados por registro/SKU. Helper WP-CLI probado por ruta absoluta desde TEMP.
- Versiones: WordPress 7.1.5, WooCommerce 11.3.1, PHP 8.3.37, MariaDB 11.4.14, WP-CLI 2.12.0. Fuentes/comandos/digests en [manifiesto](../../wordpress/versions.md).
- PHP lint para helpers, mu-plugin y tests, Node `--check` y parser PowerShell: correctos. `npm run check` valida además la ausencia de claves de Figma y secretos locales WordPress en archivos distribuibles reconocidos por Git.
- Git excluye `.env`, `.local`, uploads, debug.log y plugins/temas descargados. No se imprimieron passwords, cookies, nonces ni headers de autenticación.
- La suite crea application passwords temporales y revoca exclusivamente esas credenciales al terminar; fixtures efímeros eliminados por IDs e identidad comprobada. Base/UI conservados.

## Informes locales y resultados

En `wordpress/.local/`, fuera de Git:

- `verify-20261129201227329.md`: **15/15**, batería inicial. Sus rechazos genéricos de tamaño motivaron la corrección posterior; no se usan como evidencia del mensaje final.
- `verify-20261129202052418.md`: **9/9**, repetición focalizada de cambios y prerrequisitos. Incluye creación de clientes prohibida, CRUD, formulario nativo válido, rechazos y edición masiva. Hay escenarios compartidos con la batería inicial; no son 24 pruebas independientes.
- `crud-latest.json`: tres escenarios de validación mediante el datastore real, correctos.
- `upload-size-latest.json`, `native-upload-size-latest.json`: cuatro rechazos de tamaño corregidos y comprobados.
- `screenshots/catalog-admin.png`, `product-editor.png`, `product-created.png` y `ui-test-product.json`: comprobación en Edge con el operador real. ID 19 es una muestra sintética, no producto comercial.

La primera automatización del navegador no esperó la actualización asíncrona de la imagen. Se inspeccionó el estado del borrador antes de repetir y se continuó sobre el mismo ID; la prueba final espera que la miniatura y su campo estén actualizados antes de publicar. No se crearon cargos ni pedidos.

## Repetición

Desde la raíz, con Docker Desktop activo:

```powershell
.\wordpress\bin\up.ps1
.\wordpress\bin\verify.ps1
# Solo los escenarios afectados y sus prerrequisitos:
.\wordpress\bin\verify.ps1 -Only changed
npm run check
```

Para repetir la comprobación visual, iniciar sesión con la credencial local del shop manager, crear un producto simple sintético, completar nombre/descripción/precio y seleccionar una imagen con alt; esperar a que aparezca su miniatura, publicar y consultar su ID en Store API. Guardar capturas sin credenciales en la zona privada. No reproducir sobre catálogo real ni compartir `.local`.

Esta evidencia es **local**, no staging ni producción. No verifica storefront Next.js, revalidación, render de Gutenberg, pagos, cuotas, envío ni impuestos comerciales.

## T-03 repetida — 2026-11-30
RF-03/RF-04/RF-08: npm run storefront:check correcto: TypeScript sin errores; ESLint 0 errores y 19 advertencias conocidas de img; 11/11 pruebas (incluyen saneado, campos privados, filtros, vacío/404 y fallos recuperables simulados). npm --prefix apps/storefront run build correcto con salida standalone. npm --prefix apps/storefront run test:integration correcto: ocho productos reales normalizados; ARS, agotado, borrador oculto, detalle por slug y ausencia/404, categoría inexistente vacía y exclusión de campos privados. Las pruebas son de lectura, conservan las ocho muestras y no crean pedidos. No se simula caída de infraestructura real: transporte fallido/timeout se acredita únicamente con dobles de prueba.

Navegador real: node scripts/check-storefront-browser.mjs terminó OK con 8 comprobaciones; evidencia privada .local/qa/3000/. La portada conservó ocho tarjetas. Prueba de bundle sin secretos: no se ejecutó un escaneo por valores privados en esta repetición; se conserva la frontera server-only y las pruebas de contrato, sin ampliar la afirmación a esa comprobación.

Enlace POC local a unidad 003: TypeScript correcto y 14/14 pruebas totales. Tres escenarios añadidos comprueban payload ID/cantidad, restricción desarrollo/loopback sin secretos y rechazo de agotados/no comprables. Configuración local pública WOOCOMMERCE_PUBLIC_URL=http://localhost:8080; archivo ignorado. Pruebas previas de catálogo conservadas.

Navegador Edge aislado: detalle sdd-test-frame-001 (ID35) -> GET canónico localhost:8080 -> Confirmar carrito con aviso de reemplazo y Gorillaz ×1, importe calculado por WooCommerce. No se confirmó POST ni pedido. Detalle agotado sdd-test-002 sin enlace. Captura privada .local/qa/3000/checkout-confirmation.png.
## T-07 — Inicio rápido macOS

| Requisito | Escenario y comando | Entorno | Resultado | Evidencia |
| --- | --- | --- | --- | --- |
| RF-10 | `pwsh -NoLogo -NoProfile -File ./wordpress/bin/up.ps1`; en otra terminal `npm --prefix apps/storefront ci` y `npm --prefix apps/storefront run dev`; comprobar `localhost:8080` y `localhost:3000` | Mac destino | Pendiente | El repositorio documenta los pasos. No se ha ejecutado en el dispositivo macOS; credenciales privadas no deben compartirse ni añadirse a Git. |

`npm run check` y `git diff --check` validan el checkout de desarrollo, no sustituyen la prueba real en macOS. El primer arranque debe generar sus propios secretos privados; no importar `.env` ni `wordpress/.local/` desde otra instalación.
