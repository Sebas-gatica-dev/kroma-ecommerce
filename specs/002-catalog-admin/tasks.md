# Tareas

**Unidad** `002-catalog-admin` · **Fecha** 2026-11-29  
Contratos vigentes: decisiones D-01 a D-15 de [plan.md](plan.md). Un cambio de contrato vuelve al Coordinator antes de afectar a otra tarea.

| ID | Responsable | Requisitos | Depende de | Zona de escritura exclusiva | Entregable y criterio de cierre | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| T-01 | Planner | RF-01, RF-05, RF-07 | `001-project-foundation` (verificada) | `specs/002-catalog-admin/spec.md`, `plan.md`, `tasks.md` | Decisiones D-01 a D-15 cerradas, contrato de catálogo, caché, imágenes y bloques fijados; zonas de escritura asignadas sin solapamiento y T-02 delegable con dependencias resueltas. | Verificada |
| T-02 | Implementer / WordPress | RF-01, RF-02, RF-05, RF-06, RF-09 | T-01 (resuelta); Docker Desktop en ejecución | `wordpress/**`, sección «Entorno local WordPress» de `README.md`, entradas de entorno local en `.gitignore` | Entorno local reproducible con WordPress/WooCommerce/MariaDB/WP-CLI, versiones registradas en `wordpress/versions.md`, rol y usuarios de prueba creados, límites de imágenes efectivos y fixtures `SDD-TEST` con evidencia de aceptación y rechazo. | Verificada |
| T-03 | Implementer / frontend | RF-03, RF-04, RF-08 | T-01 (resuelta), T-02 | `apps/storefront/**` (scaffold, `src/lib/catalog/`, `src/lib/money/`, `src/components/catalog/`, `src/app/(catalog)/`, `apps/storefront/README.md`, `.env.example`) | Scaffold Next.js con adaptador servidor del contrato de catálogo; listado/detalle y estados (vacío, agotado, 404, fallo) probados contra la API real de T-02; ningún secreto en cliente. | Verificada |
| T-04 | Implementer / contenido | RF-07 | T-01 (resuelta), T-02, T-03 (scaffold) | `wordpress/wp-content/mu-plugins/kroma-blocks.php`, `apps/storefront/src/lib/blocks.ts`, pruebas asociadas | Allowlist aplicada en WordPress y en el renderer; bloques permitidos equivalentes, bloque desconocido tratado según D-13 y auditoría de páginas existentes sin HTML activo. | Verificada |
| T-05 | Implementer / integración | RF-03, RF-09 | T-02, T-03 | `wordpress/wp-content/mu-plugins/kroma-revalidate.php`, `wordpress/wp-content/mu-plugins/kroma-revalidate/**`, `apps/storefront/src/app/api/revalidate/**`, `apps/storefront/src/lib/revalidate.ts` | Webhook firmado que invalida etiquetas admitidas, rechaza firma inválida, evento desconocido, cuerpo manipulado, exceso de tamaño y duplicados; fallback de 300 s comprobado. Checkout de RF-09 se cierra con `003-payments-ar`. | Verificada |
| T-06 | Reviewer | RF-01 a RF-09 | T-02, T-03, T-04, T-05; `003-payments-ar` para el criterio de checkout | `specs/002-catalog-admin/testing.md`, `review.md` | Matriz funcional y negativa contrastada con evidencia por requisito, entorno declarado (local, simulación, sandbox) y hallazgos corregidos o abiertos explícitamente. | Pendiente |
| T-07 | Coordinator / Reviewer | RF-10 | T-02, T-03 | `README.md`, `wordpress/README.md`, `apps/storefront/README.md`, esta unidad | Guía Mac documentada; arranque WordPress y storefront observado en el Mac destino, URLs y credenciales locales comprobadas sin exponer sus valores. | Pendiente |

