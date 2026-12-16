# Especificación: administración y catálogo

**Unidad** `002-catalog-admin`  
**Fecha** 2026-11-29  
**Estado** T-01 a T-05 verificadas en alcance local; T-06 pendiente de revisión integrada y T-07 pendiente de validación macOS
**Pedido** Permitir que un administrador cargue imágenes y cree productos con precio y descripción, y que la tienda Next.js consuma el catálogo de WooCommerce.  
**Alcance vigente** Backend local y storefront Next.js: administración, validaciones, contrato público, listado/detalle, bloques y revalidación. T-03 fue contrastada nuevamente el 2026-11-30 contra WooCommerce real. Checkout y pagos corresponden a la unidad 003.

> T-01 acredita decisiones y contratos. Los resultados de T-02 se registran por escenario en `testing.md`; no se da por verificada toda la unidad por completar su backend local. La evidencia vigente de Next.js se registra en el incremento T-03 de testing.md; cuotas y pagos siguen fuera de este cierre.

| ID | Condición | Resultado observable |
| --- | --- | --- |
| RF-01 | Dado un usuario con rol `shop_manager` en WordPress, cuando crea un producto simple con nombre, descripción, precio en ARS e imagen destacada con texto alternativo | Puede guardar borrador y publicarlo; el producto publicado se recupera con los mismos datos desde la API pública de catálogo, con moneda e importe tal como los declara la API, y sin campos perdidos ni duplicados. |
| RF-02 | Dado un producto, cuando el administrador carga o cambia su imagen destacada y galería | Puede seleccionar imágenes JPEG, PNG o WebP de hasta 10 MiB, ordenar la galería y guardar texto alternativo; los archivos válidos se muestran y los rechazados informan el motivo sin dejar el producto en estado parcial. |
| RF-03 | Dado un producto o página publicado, cuando cambia precio, descripción, imágenes o disponibilidad | El catálogo refleja el cambio tras un webhook firmado aceptado; si no llega, una lectura transcurridos 300 s dispara la revalidación con el origen disponible. Ante una caída se informa fallo recuperable o contenido anterior marcado como tal; no se promete una frescura máxima con el origen caído. |
| RF-04 | Dado un visitante, cuando abre listado y detalle | Ve únicamente productos públicos con `id`, `slug`, nombre, descripción saneada, imágenes con `alt`, precio con moneda e importe en unidades menores según la precisión declarada por la API, y disponibilidad; distingue un producto agotado y no obtiene stock exacto, metadatos privados ni datos administrativos. |
| RF-05 | Dado un visitante o un rol sin permisos, cuando intenta crear/editar productos o subir archivos | WordPress rechaza la operación y los datos existentes no cambian; ninguna credencial ni clave de WooCommerce aparece en el bundle ni en respuestas del navegador. |
| RF-06 | Dado un producto incompleto, precio inválido o archivo no permitido, cuando se intenta publicarlo | La validación ocurre en el servidor; el flujo informa el error sin publicar datos inconsistentes ni ejecutar contenido activo, y el registro previo del producto se conserva. |
| RF-07 | Dado contenido editorial de una página, cuando un editor lo modifica en Gutenberg | Solo se guardan los bloques de la lista soportada; el render en Next.js reproduce esos bloques con atributos permitidos y trata un bloque desconocido según el contrato, sin HTML activo. |
| RF-08 | Dado un error de la API de catálogo o una imagen ausente | La interfaz distingue carga, catálogo vacío, fallo recuperable y producto inexistente; no inventa productos ni presenta un precio cacheado como confirmación de compra. |
| RF-09 | Dado inventario administrado en WooCommerce, cuando cambia stock o un comprador intenta adquirir un agotado | La tienda presenta el estado y WooCommerce vuelve a validar stock y precio al formar el pedido; el navegador nunca es autoridad del importe final. |
| RF-10 | Dado un Mac con Docker Desktop, PowerShell 7 y Node.js instalados, cuando se siguen los pasos de arranque local | WordPress y el storefront de catálogo quedan disponibles en localhost; las credenciales de prueba se generan y persisten en archivos locales excluidos de Git, sin requerir credenciales compartidas o versionadas. |