Estados: **Pendiente**, **En curso**, **Verificada**, **Bloqueada**. T-01 está verificada documentalmente; T-02 a T-05 tienen evidencia local en `testing.md`. T-06 permanece pendiente de revisión integrada y T-07 de ejecución en el Mac destino.

## T-01: criterio cumplido

- **Evidencia**: `spec.md` con RF-01 a RF-09 precisados y trazados a contratos; `plan.md` con D-01 a D-15 y los contratos de entorno, roles, imágenes, catálogo, revalidación, bloques y zonas; `tasks.md` con T-02 delegable.
- **Alcance de la verificación**: documental. Acredita que las decisiones existen y son observables, no que WordPress, WooCommerce o Next.js funcionen. `testing.md` y `review.md` los actualiza el Reviewer.

## T-02: encargo listo para delegar

- **Unidad**: `specs/002-catalog-admin`. **Tarea**: T-02. **Requisitos**: RF-01, RF-02, RF-05, RF-06, RF-09.
- **Dependencias resueltas**: T-01; Docker Desktop 29.6.1 / Compose v5.3.0 (observado 2026-11-29); Node 24.18.0; no hay PHP en el host (observado), por eso WP-CLI va en contenedor. No se necesitan credenciales externas.
- **Contratos aplicables**: D-01 a D-09, D-14, D-15 y las secciones «Entorno local», «Roles», «Imágenes» y «Contrato de catálogo» de `plan.md`.
- **Zona exclusiva**: `wordpress/**`, la sección «Entorno local WordPress» de `README.md` y las entradas de entorno local en `.gitignore`. No toca `apps/`, ni `specs/`, ni `scripts/`, ni `docs/`.
- **Entregable**: entorno reproducible con un solo comando de arranque, manifiesto de versiones completo, usuarios y fixtures `SDD-TEST`, y `wordpress/.local/verify-<fecha>.md` con la salida redactada de las comprobaciones.
- **Debe dejar preparado para otras tareas**: placeholders `KROMA_REVALIDATE_SECRET` y `KROMA_REVALIDATE_URL` en `wordpress/.env.example` y en el compose, para que T-05 no edite archivos de T-02; directorio `wp-content/mu-plugins/` listo para que T-04 y T-05 agreguen sus subcarpetas.
- **Pruebas de aceptación** (todas observables, sin secretos en la evidencia):
  1. `up.ps1` levanta `db`, `wordpress` y `wpcli`; `wp core is-installed` responde OK; `wp plugin list` muestra WooCommerce activo y `versions.md` registra WordPress, WooCommerce, PHP, MariaDB y Node con comando y fecha.
  2. `wp option get woocommerce_currency` = `ARS`; `wp option get permalink_structure` = `/%postname%/`.
  3. `SDD-TEST-001` publicado: `GET /wp-json/wc/store/v1/products?slug=…` devuelve nombre, descripción, imágenes con `alt`, `prices.currency_code`, `currency_minor_unit` y `price` como cadena en unidades menores, y `is_in_stock`.
  4. `SDD-TEST-002` agotado devuelve `is_in_stock=false` e `is_on_backorder=false`; `stockStatus=outofstock` pertenece al adaptador Next.js de T-03. No se expone `stock_quantity`; los campos públicos de Store API no se confunden con la vista normalizada.
  5. `SDD-TEST-003` no aparece en la colección ni en su filtro por slug (`200 []`, contrato nativo); consultarlo por ID en Store API devuelve `404`. El detalle por slug normalizado será responsabilidad de T-03.
  6. `sdd-shop-manager` crea y publica un producto; `wp cap list shop_manager` confirma `edit_products`, `publish_products`, `upload_files` y `manage_woocommerce`, y ausencia de `manage_options`, `install_plugins`, `activate_plugins`, `edit_users`, `edit_themes`.
  7. `sdd-editor` edita una página pero no productos; `sdd-customer` y anónimo no pueden crear ni editar productos ni subir archivos, y el conteo de productos antes/después es idéntico.
  8. Carga válida JPEG/PNG/WebP aceptada con `alt` persistido y galería reordenada; SVG, GIF, `.txt` y archivo >10 MiB rechazados con motivo; publicar sin `alt` queda bloqueado y el producto previo no cambia.
  9. Precio inválido (`abc`, negativo, vacío) no se guarda y conserva el valor anterior.
  10. `git check-ignore` confirma `wordpress/.env`, `wordpress/.local/`, `wordpress/wp-content/uploads/` y `debug.log`; `git status` no muestra credenciales ni medios.