## Contratos que fijan el resultado

Cada requisito depende de una decisión cerrada en [plan.md](plan.md). Un cambio en esa decisión obliga a revisar el requisito y su prueba.

| Requisito | Decisión y contrato en `plan.md` |
| --- | --- |
| RF-01 | D-07 rol `shop_manager`; D-08 usuarios de prueba; D-10 contrato de catálogo; D-15 publicación con imagen y `alt`. |
| RF-02 | D-09 formatos, 10 MiB, mimes y `alt` obligatorio; D-03 volumen de uploads. |
| RF-03 | D-12 webhook firmado, eventos, límites y fallback de 300 s. |
| RF-04, RF-08 | D-10 campos públicos y exclusiones; D-11 frontera servidor/navegador. |
| RF-05 | D-07 capacidades por rol; D-08 cuentas de prueba; D-11 prohibición de secretos en cliente. |
| RF-06 | D-09 rechazo de archivos; D-15 validación al publicar. |
| RF-07 | D-13 lista de bloques y tratamiento del bloque desconocido. |
| RF-09 | D-10 disponibilidad sin stock exacto; autoridad de WooCommerce delegada a `003-payments-ar`. |

## Restricciones y decisiones del usuario

- WordPress con Gutenberg es el CMS y backoffice; WooCommerce administra productos, precios, stock y pedidos; Next.js es el storefront.
- Administración nativa de WordPress/WooCommerce en el MVP; no se construye un panel administrativo propio en Next.js.
- El entorno local se monta con **Docker Desktop en esta máquina** (WordPress + MariaDB + WP-CLI sobre `localhost`). Es una decisión del usuario en esta sesión y sustituye a cualquier entorno «a definir».
- Alcance inicial: productos simples. Productos variables requieren datos y criterios adicionales antes de implementarse.
- Descripciones y precios son campos editables; no se asume OCR ni generación automática de fichas desde imágenes.
- La interfaz se implementa desde la evidencia Figma de `004-figma-storefront`; no se inventan pantallas administrativas personalizadas.
- Ningún archivo versionable contiene credenciales, claves de WooCommerce, tokens de Figma ni contraseñas de usuarios de prueba.
- El arranque en macOS usa los lanzadores PowerShell existentes; no copia secretos desde otro equipo. La compatibilidad documentada debe verificarse en el Mac de destino antes de declararse probada.

## Decisiones cerradas en T-01

Las quince decisiones D-01 a D-15 de [plan.md](plan.md) sustituyen a las propuestas abiertas anteriores: versiones y su registro, entorno local con puertos y volúmenes, exclusión de secretos en Git, rol del operador y usuarios de prueba, límites de imágenes, contrato de catálogo público, frontera servidor/navegador, contrato de revalidación, bloques Gutenberg permitidos y zonas de escritura por tarea.

## Cuestiones abiertas

Ninguna bloquea T-02 ni T-03; cada una bloquea la tarea indicada y no se responde por suposición.

1. **Tratamiento impositivo y envío** (bloquea el checkout de `003-payments-ar`, no T-02). El entorno local usa impuestos desactivados y sin envío, y lo registra como configuración de prueba, no como política comercial. Falta decidir si el precio publicado incluye impuestos y qué reglas de envío aplican.
2. **Catálogo real** (bloquea la carga de contenido definitivo). Faltan productos, cantidades, categorías, marcas y variantes. T-02 usa fixtures desechables `SDD-TEST`.
3. **Dominio, TLS y exposición pública de `wp-admin`** (bloquea el despliegue, no el desarrollo local). El entorno local usa HTTP en `localhost`; Mercado Pago exige HTTPS para salir a producción.
4. **Política de actualizaciones** (bloquea la operación, no el MVP local): quién aplica actualizaciones de WordPress/WooCommerce/PHP y con qué ventana de prueba.
5. **Productos variables y sus atributos** (fuera del alcance actual): requieren una unidad o incremento propio.