- **Pruebas de rechazo obligatorias**: intento de escritura anónima, con `customer` y con `editor` sobre productos; subida de tipo no permitido y de tamaño excedido; publicación sin `alt`; precio no numérico; `wc/v3` sin credenciales desde un cliente HTTP (debe fallar por autenticación, no devolver datos).
- **Fuera de alcance de T-02**: renderer Next.js, webhook de revalidación, bloques editoriales, impuestos y envío, Mercado Pago.
- **Permisos**: escritura en su zona; sin cambios de host, cuenta ni proveedor. Si un tag de imagen no existe, se registra el desvío y se usa la línea soportada más alta del mismo repositorio oficial, actualizando `versions.md`.

## Dependencias entre tareas

- T-02 está verificada y T-03 dispone de su API real para empezar. T-04 todavía necesita el scaffold de T-03.
- T-05 depende de T-02 y T-03. T-06 depende de todas las anteriores y, para el criterio de checkout de RF-09, de `003-payments-ar`.
- T-03, T-04 y T-05 comparten el árbol `apps/storefront/` pero no archivos: sus zonas son disjuntas. Si una tarea necesita un archivo de otra, se redistribuye con el Coordinator antes de empezar.

## Bloqueos y riesgos registrados

- **Riesgo**: si `shop_manager` no incluyera `upload_files` en la versión instalada, RF-02 se bloquea hasta corregirlo con el `mu-plugin` previsto en D-07; se registra el desvío.
- **Riesgo**: `post_max_size` excedido descarta el POST completo; el mensaje real debe observarse en T-02 y no describirse antes de verlo.
- **Riesgo**: el DNS `host.docker.internal` puede no resolver en algunos arranques de Docker Desktop; si falla, se documenta la alternativa (`extra_hosts`) y se repite la prueba.
- **Bloqueo externo** (no afecta T-02): impuestos, envío, catálogo real, dominio/TLS y política de actualizaciones siguen abiertos en `spec.md`. Ninguna tarea debe inventar esas respuestas para cerrar su criterio.

## T-02: criterio cumplido en esta continuación

- Entorno Compose `kroma` operativo, imágenes fijadas por digest, WordPress solo en `127.0.0.1:8080`, MariaDB sin puerto al host. Versiones y segundo arranque idempotente registrados en `wordpress/versions.md`.
- Batería inicial HTTP: 15/15. Repetición focalizada tras correcciones: 9/9. No se suman como 24 casos independientes porque hay escenarios repetidos. Cuatro comprobaciones adicionales de tamaño REST/nativas devolvieron 413 con motivo explícito; tres escenarios CRUD reales comprobaron validación antes del datastore.
- Navegador real Microsoft Edge: login de `shop_manager`, listado/editor y alta/publicación de `SDD-TEST-UI` (ID local 19), precio ARS `2500000` en unidades menores e imagen con alt recuperados por Store API.
- Las credenciales de aplicación temporales fueron revocadas y los fixtures efímeros de la suite eliminados. Los cuatro fixtures base y el producto UI se conservan como muestras sintéticas. Ningún catálogo definitivo fue cargado.
- [Evidencia por requisito](testing.md) y [revisión del incremento](review.md). Esto no verifica Next.js, revalidación, bloques ni pagos/checkout.

